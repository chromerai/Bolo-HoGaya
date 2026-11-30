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
