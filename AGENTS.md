# Bolo, Ho Gaya: hackathon prototype

Voice organizer for blind and motor-impaired adults: book clinic visits,
manage medicines, all by voice.

## Hard rules (the judges' gate)
- Stack: plain HTML, CSS, vanilla JS, served by nginx:alpine. No build step.
- `docker compose up` must start the app on port 3000 with NO keys and NO .env.
- Main screen must load with no keys. Optional features show "key not set".
- Include .env.example with placeholders only.
- Write real code (300+ lines of our own). Public repo.
- Never use a localhost-only trick that breaks in Docker.

## Voice
- Web Speech API (SpeechRecognition hi-IN, speechSynthesis Hindi, rate 0.9).
- Stop listening while speaking.
- Every voice action must also work from a text box and buttons, because
  the mic may be blocked or unsupported on the judges' machine.
- speechProvider abstraction: "browser" default, optional "wispr" stub.

## Scope
IN: medicine entry, booking with MOCK clinic reply, undo, error handling,
demo data. OUT: real WhatsApp sending, real recording, accounts, PWA.

## Working style
- Do one step at a time. After each step, tell me how to test it.
- Keep files small: index.html, style.css, js/voice.js, js/parser.js,
  js/flows.js, js/store.js, js/ui.js.
- Commit-ready code only. No placeholder TODOs in the main path.

## Module contract (plain <script> tags, globals, no modules, no build)
Load order in index.html: store.js, parser.js, voice.js, ui.js, flows.js

Parser.parse(text, ctx) -> {
  intent: "add_medicine" | "book_appointment" | "next_appointment" |
          "today_doses" | "yes" | "no" | "undo" | "repeat" | "stop" |
          "help" | "unknown",
  slots: {
    // add_medicine
    name: string|null,
    doses: [{ time: "morning"|"afternoon"|"night", count: number }],
    stock: number|null,
    // book_appointment
    doctor: string|null
  },
  missing: string[],      // e.g. ["doses","stock"], asked in this order
  confidence: number,     // 0..1
  raw: string
}
Parser.parseClinicReply(text) -> { day, time, token } (any may be null)
Parser.numberWords: Hindi/English number words to integers.

Store (localStorage key "bolo_v1", try/catch around every access):
  Store.getMedicines(), Store.addMedicine(m), Store.logDose(medId, time)
  Store.getAppointments(), Store.addAppointment(a)
  Store.getLastVisit(doctor)
  Store.pushUndo(action), Store.undo() -> description string or null
  Store.loadDemo(), Store.reset()

Voice:
  Voice.supported -> {recognition: bool, speech: bool}
  Voice.speak(text) -> Promise (resolves when finished)
  Voice.listenOnce() -> Promise<{text, confidence} | {error:"silence"|"denied"|"unsupported"}>
  Voice.cancel(), Voice.earcon("listen"|"saved"|"error")

UI:
  UI.addBubble(role: "user"|"app", text), UI.setState("idle"|"listening"|"speaking"|"thinking")
  UI.renderMedicines(list), UI.renderAppointments(list), UI.showTab(name)
  UI.bind({ onBolo, onSendText, onDemo, onTab })

Flows:
  Flows.init() wires everything. Flows.handleText(text) is the single entry
  point for both speech and the typed box.

Every user-facing string is Hinglish (Latin script) and stored in one
STRINGS object in flows.js. Replies: max two short sentences.