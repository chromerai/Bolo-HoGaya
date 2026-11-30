(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) { module.exports = api; } if (root) { root.UI = api; }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  // Bolo, Ho Gaya UI: plain DOM only. No business logic, no framework.
  var G = typeof globalThis !== "undefined" ? globalThis : {}, doc = G.document || null;
  var MAX_BUBBLES = 50;
  var STATUS_TEXT = { idle: "Bol Bhai, main sun raha hoon", listening: "Sun raha hoon...", speaking: "Bol raha hoon...", thinking: "Samajh raha hoon..." };
  var TIME_LABEL = { morning: "subah", afternoon: "dopahar", night: "raat" };
  var TAB_LABEL = { home: "Baat", medicines: "Dawai", clinic: "Clinic" };
  var TABS = ["home", "medicines", "clinic"];
  var LIST_ID = { home: "chat", medicines: "medicineList", clinic: "appointmentList" };
  var ensured = false;
  function byId(id) { return doc ? doc.getElementById(id) : null; }
  function make(tag, className, text) {
    var node = doc.createElement(tag);
    if (className) { node.className = className; }
    if (text != null) { node.textContent = String(text); }
    return node;
  }
  function add(parent, node) { if (parent) { parent.appendChild(node); } return node; }
  function attrs(node, map) {
    Object.keys(map).forEach(function (key) { node.setAttribute(key, map[key]); });
    return node;
  }
  function need(id, tag, className, parent, text, map) {
    var node = byId(id) || add(parent, make(tag, className, text));
    node.id = id;
    return map ? attrs(node, map) : node;
  }
  // Builds anything the markup forgot, so the UI never depends on exact HTML.
  function ensureUI() {
    if (ensured || !doc) { return; }
    ensured = true;
    var root = doc.querySelector("main") || doc.body, row = make("div", "text-row");
    need("bolo", "button", "bolo-button", root, "Bolo", { type: "button", "aria-label": "Bolo, sunna shuru karo" });
    need("status", "p", "status", root, STATUS_TEXT.idle, { role: "status" });
    need("chat", "div", "chat", root);
    need("textInput", "input", "", row, null, { type: "text", "aria-label": "Type what you want to say" });
    need("sendBtn", "button", "send-button", row, "Send", { type: "button", "aria-label": "Send typed text" });
    if (row.children.length) { add(root, row); }
    need("demoBtn", "button", "demo-button", root, "Demo data bharo", { type: "button" });
    if (!doc.querySelector("[data-tab]")) {
      var nav = attrs(make("nav", "tabs"), { "aria-label": "Sections" });
      TABS.forEach(function (name) {
        add(nav, attrs(make("button", "tab", TAB_LABEL[name]), {
          type: "button", role: "tab", "data-tab": name, "aria-controls": "tab-" + name,
          "aria-selected": name === "home" ? "true" : "false" }));
      });
      add(root, nav);
    }
    TABS.forEach(function (name) {
      var listClass = name === "home" ? "chat" : "list", panel = byId("tab-" + name);
      if (!panel) {
        panel = add(root, attrs(make("section", "panel"), { id: "tab-" + name, role: "tabpanel" }));
        panel.hidden = name !== "home";
      }
      need(LIST_ID[name], "div", listClass, panel);
    });
  }
  function addBubble(role, text) {
    ensureUI();
    var chat = byId("chat"), who = role === "user" ? "user" : "app";
    if (!chat) { return null; }
    chat.setAttribute("aria-live", "polite");
    add(chat, attrs(make("div", "bubble " + who, text), { "data-role": who }));
    while (chat.children.length > MAX_BUBBLES) { chat.removeChild(chat.firstChild); }
    chat.scrollTop = chat.scrollHeight;
    return chat.lastElementChild;
  }
  function setState(name) {
    ensureUI();
    var state = STATUS_TEXT[name] ? name : "idle", bolo = byId("bolo"), status = byId("status");
    if (bolo) { bolo.setAttribute("data-state", state); }
    if (status) { status.textContent = STATUS_TEXT[state]; }
    return state;
  }
  function card(title, lines) {
    var node = make("article", "card");
    node.appendChild(make("h3", "card-title", title));
    lines.forEach(function (line) { node.appendChild(make("p", "card-line", line)); });
    return node;
  }
  function doseText(doses) {
    var parts = (doses || []).map(function (d) { return (TIME_LABEL[d.time] || d.time) + " " + d.count; });
    return parts.length ? parts.join(" · ") : "Time set nahi";
  }
  function renderMedicines(list) {
    ensureUI();
    var box = byId("medicineList"), items = Array.isArray(list) ? list : [];
    if (!box) { return; } box.textContent = "";
    if (!items.length) { box.appendChild(make("p", "empty", "Abhi koi dawai nahi")); return; }
    items.forEach(function (med) {
      var stock = med.stock, node = card(med.name || "Dawa", [doseText(med.doses)]);
      var line = make("p", "card-line", stock == null ? "Stock pata nahi" : "Stock " + stock);
      if (typeof stock === "number" && stock < 10) { line.appendChild(doc.createTextNode(" ")); line.appendChild(make("span", "badge", "kam hai")); }
      node.appendChild(line); box.appendChild(node);
    });
  }
  function renderAppointments(list) {
    ensureUI();
    var box = byId("appointmentList"), items = Array.isArray(list) ? list : [];
    if (!box) { return; } box.textContent = "";
    if (!items.length) { box.appendChild(make("p", "empty", "Abhi koi appointment nahi")); return; }
    items.forEach(function (appt, index) {
      var when = [appt.day, appt.time].filter(Boolean).join(" · "), node = card(appt.doctor || "Doctor", [when || "Time pata nahi"]);
      if (appt.token) { node.appendChild(make("p", "card-line", "Token " + appt.token)); }
      else if (appt.status) { node.appendChild(make("p", "card-line", appt.status)); }
      if (index === 0) { node.className += " next"; node.insertBefore(make("p", "card-kicker", "Agli appointment"), node.firstChild); }
      box.appendChild(node);
    });
  }
  function showTab(name) {
    ensureUI();
    var target = TABS.indexOf(name) >= 0 ? name : "home", tabs = doc.querySelectorAll("[data-tab]");
    TABS.forEach(function (tab) { var panel = byId("tab-" + tab); if (panel) { panel.hidden = tab !== target; } });
    for (var i = 0; i < tabs.length; i += 1) { tabs[i].setAttribute("aria-selected", tabs[i].getAttribute("data-tab") === target ? "true" : "false"); }
    return target;
  }
  function bind(handlers) {
    ensureUI();
    var h = handlers || {}, bolo = byId("bolo"), input = byId("textInput"), send = byId("sendBtn"), demo = byId("demoBtn");
    function fire(name, value) { if (typeof h[name] === "function") { h[name](value); } }
    function submit() {
      var value = input ? String(input.value || "").trim() : "";
      if (!value) { return; }
      input.value = "";
      fire("onSendText", value);
    }
    if (bolo) {
      bolo.addEventListener("click", function () { fire("onBolo"); });
      // Space is handled here (default prevented) so it cannot also fire a click.
      bolo.addEventListener("keydown", function (event) {
        if (event.key === " " || event.key === "Spacebar") { event.preventDefault(); fire("onBolo"); }
      });
    }
    if (demo) { demo.addEventListener("click", function () { fire("onDemo"); }); }
    if (send) { send.addEventListener("click", submit); }
    if (input) { input.addEventListener("keydown", function (event) { if (event.key === "Enter") { event.preventDefault(); submit(); } }); }
    var tabs = doc.querySelectorAll("[data-tab]");
    for (var i = 0; i < tabs.length; i += 1) {
      tabs[i].addEventListener("click", function (event) { var name = event.currentTarget.getAttribute("data-tab"); showTab(name); fire("onTab", name); });
    }
  }
  return { addBubble: addBubble, setState: setState, renderMedicines: renderMedicines, renderAppointments: renderAppointments, showTab: showTab, bind: bind };
});
