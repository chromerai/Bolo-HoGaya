(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) { module.exports = api; } if (root) { root.Flows = api; }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  // Bolo, Ho Gaya flows: the only file where Parser, Store, Voice and UI meet.
  var G = typeof globalThis !== "undefined" ? globalThis : {};
  var Store = G.Store, Parser = G.Parser, Voice = G.Voice, UI = G.UI;
  var CLINIC_DELAY_MS = 5000;                       // mock clinic "typing" time
  var TIME_ORDER = ["morning", "afternoon", "night"];
  var TIME_LABEL = {
    hi: { morning: "subah", afternoon: "dopahar", night: "raat ko" },
    en: { morning: "morning", afternoon: "afternoon", night: "night" }
  };
  var DAY_EN = {
    somvar: "Monday", somvaar: "Monday", monday: "Monday",
    mangalvar: "Tuesday", mangalvaar: "Tuesday", tuesday: "Tuesday",
    budhvar: "Wednesday", budhvaar: "Wednesday", wednesday: "Wednesday",
    guruvar: "Thursday", guruvaar: "Thursday", thursday: "Thursday",
    shukravar: "Friday", shukravaar: "Friday", friday: "Friday",
    shanivar: "Saturday", shanivaar: "Saturday", saturday: "Saturday",
    ravivar: "Sunday", ravaivaar: "Sunday", sunday: "Sunday",
    aaj: "today", kal: "tomorrow", parso: "the day after tomorrow"
  };
  var BOTH_RE = /\b(dono|donon|both)\b/;
  var CONFIG = { whatsappNumber: "919999999999" };  // placeholder: no real sending

  // Every user-facing line lives here, in both languages. The answer follows the
  // language the user just spoke; "haan", numbers and "undo" keep the last one.
  var STRINGS = {
    hi: {
      welcome: "Namaste! Boliye kya karna hai — jaise 'BP ki goli, subah ek, tees goli'. English mein bhi bol sakte hain.",
      noMic: "Mic nahi chal raha. Neeche likh kar bataiye.",
      micBlocked: "Mic ki permission band hai. Neeche likh kar bataiye.",
      silence: "Mujhe kuch sunai nahi diya. Ek baar phir se boliye.",
      noisy: "Shor zyada lag raha hai. Earphone lagaiye, ya neeche likh dijiye.",
      didntGet: "Samajh nahi aaya. Aise boliye: 'BP ki goli, subah ek, tees goli'.",
      slowDown: "Koi baat nahi, aaram se boliye.",
      askName: "Kaunsi dawai hai? Jaise, 'BP ki goli'.",
      askDoses: "Din mein kitni baar leni hai — subah, raat, ya dono?",
      askStock: "Ghar mein kitni goli bachi hain?",
      askDoctor: "Kis doctor se milna hai?",
      confirmAsk: "Sahi hai?",
      heard: "Maine suna: {text}.",
      saved: "Ho gaya. Dawai save ho gayi.",
      savedAppointment: "Ho gaya. Appointment Clinic tab mein hai.",
      discarded: "Theek hai, chhod diya. Ab naya bataiye.",
      noPending: "Abhi koi kaam baaki nahi hai.",
      noUndo: "Undo karne ke liye kuch nahi hai.",
      noRepeat: "Abhi dohraane ke liye kuch nahi hai.",
      stopped: "Ruk gaya.",
      help: "Aap aise bol sakte hain: 'BP ki goli, subah ek, tees goli', 'Dr. Sharma ki appointment', ya 'undo'.",
      waitingClinic: "Clinic ka jawab aa raha hai. Zara rukiye.",
      lastVisit: "Aapko {doctor} ke paas aakhri baar {weeks} pehle dikhaya tha.",
      message: "Namaste, mujhe {doctor} se milna hai. Appointment kab mil sakti hai?",
      bookingAsk: "Yeh message bhej doon? \"{message}\"",
      messageOpened: "WhatsApp khol diya. Clinic ka jawab aa raha hai.",
      clinicReply: "Mangalvaar shaam 5 baje, token 12.",
      calendarAsk: "Yeh appointment calendar mein daal doon?",
      noAppointments: "Abhi koi appointment nahi hai.",
      nextAppointment: "{doctor} ke saath {when} appointment hai.",
      tokenLine: "Token {token} hai.",
      doctorFallback: "Doctor",
      timeUnknown: "samay pata nahi",
      todayDoses: "Aaj yeh dawai leni hai: {list}.",
      noMedicines: "Abhi koi dawai save nahi hai.",
      lowStock: "{name} kam bachi hai.",
      demoLoaded: "Demo data bhar diya. Dawai tab mein dekh lijiye."
    },
    en: {
      welcome: "Hi! I can remember your medicines and appointments. Tell me what you need, for example: 'BP tablet, one in the morning, thirty tablets'.",
      noMic: "The mic is not working. Type it below and I will understand.",
      micBlocked: "Mic permission is blocked. Please type it below.",
      silence: "I did not hear anything. Please say that again.",
      noisy: "It is too noisy. Try earphones, or type it below.",
      didntGet: "Sorry, I did not get that. Try: 'BP tablet, one in the morning, thirty tablets'.",
      slowDown: "No problem. Take your time and speak slowly.",
      askName: "Which medicine is it? For example, 'BP tablet'.",
      askDoses: "How many times a day do you take it - morning, night, or both?",
      askStock: "How many tablets are left at home?",
      askDoctor: "Which doctor would you like to see?",
      confirmAsk: "Is that correct?",
      heard: "I heard: {text}.",
      saved: "Done. The medicine is saved.",
      savedAppointment: "Done. The appointment is in the Clinic tab.",
      discarded: "Okay, I dropped it. Tell me again.",
      noPending: "There is nothing pending right now.",
      noUndo: "There is nothing to undo.",
      noRepeat: "There is nothing to repeat.",
      stopped: "Stopped.",
      help: "You can say: 'BP tablet, one in the morning, thirty tablets', 'appointment with Dr. Sharma', or 'undo'.",
      waitingClinic: "The clinic is replying. Please wait a moment.",
      lastVisit: "You last saw {doctor} {weeks} ago.",
      message: "Hello, I would like to see {doctor}. When is the next appointment?",
      bookingAsk: "Should I send this message? \"{message}\"",
      messageOpened: "WhatsApp is open. The clinic is replying.",
      clinicReply: "Tuesday 5 pm, token 12.",
      calendarAsk: "Should I add this appointment to your calendar?",
      noAppointments: "There is no appointment yet.",
      nextAppointment: "You have an appointment with {doctor} {when}.",
      tokenLine: "Your token is {token}.",
      doctorFallback: "the doctor",
      timeUnknown: "at an unknown time",
      todayDoses: "Today you need: {list}.",
      noMedicines: "No medicine is saved yet.",
      lowStock: "{name} is running low.",
      demoLoaded: "Demo data loaded. Have a look at the Medicines tab."
    }
  };

  // The line for the language the user last spoke.
  function t(key) {
    var pack = STRINGS[session.lang] || STRINGS.hi;
    return pack[key] != null ? pack[key] : STRINGS.hi[key];
  }

  // The whole conversation state. pending is the action being filled or confirmed.
  var session = { mode: "idle", pending: null, lastReply: "", unknownCount: 0, silenceCount: 0, echo: "", askedSlot: null, lang: "hi" };
  var started = false;

  // Reply in the language the user just used; ambiguous input keeps the last one.
  function noteLanguage(text) {
    var detected = Parser && Parser.detectLanguage ? Parser.detectLanguage(text) : null;
    if (detected) { session.lang = detected; }
    return session.lang;
  }
  function lang() { return session.lang === "en" ? "en" : "hi"; }


  /* ------------------------------------------------------------------ *
   * Talking: every reply goes out as a bubble and as speech.
   * ------------------------------------------------------------------ */

  function say(text) {
    var line = String(text == null ? "" : text).trim();
    if (!line) { return Promise.resolve(""); }
    session.lastReply = line;
    if (UI) { UI.addBubble("app", line); UI.setState("speaking"); }
    var spoken = Voice && Voice.speak ? Voice.speak(line, lang()) : Promise.resolve();
    return (spoken || Promise.resolve()).then(function () {
      if (UI) { UI.setState("idle"); }
      return line;
    });
  }
  function push(role, text) { if (UI && UI.addBubble) { UI.addBubble(role, text); } }
  function earcon(kind) { if (Voice && Voice.earcon) { Voice.earcon(kind); } }
  function fill(template, map) {
    return String(template || "").replace(/\{(\w+)\}/g, function (all, key) {
      return map && map[key] != null ? map[key] : all;
    });
  }
  function cap(word) {
    var text = String(word == null ? "" : word);
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }
  function hasSlots(slots) {
    return !!(slots && (slots.name || slots.doctor || slots.stock != null || (slots.doses && slots.doses.length)));
  }
  // "bp ki goli" reads back as "BP ki goli": short vowel-less words are acronyms.
  function displayName(name) {
    return String(name == null ? "" : name).trim().split(/\s+/).map(function (word) {
      return word.length <= 3 && /^[a-z]+$/.test(word) && !/[aeiou]/.test(word) ? word.toUpperCase() : word;
    }).join(" ");
  }
  function personName(name) { return displayName(name).split(" ").map(cap).join(" "); }
  function doctorName(name) {
    var clean = personName(name);
    if (!clean) { return ""; }
    return /^dr\b/i.test(clean) ? clean : "Dr. " + clean;
  }

  /* ------------------------------------------------------------------ *
   * Numbers: words for the ear, digits for the eye. A wrong stock or token
   * must be caught before saving, so readbacks always end in "Sahi hai?".
   * ------------------------------------------------------------------ */

  var NUMBER_TO_WORD = null;
  function numWord(value) {
    var n = Math.max(0, Math.round(Number(value) || 0));
    if (!NUMBER_TO_WORD) {
      NUMBER_TO_WORD = {};
      var table = Parser && Parser.numberWords ? Parser.numberWords : {};
      Object.keys(table).forEach(function (word) {
        if (!/^[a-z]+$/.test(word) || NUMBER_TO_WORD[table[word]] != null) { return; }
        NUMBER_TO_WORD[table[word]] = word;           // first spelling wins ("ek", "tees")
      });
    }
    if (NUMBER_TO_WORD[n] != null) { return NUMBER_TO_WORD[n]; }
    var hundreds = Math.floor(n / 100), rest = n % 100;
    if (hundreds && n < 1000 && NUMBER_TO_WORD[hundreds]) {
      return NUMBER_TO_WORD[hundreds] + " sau" + (rest && NUMBER_TO_WORD[rest] ? " " + NUMBER_TO_WORD[rest] : "");
    }
    return String(n).split("").join(" ");            // fallback: digit by digit
  }
  function numPhrase(value) {
    var n = Math.max(0, Math.round(Number(value) || 0));
    if (lang() === "en") { return String(n); }        // "30" is read as thirty
    var word = numWord(n);
    return n >= 100 && word !== String(n) ? word + ", yaani " + n : word;
  }
  // One, two, three... for English counts; Hindi words for Hinglish.
  function countWord(value) {
    var n = Math.max(0, Math.round(Number(value) || 0));
    if (lang() !== "en") { return numWord(n); }
    var words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
    return n >= 0 && n < words.length ? words[n] : String(n);
  }
  // "17:00" -> "shaam 5 baje" / "5 pm"; "10:30" -> "subah 10:30" / "10:30 am".
  function clockWords(clock) {
    var match = /^(\d{1,2}):(\d{2})$/.exec(String(clock == null ? "" : clock));
    if (!match) { return String(clock || ""); }
    var hour = parseInt(match[1], 10), minutes = match[2];
    var shown = hour > 12 ? hour - 12 : (hour === 0 ? 12 : hour);
    if (lang() === "en") {
      return shown + (minutes === "00" ? "" : ":" + minutes) + (hour >= 12 ? " pm" : " am");
    }
    return (hour >= 12 ? "shaam " : "subah ") + shown + (minutes === "00" ? " baje" : ":" + minutes);
  }
  function weekWord(count) {
    var n = Number(count) || 0;
    if (lang() === "en") { return n + (n === 1 ? " week" : " weeks"); }
    return numWord(n) + (n === 1 ? " hafta" : " hafte");
  }
  function dosePhrase(doses) {
    var labels = TIME_LABEL[lang()] || TIME_LABEL.hi;
    var parts = (doses || []).slice().sort(function (a, b) {
      return TIME_ORDER.indexOf(a.time) - TIME_ORDER.indexOf(b.time);
    }).map(function (dose) {
      return (labels[dose.time] || dose.time) + " " + countWord(dose.count);
    });
    return parts.join(", ");
  }
  function doseSentence(doses) {
    if (lang() !== "en") { return dosePhrase(doses); }
    var labels = { morning: "in the morning", afternoon: "in the afternoon", night: "at night" };
    var parts = (doses || []).slice().sort(function (a, b) {
      return TIME_ORDER.indexOf(a.time) - TIME_ORDER.indexOf(b.time);
    }).map(function (dose) {
      return countWord(dose.count) + " " + (labels[dose.time] || TIME_LABEL.en[dose.time] || dose.time);
    });
    return parts.join(", ");
  }
  function dayWord(day) {
    if (!day) { return ""; }
    return lang() === "en" ? (DAY_EN[day] || cap(day)) : cap(day);
  }

  /* ------------------------------------------------------------------ *
   * Slots: what is still missing, how answers are merged into the draft.
   * ------------------------------------------------------------------ */

  function missingMedicine(slots) {
    var missing = [];
    if (!slots || !slots.name) { missing.push("name"); }
    if (!slots || !slots.doses || !slots.doses.length) { missing.push("doses"); }
    if (!slots || slots.stock == null) { missing.push("stock"); }
    return missing;
  }
  function nextMissing(pending) {
    if (!pending) { return null; }
    if (pending.kind === "book") { return pending.slots.doctor ? null : "doctor"; }
    var missing = missingMedicine(pending.slots);
    return missing.length ? missing[0] : null;
  }
  function askFor(slot) {
    if (slot === "name") { return t("askName"); }
    if (slot === "doses") { return t("askDoses"); }
    if (slot === "stock") { return t("askStock"); }
    return t("askDoctor");
  }
  function mergeDoses(oldDoses, newDoses) {
    var counts = {}, times = [];
    (oldDoses || []).concat(newDoses || []).forEach(function (dose) {
      if (!dose || !dose.time) { return; }
      if (counts[dose.time] == null) { times.push(dose.time); }
      counts[dose.time] = Math.max(1, Number(dose.count) || 1);   // same time replaces
    });
    return times.sort(function (a, b) {
      return TIME_ORDER.indexOf(a) - TIME_ORDER.indexOf(b);
    }).map(function (time) { return { time: time, count: counts[time] }; });
  }
  function mergeSlots(pending, slots) {
    if (!pending || !slots) { return; }
    var target = pending.slots;
    if (slots.name) { target.name = slots.name; }
    if (slots.doctor) { target.doctor = slots.doctor; }
    if (slots.stock != null) { target.stock = slots.stock; }
    if (Array.isArray(slots.doses) && slots.doses.length) { target.doses = mergeDoses(target.doses, slots.doses); }
  }
  // A bare "tees" has no unit, so the parser cannot see it as stock. We asked the
  // question, so we accept the number here; "dono" means morning plus night.
  function bareNumber(text) {
    var clean = String(text == null ? "" : text).trim().toLowerCase();
    if (/^\d{1,4}$/.test(clean)) { return parseInt(clean, 10); }
    var table = Parser && Parser.numberWords ? Parser.numberWords : {};
    return clean.indexOf(" ") < 0 && table[clean] != null ? table[clean] : null;
  }
  function absorbAnswer(pending, raw, slots) {
    if (pending.kind === "medicine") {
      if (session.askedSlot === "doses" && !pending.slots.doses.length && BOTH_RE.test(raw)) {
        pending.slots.doses = [{ time: "morning", count: 1 }, { time: "night", count: 1 }];
        return;
      }
      if (session.askedSlot === "stock" && pending.slots.stock == null) {
        var number = bareNumber(raw);
        if (number != null) { pending.slots.stock = number; return; }
      }
    }
    mergeSlots(pending, slots);
  }
  // "nahi, stock chalis" disagrees and corrects at once: drop the disagreement so
  // the words "nahi" cannot end up as the medicine name.
  var NEGATION_RE = /\b(nahi|nahin|nhi|na|no|galat|wrong|not)\b/gi;
  function withoutNegation(text) { return String(text == null ? "" : text).replace(NEGATION_RE, " ").replace(/\s+/g, " ").trim(); }
  function correctionSlots(raw, r) {
    var cleaned = withoutNegation(raw);
    if (!cleaned || cleaned === String(raw).trim()) { return r.slots; }
    var fresh = Parser.parse(cleaned, parserContext());
    return (fresh && fresh.slots) || r.slots;
  }

  /* ------------------------------------------------------------------ *
   * Readbacks: what the app says before it touches the store.
   * ------------------------------------------------------------------ */

  function echoPrefix() {
    var heard = session.echo;
    session.echo = "";
    return heard ? fill(t("heard"), { text: heard }) + " " : "";
  }
  function medicineReadBack() {
    var slots = session.pending.slots;
    var parts = [displayName(slots.name) + ".", cap(doseSentence(slots.doses)) + "."];
    if (slots.stock != null) {
      if (lang() === "en") {
        var left = Math.max(0, Math.round(Number(slots.stock) || 0));
        parts.push(left + (left === 1 ? " tablet left." : " tablets left."));
      } else {
        parts.push(cap(numPhrase(slots.stock)) + " goli.");
      }
    }
    return echoPrefix() + parts.join(" ") + " " + t("confirmAsk");
  }
  function messageFor(doctor) { return fill(t("message"), { doctor: doctorName(doctor) }); }
  function lastVisitLine(doctor) {
    var visit = Store && Store.getLastVisit ? Store.getLastVisit(doctor) : null;
    if (!visit) { return ""; }
    var weeks = Math.round((Date.now() - Date.parse(visit.at)) / 604800000);
    if (isNaN(weeks) || weeks < 1) { return ""; }
    return fill(t("lastVisit"), { doctor: doctorName(visit.doctor), weeks: weekWord(weeks) });
  }
  function bookingReadBack() {
    var doctor = session.pending.slots.doctor;
    return echoPrefix() + (session.pending.context ? session.pending.context + " " : "") +
      fill(t("bookingAsk"), { message: messageFor(doctor) });
  }
  function whenPhrase(day, time) {
    var dayText = dayWord(day), clock = time ? clockWords(time) : "";
    if (lang() === "en") { return [dayText, clock ? "at " + clock : ""].filter(Boolean).join(" "); }
    return [dayText, clock].filter(Boolean).join(" ");
  }
  function clinicReadBack() {
    var slots = session.pending.slots;
    var when = whenPhrase(slots.day, slots.time);
    var line = when + (slots.token ? (when ? ", token " : "Token ") + numPhrase(slots.token) : "");
    return echoPrefix() + (line ? line + ". " : "") + t("calendarAsk");
  }
  function readBack() {
    var kind = session.pending ? session.pending.kind : "";
    if (kind === "book") { return bookingReadBack(); }
    if (kind === "clinic") { return clinicReadBack(); }
    return medicineReadBack();
  }

  // Merge, then either ask the next question or read the whole thing back.
  function advance() {
    if (!session.pending) { session.mode = "idle"; return say(t("noPending")); }
    var slot = nextMissing(session.pending);
    if (slot) {
      session.mode = "filling";
      session.askedSlot = slot;
      return say(echoPrefix() + askFor(slot));      // "Maine suna: ..." stays useful
    }
    if (session.pending.kind === "book") { session.pending.context = lastVisitLine(session.pending.slots.doctor); }
    session.mode = "confirming";
    session.askedSlot = null;
    return say(readBack());
  }

  /* ------------------------------------------------------------------ *
   * Store side: commit, lists, read-only answers.
   * ------------------------------------------------------------------ */

  function refreshLists() {
    if (!UI || !Store) { return; }
    UI.renderMedicines(Store.getMedicines());
    UI.renderAppointments(sortedAppointments());
  }
  // UI marks the first card "Agli appointment", so booked ones come first, oldest booking first.
  function sortedAppointments() {
    var list = Store && Store.getAppointments ? Store.getAppointments() : [];
    return list.slice().sort(function (a, b) {
      var booked = (b.status === "booked" ? 1 : 0) - (a.status === "booked" ? 1 : 0);
      return booked || String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
    });
  }
  function commitPending() {
    var pending = session.pending;
    if (!pending) { session.mode = "idle"; return say(t("noPending")); }
    session.pending = null;
    session.mode = "idle";
    session.echo = "";
    session.askedSlot = null;
    if (pending.kind === "book") { return sendWhatsApp(pending); }
    if (pending.kind === "clinic") {
      Store.addAppointment({ doctor: doctorName(pending.slots.doctor), day: pending.slots.day, time: pending.slots.time, token: pending.slots.token });
      refreshLists();
      earcon("saved");
      return say(t("savedAppointment"));
    }
    Store.addMedicine({ name: displayName(pending.slots.name), doses: pending.slots.doses, stock: pending.slots.stock });
    refreshLists();
    earcon("saved");
    return say(t("saved"));
  }
  function undoLine() {
    var done = Store && Store.undo ? Store.undo(lang()) : null;
    refreshLists();
    return done ? cap(done) + "." : t("noUndo");
  }
  function nextAppointment() {
    var list = sortedAppointments();
    if (!list.length) { return t("noAppointments"); }
    var appt = list[0];
    var when = whenPhrase(appt.day, appt.time);
    var line = fill(t("nextAppointment"), { doctor: doctorName(appt.doctor) || t("doctorFallback"), when: when || t("timeUnknown") });
    return appt.token ? line + " " + fill(t("tokenLine"), { token: numPhrase(appt.token) }) : line;
  }
  function todayDoses() {
    var meds = Store && Store.getMedicines ? Store.getMedicines() : [];
    if (!meds.length) { return t("noMedicines"); }
    var glue = lang() === "en" ? ", " : " ";
    var parts = meds.map(function (med) {
      var when = med.doses && med.doses.length ? glue + doseSentence(med.doses) : "";
      return displayName(med.name) + when;
    });
    var line = fill(t("todayDoses"), { list: parts.join("; ") });
    var low = meds.filter(function (med) { return typeof med.stock === "number" && med.stock < 10; });
    return low.length ? line + " " + fill(t("lowStock"), { name: displayName(low[0].name) }) : line;
  }

  /* ------------------------------------------------------------------ *
   * Booking: WhatsApp draft, then the mock clinic reply.
   * ------------------------------------------------------------------ */

  function sendWhatsApp(pending) {
    var url = "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(messageFor(pending.slots.doctor));
    try { if (G.open) { G.open(url, "_blank", "noopener"); } } catch (e) { /* popup blocked is fine */ }
    session.pending = { kind: "clinic", slots: { doctor: pending.slots.doctor, day: null, time: null, token: null }, context: "" };
    session.mode = "waitingClinic";
    var opened = say(t("messageOpened"));
    if (G.setTimeout) { G.setTimeout(mockClinicReply, CLINIC_DELAY_MS); }
    return opened;
  }
  // Five seconds later the clinic "answers"; the reply is parsed, then read back.
  function mockClinicReply() {
    if (session.mode !== "waitingClinic" || !session.pending || !Parser) { return; }
    var reply = Parser.parseClinicReply(t("clinicReply")) || {};
    var slots = session.pending.slots;
    slots.day = reply.day || null;
    slots.time = reply.time || null;
    slots.token = reply.token || null;
    session.mode = "confirming";
    push("app", t("clinicReply"));
    say(clinicReadBack());
  }

  /* ------------------------------------------------------------------ *
   * The two modes that finish an action.
   * ------------------------------------------------------------------ */

  // Confirming: yes saves, no throws away, anything else is a correction.
  function confirmStep(raw, r) {
    var pending = session.pending;
    if (!pending) { session.mode = "idle"; return say(t("noPending")); }
    if (r.intent === "yes") { return commitPending(); }
    if (r.intent === "no") {
      session.pending = null;
      session.mode = "idle";
      session.echo = "";
      return say(t("discarded"));
    }
    if (changesAction(pending, r.intent)) { return startAction(r.intent, raw, r); }
    if (pending.kind === "clinic") {
      var reply = (Parser && Parser.parseClinicReply ? Parser.parseClinicReply(raw) : null) || {};
      if (reply.day) { pending.slots.day = reply.day; }
      if (reply.time) { pending.slots.time = reply.time; }
      if (reply.token) { pending.slots.token = reply.token; }
    } else {
      mergeSlots(pending, correctionSlots(raw, r));
      // A new doctor means new "last visit" context.
      if (pending.kind === "book") { pending.context = lastVisitLine(pending.slots.doctor); }
    }
    session.echo = r.confidence < 0.7 ? raw : "";
    return say(readBack());
  }
  // Filling: take the answer to the question we just asked, then continue.
  function fillStep(raw, r) {
    var pending = session.pending;
    if (!pending) { session.mode = "idle"; return say(t("noPending")); }
    if (r.intent === "no") {
      session.pending = null;
      session.mode = "idle";
      return say(t("discarded"));
    }
    if (r.intent === "yes") {
      var slot = nextMissing(pending);
      return say(slot ? askFor(slot) : readBack());
    }
    if (changesAction(pending, r.intent)) { return startAction(r.intent, raw, r); }
    absorbAnswer(pending, withoutNegation(raw), correctionSlots(raw, r));
    return advance();
  }

  /* ------------------------------------------------------------------ *
   * Entry point: speech and the typed box both land in handleText().
   * ------------------------------------------------------------------ */

  function handleText(text) {
    var raw = String(text == null ? "" : text).trim();
    if (!raw) { return Promise.resolve(""); }
    noteLanguage(raw);                               // reply in the language just spoken
    if (Voice && Voice.cancel) { Voice.cancel(); }   // typing stops any stale listen/speech
    push("user", raw);
    var r = Parser.parse(raw, parserContext());
    var intent = r.intent;

    // Global commands work in every mode.
    if (intent === "undo") { session.unknownCount = 0; return say(undoLine()); }
    if (intent === "repeat") { return say(session.lastReply || t("noRepeat")); }
    if (intent === "stop") { return stopAll(); }
    if (intent === "help") { session.unknownCount = 0; return say(t("help")); }
    if (intent === "next_appointment") { session.unknownCount = 0; return say(nextAppointment()); }
    if (intent === "today_doses") { session.unknownCount = 0; return say(todayDoses()); }

    if (session.mode === "waitingClinic") { return say(t("waitingClinic")); }
    if (session.mode === "confirming") { return confirmStep(raw, r); }
    if (session.mode === "filling") { return fillStep(raw, r); }

    session.unknownCount = intent === "unknown" ? session.unknownCount + 1 : 0;
    if (intent === "yes" || intent === "no") { return say(t("noPending")); }
    if (intent === "add_medicine" || intent === "book_appointment") { return startAction(intent, raw, r); }
    // Unknown twice in a row: slow down and switch to guided questions.
    if (session.unknownCount >= 2) {
      session.unknownCount = 0;
      session.pending = { kind: "medicine", slots: { name: null, doses: [], stock: null }, context: "" };
      session.mode = "filling";
      session.askedSlot = "name";
      return say(t("slowDown") + " " + t("askName"));
    }
    return say(t("didntGet"));
  }

  // Parser reuse: the draft completes what the answer left out, pending picks intent.
  function parserContext() {
    var pending = session.pending;
    if (!pending) { return {}; }
    return { pending: pending.kind === "book" ? "doctor" : "medicine", draft: pending.slots };
  }

  // A brand new medicine or booking request starts that action, even mid-draft.
  function startAction(intent, raw, r) {
    session.echo = r.confidence < 0.7 && hasSlots(r.slots) ? raw : "";
    session.askedSlot = null;
    if (intent === "book_appointment") {
      session.pending = { kind: "book", slots: { doctor: r.slots.doctor || "" }, context: "" };
    } else {
      session.pending = {
        kind: "medicine",
        slots: { name: r.slots.name || null, doses: (r.slots.doses || []).slice(), stock: r.slots.stock == null ? null : r.slots.stock },
        context: ""
      };
    }
    return advance();
  }
  // "BP ki goli ... Sahi hai?" then "Dr. Sharma ki appointment" is a new request,
  // not a correction of the medicine.
  function changesAction(pending, intent) {
    return (pending.kind === "medicine" && intent === "book_appointment") ||
      (pending.kind === "book" && intent === "add_medicine");
  }

  function stopAll() {
    if (Voice && Voice.cancel) { Voice.cancel(); }
    session.pending = null;
    session.mode = "idle";
    session.echo = "";
    session.askedSlot = null;
    if (UI) { UI.setState("idle"); }
    return say(t("stopped"));
  }

  /* ------------------------------------------------------------------ *
   * Voice: one listen cycle, then the same handleText() the box uses.
   * ------------------------------------------------------------------ */

  function focusText() {
    var input = G.document ? G.document.getElementById("textInput") : null;
    if (input && input.focus) { try { input.focus(); } catch (e) { /* ignore */ } }
  }
  function listen() {
    if (!Voice || !Voice.supported || !Voice.supported.recognition) {
      focusText();
      return say(t("noMic"));
    }
    Voice.cancel();                                  // never listen while speaking
    if (UI) { UI.setState("listening"); }
    earcon("listen");
    return Voice.listenOnce({ lang: lang() }).then(function (heard) {
      if (heard && heard.text) {
        session.silenceCount = 0;
        return handleText(heard.text);
      }
      var error = heard && heard.error;
      if (error === "unsupported" || error === "denied") {
        if (UI) { UI.setState("idle"); }
        focusText();
        return say(error === "denied" ? t("micBlocked") : t("noMic"));
      }
      session.silenceCount += 1;
      if (UI) { UI.setState("idle"); }
      if (session.silenceCount >= 2) {
        focusText();
        return say(t("noisy"));
      }
      return say(t("silence"));
    });
  }

  function demo() {
    if (!Store || !Store.loadDemo) { return Promise.resolve(""); }
    Store.loadDemo();
    session.pending = null;
    session.mode = "idle";
    session.echo = "";
    session.askedSlot = null;
    refreshLists();
    return say(t("demoLoaded"));
  }

  function init() {
    if (started || !UI || !Parser || !Store) { return; }
    started = true;
    UI.bind({
      onBolo: listen,
      onSendText: handleText,
      onDemo: demo,
      onTab: function (name) { if (name === "medicines" || name === "clinic") { refreshLists(); } }
    });
    UI.setState("idle");
    refreshLists();
    var micMissing = !(Voice && Voice.supported && Voice.supported.recognition);
    if (micMissing) { focusText(); }
    say(micMissing ? t("welcome") + " " + t("noMic") : t("welcome"));
  }

  // index.html loads this last with defer, so the DOM is ready here.
  if (G.document && G.Store && G.Parser) {
    if (G.document.readyState === "loading") { G.document.addEventListener("DOMContentLoaded", init); }
    else { init(); }
  }

  return {
    init: init,
    handleText: handleText,
    session: session,
    STRINGS: STRINGS,
    detectLanguage: function (text) { return Parser && Parser.detectLanguage ? Parser.detectLanguage(text) : null; }
  };
});
