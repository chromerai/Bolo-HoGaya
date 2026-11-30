(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) { module.exports = api; } if (root) { root.Store = api; }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  // Bolo, Ho Gaya store: one localStorage object, in-memory fallback, undo log.
  var KEY = "bolo_v1";
  var G = typeof globalThis !== "undefined" ? globalThis : {};
  var state = null;
  var TIME_LABEL = { morning: "subah", afternoon: "dopahar", night: "raat" };
  function emptyState() { return { medicines: [], appointments: [], visits: [], doseLog: [], undoStack: [] }; }
  // Any bad or partial storage becomes empty lists, never a crash.
  function normalize(raw) {
    var clean = emptyState();
    if (raw && typeof raw === "object") Object.keys(clean).forEach(function (k) { if (Array.isArray(raw[k])) clean[k] = raw[k]; });
    return clean;
  }
  function load() {
    if (state) { return state; }
    try { state = normalize(JSON.parse(G.localStorage ? G.localStorage.getItem(KEY) : null)); }
    catch (e) { state = emptyState(); } // no storage, blocked storage, or corrupt JSON
    return state;
  }
  function save() {
    try { if (G.localStorage) G.localStorage.setItem(KEY, JSON.stringify(load())); }
    catch (e) { /* quota full or blocked: stay in memory */ }
  }
  function id(prefix) { return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function isoNow() { return new Date().toISOString(); }
  function dropById(list, targetId) { return list.filter(function (row) { return row.id !== targetId; }); }
  function commit(action) { pushUndo(action); save(); }
  function findMedicine(list, medId) {
    for (var i = 0; i < list.length; i += 1) { if (list[i].id === medId) { return list[i]; } }
    return null;
  }
  /* Writers: each one pushes an undo entry and persists. */
  function addMedicine(input) {
    var src = input || {};
    var doses = (src.doses || []).map(function (dose) { return { time: dose.time, count: Math.max(1, Number(dose.count) || 1) }; });
    var med = { id: id("med"), name: String(src.name || "").trim(), doses: doses, createdAt: isoNow(),
      stock: src.stock != null ? Math.max(0, Number(src.stock) || 0) : null };
    load().medicines.push(med); commit({ type: "add_medicine", payload: { id: med.id, name: med.name } }); return med;
  }
  function addAppointment(input) {
    var src = input || {};
    var appt = { id: id("appt"), doctor: String(src.doctor || "").trim(), day: src.day || null, time: src.time || null,
      token: src.token || null, status: "booked", createdAt: isoNow() };
    load().appointments.push(appt); commit({ type: "add_appointment", payload: { id: appt.id, doctor: appt.doctor } }); return appt;
  }
  function addVisit(input) {
    var src = input || {};
    var visit = { id: id("visit"), doctor: String(src.doctor || "").trim(), day: src.day || null, time: src.time || null,
      token: src.token || null, at: src.at || isoNow(), createdAt: isoNow() };
    load().visits.push(visit); commit({ type: "add_visit", payload: { id: visit.id } }); return visit;
  }
  // Taking a dose lowers stock by that dose count and logs a timestamp.
  function logDose(medId, time) {
    var s = load(), med = findMedicine(s.medicines, medId);
    if (!med) { return null; }
    var slot = med.doses.filter(function (dose) { return dose.time === time; })[0] || { count: 1 };
    var previousStock = med.stock;
    if (typeof previousStock === "number") { med.stock = Math.max(0, previousStock - slot.count); }
    var entry = { id: id("dose"), medId: medId, name: med.name, time: time || null, count: slot.count, at: isoNow() };
    s.doseLog.push(entry);
    commit({ type: "log_dose", payload: { id: entry.id, medId: medId, name: med.name, time: entry.time, previousStock: previousStock } });
    return entry;
  }
  // Only the last 10 actions are kept.
  function pushUndo(action) {
    var s = load(); s.undoStack.push(action);
    if (s.undoStack.length > 10) { s.undoStack = s.undoStack.slice(-10); }
    save();
  }
  // Reverses the latest action; returns a description, or null.
  // lang = "en" gives English text, anything else stays Hinglish.
  function undo(lang) {
    var s = load(), action = s.undoStack.pop();
    if (!action) { save(); return null; }
    var en = lang === "en", p = action.payload || {}, text = en ? "Done" : "Wapas ho gaya";
    if (action.type === "add_medicine") {
      s.medicines = dropById(s.medicines, p.id);
      text = en ? (p.name || "Medicine") + " removed" : (p.name || "Dawa") + " hata di";
    } else if (action.type === "add_appointment") {
      s.appointments = dropById(s.appointments, p.id);
      text = en ? "Appointment with " + (p.doctor || "the doctor") + " removed"
        : (p.doctor || "Appointment") + " ki appointment hata di";
    } else if (action.type === "add_visit") {
      s.visits = dropById(s.visits, p.id);
      text = en ? "Visit removed" : "Visit hata di";
    } else if (action.type === "log_dose") {
      s.doseLog = dropById(s.doseLog, p.id);
      var med = findMedicine(s.medicines, p.medId);
      if (med && typeof p.previousStock === "number") { med.stock = p.previousStock; }
      if (en) {
        var whenEn = { morning: "morning", afternoon: "afternoon", night: "night" }[p.time] || p.time || "dose";
        text = (p.name || "Tablet") + " " + whenEn + " dose restored";
      } else {
        text = (p.name || "Goli") + " ka " + (TIME_LABEL[p.time] || p.time || "dose") + " dose wapas kar di";
      }
    }
    save(); return text;
  }
  /* Readers: copies, so callers cannot mutate the store by accident. */
  function getMedicines() { return load().medicines.slice(); }
  function getAppointments() { return load().appointments.slice(); }
  function getDoseLog() { return load().doseLog.slice(); }
  function getVisits() { return load().visits.slice(); }
  // Most recent past visit for a doctor (case-insensitive substring), or null.
  function getLastVisit(doctor) {
    var needle = String(doctor || "").toLowerCase().trim(), best = null, now = Date.now();
    if (!needle) { return null; }
    load().visits.forEach(function (visit) {
      var when = Date.parse(visit.at);
      if (isNaN(when) || when > now || String(visit.doctor || "").toLowerCase().indexOf(needle) < 0) { return; }
      if (!best || when > Date.parse(best.at)) { best = visit; }
    });
    return best;
  }
  // Ramesh Kumar's demo: an old Dr. Sharma visit plus two medicines.
  function loadDemo() {
    state = emptyState();
    var ago = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString();
    state.visits.push({ id: id("visit"), doctor: "Dr. Sharma", day: "Monday", time: "10:30", token: "12", at: ago, createdAt: ago });
    state.medicines.push(
      { id: id("med"), name: "BP ki goli", doses: [{ time: "morning", count: 1 }, { time: "night", count: 1 }], stock: 30, createdAt: isoNow() },
      { id: id("med"), name: "Diabetes ki goli", doses: [{ time: "morning", count: 1 }], stock: 20, createdAt: isoNow() });
    save(); return state;
  }
  function reset() { state = emptyState(); save(); return state; }
  // Run Store._selfTest() in the browser console; it restores your data afterwards.
  function _selfTest() {
    var rows = [], backup = null;
    try { backup = JSON.stringify(load()); } catch (e) { backup = null; }
    function check(label, actual, expected) { rows.push({ check: label, ok: JSON.stringify(actual) === JSON.stringify(expected), actual: actual, expected: expected }); }
    try {
      reset();
      var med = addMedicine({ name: "BP ki goli", doses: [{ time: "morning", count: 1 }, { time: "night", count: 1 }], stock: 10 });
      logDose(med.id, "morning");
      check("dose lowers stock", getMedicines()[0].stock, 9);
      check("dose logged", getDoseLog().length, 1);
      check("undo restores stock and log", (undo(), [getMedicines()[0].stock, getDoseLog().length]), [10, 0]);
      check("appointment booked", addAppointment({ doctor: "Dr. Sharma", day: "kal", time: "10:30", token: "7" }).status, "booked");
      check("undo removes appointment", (undo(), getAppointments().length), 0);
      check("undo medicine text", undo(), "BP ki goli hata di");
      check("undo when empty", undo(), null);
      loadDemo();
      check("demo medicines", getMedicines().length, 2);
      check("demo last visit", (getLastVisit("dr. sharma") || {}).doctor, "Dr. Sharma");
      check("unknown doctor", getLastVisit("nobody"), null);
    } catch (e) { check("self test crashed", String(e), null); }
    try { state = normalize(backup ? JSON.parse(backup) : null); save(); } catch (e) { state = emptyState(); }
    var failed = rows.filter(function (row) { return !row.ok; }).length;
    if (typeof console !== "undefined") { if (console.table) console.table(rows); else console.log(rows); }
    return { passed: rows.length - failed, failed: failed, details: rows };
  }
  return {
    getMedicines: getMedicines, addMedicine: addMedicine, logDose: logDose, getDoseLog: getDoseLog,
    getAppointments: getAppointments, addAppointment: addAppointment, getVisits: getVisits, addVisit: addVisit,
    getLastVisit: getLastVisit, pushUndo: pushUndo, undo: undo, loadDemo: loadDemo, reset: reset, _selfTest: _selfTest
  };
});
