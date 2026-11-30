# Bolo, Ho Gaya

A voice-first organizer that helps blind, low-vision and motor-impaired adults
manage their own health: book clinic visits, record medicine schedules, and get
reminders, entirely by voice.

**Say it. Hear it confirmed. Ho gaya.**

## Run it

    docker compose up

Then open http://localhost:3000. No API keys or `.env` file needed.

Stop it with:

    docker compose down

## What you should see

The main screen has a large circular **Bolo** button, a status line, a text box
with a **Send** button, and a **Last reply** area. Voice logic is not wired up
yet, so the buttons do not do anything in this skeleton.

## Try these phrases

- "Dr. Sharma ko dikhaye kaafi time ho gaya, appointment book karo"
- "BP ki goli, subah ek, raat ko ek, tees goli"
- "Undo"
- "Agla appointment kab hai?"

No microphone? Type the same phrases into the text box.

## Project layout

    docker-compose.yml   nginx:alpine serving ./app on port 3000
    app/index.html       main screen
    app/style.css        teal and soft yellow theme
    app/js/voice.js      speech input/output
    app/js/parser.js     phrase parsing
    app/js/flows.js      appointment and medicine flows
    app/js/store.js      in-browser state
    app/js/ui.js         DOM wiring
    .env.example         optional placeholders only

## What is real and what is simulated

Real: voice input and output, parsing, confirmation, undo, error handling.
Simulated in this prototype: the clinic's WhatsApp reply, visit recording.
Planned for the finale: real WhatsApp flow, recorded visit summaries,
Awadhi and Bhojpuri speech support.
