# Resilience & fallback review

Every defensive behaviour currently baked into `parser.js`, `store.js`, `voice.js`
and `ui.js`, plus the markup assumptions behind them. Nothing here is required for
the happy path: delete a fallback and the demo still works, so this is the list to
check for "do these rules make sense together?".

Read top to bottom per module, then jump to **Cross-module effects** — that is where
the combinations can surprise you.

---

## 1. Parser (`app/js/parser.js`)

| Trigger | Behaviour | Risk / note |
|---|---|---|
| Empty or whitespace input | `intent:"unknown"`, `confidence:0.1`, `slots:{}` | Flows must not crash on `slots.name` |
| Any unparsed sentence | `intent:"unknown"`, `confidence:0.2` | Normal path for chit-chat |
| No medicine name found | `intent:"add_medicine"`, `slots.name:null`, `missing` starts with `"name"` | "dawai" / "goli" alone → follow-up |
| Time without a count | Dose count defaults to **1** | "subah goli" silently means 1 |
| Same time twice | Counts summed into one dose entry | "subah ek, subah do" → 3 |
| No stock said | `stock:null` and `"stock"` appended to `missing` | Forces a stock question after a complete schedule |
| Number followed by a duration word | Number consumed and **ignored** (`30 din` does nothing) | Contract has no `days` slot |
| Bare number + unit (`tees goli`) | Treated as `stock:30` | Decided by you earlier |
| Unit word next to a name | Kept in the name (`BP ki goli`) | Otherwise dropped as a unit |
| Unit said first (`ek goli BP ki`) | Reordered to `bp ki goli` | Uses a stripped trailing `ki` as connector |
| Hindi/English/Devanagari numbers | All mapped (`ek`, `one`, `एक`, `१`) | Devanagari digits normalised to ASCII |
| `shaam` / `evening` / `raat` | All map to `time:"night"` | There is no evening slot in the contract |
| `din mein do baar` | Frequency numbers consumed, `doses:[]` | Cannot fill a dose; stays in `missing` |
| Unknown words | Become name material | Garbage in, garbage name (lowercased) |
| Names | Always lowercased (`bp ki goli`) | Display casing is a flows decision |
| `ctx.pending` set and text unrecognised | Forces `add_medicine` (or `book_appointment` for `doctor`) | Keeps follow-ups working |
| `undo` / `stop` while a follow-up is pending | Intent wins over `ctx.pending` | Escape hatch from a stuck follow-up |
| `ctx.draft` supplied | Fills any slot the new text did not provide, then recomputes `missing` | Draft fields win only when parser is empty |
| Punctuation between words | Walking across a comma stops slot matching | "tablet, one in the morning" no longer reads 1 as stock |
| English sentence glue | `i/took/take/my/in/on/at/with/to/want/need/...` ignored as filler | Keeps English names clean (`BP tablet`, not `BP tablet in`) |
| "How many tablets are left?" | `intent:"unknown"` | It is a stock question; the contract has no such intent, so flows asks again |
| `detectLanguage(text)` | `"hi"` / `"en"` / `null` | Devanagari → hi; Hindi vs English marker words decide; ties and neutral commands → null |
| Booking with no doctor | `slots.doctor:null`, `missing:["doctor"]` | Doctor extraction has 3 fallbacks: after `doctor/dr`, before `se/paas`, else leftover name words |
| `parseClinicReply` with junk | `{day:null,time:null,token:null}` | Never throws |
| Clinic reply `"kal 10 baje"` | Time guessed as `10:00` by AM/PM words | No date maths, no year handling |
| LLM | Always `ai:"key not set"`, `source` absent | No network call exists |

Confidence values emitted: `0.4` base medicine, `+0.2` name, `+0.2` doses, `+0.1` stock
(max `0.95`); booking `0.8`/`0.45`; commands `0.95`; unknown `0.2`; empty `0.1`.

---

## 2. Store (`app/js/store.js`)

| Trigger | Behaviour | Risk / note |
|---|---|---|
| `localStorage` missing (Node/tests) | Works from an in-memory object | Not persisted, no warning |
| Corrupt JSON under `bolo_v1` | Falls back to empty state, no throw | Silent data loss, by design |
| `localStorage` blocked (private mode) | Reads return empty, writes swallowed | "Saved" confirmation may be a lie |
| Quota full on write | Write ignored, app keeps working | Same silent-loss risk |
| Non-array section in storage | Reset to `[]`; unknown keys dropped | Partial writes survive |
| `stock` not a number | Stored as `null`, never NaN | UI shows "Stock pata nahi" |
| Negative stock | Clamped to `0` | Dose still logged |
| Dose count `< 1` or missing | Clamped to `1` | |
| `logDose` unknown `medId` | Returns `null`, nothing written | Flows must handle null |
| `logDose` unknown time | Count defaults to `1`, still logged | |
| Getters | Return `.slice()` copies of arrays | **Shallow**: nested medicine objects are shared |
| Undo stack | Last 10 actions only | Older undo silently unreachable |
| `undo()` with empty stack | Returns `null` | Flows need a "kuch undo nahi" line |
| Unknown undo action type | Pops it, returns `"Wapas ho gaya"` | No-op rather than error |
| `getLastVisit("")` | Returns `null` | |
| Visit with unparseable date | Skipped | |
| Future-dated visit | Not treated as a past visit | Keeps booked visits out |
| Doctor matching | Case-insensitive **substring** | "sharma" matches "Dr. Sharma" |
| `loadDemo()` | Seeds visits/medicines directly, clears undo stack | Demo rows cannot be undone |
| `reset()` | Wipes everything and saves | No confirmation |
| `_selfTest()` | Backs up state, runs 10 checks, restores | If restore throws, state resets to empty — console-only tool |
| Multiple tabs | No `storage` event sync | Last write wins |

---

## 3. Voice (`app/js/voice.js`)

| Trigger | Behaviour | Risk / note |
|---|---|---|
| No SpeechRecognition | `Voice.supported.recognition:false`; `listenOnce()` resolves `{error:"unsupported"}` | Captured once at script load |
| No speechSynthesis | `supported.speech:false`; `speak()` resolves immediately | |
| Nothing said for 10 s | Resolves `{error:"silence"}`, mic aborted | Only before the first word |
| User stops talking | Mic closes after **1.4 s of quiet**, returning everything heard | Replaces the old 6 s hard stop |
| Long answer with pauses | Interim results keep the session alive; finals are joined in order | `continuous:true`, `interimResults:true` |
| Phone ends the session at a pause | A fresh recogniser is opened (up to 4 times) and already-heard text is carried over | Mobile Chrome ignores `continuous` often |
| A single turn runs long | Hard cap at 30 s, returns what it has | Never hangs |
| Permission denied | `{error:"denied"}` for `not-allowed`, `service-not-allowed`, `permission-denied`, `permission_denied` | |
| Any other recognition error | `{error:"silence"}`, unless words were already heard | **Network and language errors look like silence** |
| `rec.start()` throws | `{error:"silence"}` | |
| Second `listenOnce()` while one is pending | First resolves `{error:"silence"}`, second starts | No queueing |
| Result arrives | Highest-confidence alternative wins, per result index | Finals appended once; re-fired results do not duplicate |
| Cleanup | Handlers nulled, timers cleared, `abort()` once, single-settle guard | No leaking listeners |
| `speak()` while listening | Pending listen resolves `{error:"silence"}` first | Prevents hearing itself |
| Voice choice | Hindi: `hi-IN` → any `hi` → `en-IN`; English: `en-IN` → any `en` | A missing voice is not an error |
| TTS language | `speak(text, "hi"\|"en")` sets `lang`, rate `0.9` (Hindi) / `0.95` (English) | Flows passes the detected language |
| TTS never fires `onend` | Resolves after `1500 ms + 120 ms/char` | Long text could be cut early on slow machines |
| `speak()` throws | Resolves immediately | |
| `cancel()` | Settles pending listen + speech | |
| `earcon()` without WebAudio | Returns `false` | Safe to call blind |
| First `earcon()` | Creates `AudioContext` lazily, tries `resume()` | Needs a real user gesture to be audible |
| Unknown earcon kind | Returns `false`, plays nothing | |

`listenOnce({lang})` accepts `"hi"`/`"en"` (or full locales); `localeFor()` normalises them.
`listenOnce()` and `speak()` never reject; every path resolves.

---

## 4. UI (`app/js/ui.js`)

| Trigger | Behaviour | Risk / note |
|---|---|---|
| Any missing element | `ensureUI()` creates `#bolo`, `#status`, `#chat`, `#textInput`, `#sendBtn`, `#demoBtn`, tabs, panels | Runs once, lazily, from every public method |
| No `<main>` | Falls back to `document.body` | |
| Fallback-created nodes | Appended at the end of the container, with the same CSS classes | Layout order differs from `index.html` |
| `#chat` missing | `addBubble()` returns `null` | Other methods still work |
| Bubble role not `"user"` | Rendered as `"app"` | |
| More than 50 bubbles | Oldest removed | |
| Unknown `setState(name)` | Falls back to `idle` | Status text never empty |
| Non-array list passed | Renders the empty state | |
| `stock` is `null` | "Stock pata nahi", no badge | |
| `stock < 10` | Adds `kam hai` badge | Only for real numbers |
| Appointment without day/time | "Time pata nahi" | |
| Appointment without token | Shows `status` instead | |
| Appointment list | First item is presented as "Agli appointment" | **Ordering is not computed here** |
| `showTab("nonsense")` | Opens `home` | |
| Panel element missing | Skipped, no throw | |
| `bind()` with missing nodes | That handler is simply not attached | |
| Empty text box | Send/Enter do nothing | |
| Bolo **Space** key | Handled explicitly with `preventDefault()` | Prevents the native double-click |
| Other buttons | Native `Enter`/`Space` activation | No custom key handling |
| `bind()` called twice | Handlers attach twice | Flows should call once |

---

## 5. Markup & CSS assumptions (`index.html`, `style.css`)

- `index.html` now ships **exactly** the contract IDs: `#bolo`, `#status`, `#chat`,
  `#textInput`, `#sendBtn`, `#demoBtn`, `[data-tab]` buttons, `#tab-home`,
  `#tab-medicines`, `#tab-clinic`, `#medicineList`, `#appointmentList`.
- If an old ID such as `#bolo-button` is reintroduced alongside the new markup,
  `ui.js` creates a **second** `#bolo` → two big buttons. The auto-create is a safety
  net, not a migration path.
- `#chat` lives inside `#tab-home`, so bubbles keep accumulating while another tab is
  open, just off-screen.
- The listening ring is pure CSS: `.bolo-button[data-state="listening"]` plus
  `prefers-reduced-motion` disabling both animations.
- `style.css` keeps a legacy `#text-input` selector next to `#textInput`; harmless but
  removable.
- The old `.last-reply` panel and its CSS were removed; nothing references them.

---

## 6. Cross-module effects (review these together)

1. **Store memory fallback vs "Ho gaya" confirmation.** With storage blocked, the app
   still confirms saves, then loses data on reload. Nothing surfaces this today.
2. **Getters are shallow.** `Store.getMedicines()[0].stock = 0` mutates persisted state
   without an undo entry. Flows should treat returned records as read-only.
3. **`missing` requires stock.** `"BP ki goli, subah ek"` needs a stock answer before
   `missing` is empty. That is two questions for one simple sentence; decide if the
   demo should instead treat stock as optional.
4. **`tees goli` vs schedule.** Parser gives `stock:30` and `missing:["doses"]`; flows
   then asks when/how many. The number is never mistaken for duration, but also never
   turned into a "30 din chalega" estimate — that estimate belongs in flows.
5. **UI "next appointment" = index 0, store returns insertion order.** Newest is last,
   so the card labelled "Agli" may actually be the oldest appointment. Flows must sort
   (by day/time) before calling `renderAppointments`, or UI needs real date logic.
6. **Lowercase names everywhere.** Parser returns `bp ki goli`, store keeps what it gets,
   UI prints it. The demo seeds `"BP ki goli"` (mixed case), so a judge sees both
   casings depending on path. Flows should normalise display casing once.
7. **Voice failure looks like silence.** Network or language errors arrive as
   `{error:"silence"}`, so flows cannot honestly say "internet problem". Only `denied`
   and `unsupported` are distinguishable.
8. **Voice confidence 0 is normal.** Any confidence threshold in flows would reject
   valid hi-IN transcripts; use the parser's confidence/`missing` instead.
9. **Flows must own state changes.** After `speak()` resolves, nothing resets
   `data-state`; after `addBubble()` on another tab, nothing switches tabs. Both are
   flows responsibilities by design.
10. **`ctx.pending` safety net.** Forcing `add_medicine` on unrecognised follow-up text
    means "kya bola?" style input becomes a medicine with no name instead of an error.
    `undo`/`stop` still escape, but a genuinely unknown answer will loop as
    `missing:["name"]`.
11. **Demo data has no appointment.** Clinic tab is empty right after `loadDemo()`;
    judges booking a slot themselves is the only way to see a card there.
12. **Undo after demo.** `loadDemo()` clears the undo stack, so "undo" directly after
    loading demo says there is nothing to undo — intended, worth confirming.
13. **Language detection happens on the transcript, not the audio.** Chrome's hi-IN
    model transcribes English words reasonably, so the first English sentence still
    arrives; from then on the recogniser listens in `en-IN`. A very first utterance that
    is pure English may be partly garbled before the switch.
14. **The mock clinic reply uses the language at fire time.** If the user switches
    language during the 5 s wait, the clinic "speaks" the new language. Harmless, but
    not a stable story.
15. **Stored names are language-agnostic.** Switching to English does not translate
    "BP ki goli"; the English readback says "BP ki goli. One in the morning..." That is
    faithful to what was saved, and slightly mixed. Worth a demo-script note.
16. **TTS language follows the reply, not the stored data.** If the browser has no
    `hi-IN` voice but has `en-IN`, a Hindi reply is spoken with an Indian-English voice
    reading Hindi text. Understandable, but accented; `pickVoice` prefers a real Hindi
    voice when one exists.

---

## 7. Decisions to confirm

- Keep `"stock"` in `missing` (currently mandatory), or make it optional?
- Is silent data loss acceptable when `localStorage` is blocked, or should flows show a
  one-line warning like "Storage band hai, data save nahi hoga"?
- Should the demo seed one upcoming appointment so the Clinic tab is never empty?
- Should flows title-case names (`bp ki goli` → `Bp Ki Goli` / `BP ki goli`)?
- Should `ui.js` keep auto-creating missing markup, or fail loudly in dev so ID drift is
  caught immediately?
- Should "network" be its own voice error instead of folding into `"silence"`?
- Are the caps fine for the demo: 50 bubbles, 10 undo steps, 1.4 s silence window,
  10 s first-word wait, 30 s max turn, ~1.5 s + 120 ms per character for speech?
- Should the tab labels ("Baat / Dawai / Clinic") and the card labels switch to English
  too, or stay Hinglish while only the conversation is bilingual?

---

## 8. What is actually tested

| Area | Coverage |
|---|---|
| Parser | `node tests/parser-corpus.js` — 17 checks over 6 phrases (committed) |
| Store | `Store._selfTest()` — 10 checks, console only, restores your data |
| Flows | Temporary Node harness (real parser + real store, fake UI/Voice): 13 checks, both languages |
| Voice | Temporary fake-recognition harness: 12 checks (long speech, pauses, restarts, errors, TTS language) |
| UI | No committed tests; a temporary fake-DOM harness passed 7 checks and was deleted |
| Docker | `docker compose up` not automated; no smoke script |

If you want these to survive the night, the cheapest option is to promote the flows and
voice harnesses into `tests/flows-check.js` and `tests/voice-check.js` (both are plain
Node, no dependencies, no browser needed).

---

## 9. Flows (`app/js/flows.js`)

The state machine is `session = {mode, pending, lastReply, unknownCount, silenceCount, echo, askedSlot, lang}`.
`pending` is `{kind: "medicine"|"book"|"clinic", slots, context}`. `lang` is `"hi"` or `"en"`.

| Trigger | Behaviour | Risk / note |
|---|---|---|
| `UI`, `Store` or `Parser` missing at load | `init()` returns silently | Nothing runs; page stays static |
| `init()` called twice | Second call is a no-op | `UI.bind` must never double-bind |
| Empty/whitespace text | No bubble, no parse, no speech | | 
| Typing or speaking again | `Voice.cancel()` first | A stale listen prompt cannot swallow input |
| Hindi spoken or typed | Reply, readback, speech and voice all Hindi (`session.lang:"hi"`) | Default language on load |
| English spoken or typed | Reply, readback, speech and voice all English | `Parser.detectLanguage` decides |
| Ambiguous input (`haan`, `tees`, `undo`, `yes`, numbers) | Keeps the current language | No accidental flip mid-question |
| Language changes mid-draft | Next question/readback uses the new language; stored values are unchanged | A Hindi draft can be confirmed in English |
| Clinic reply fires after a language switch | Mock clinic sentence uses the language at that moment | `parseClinicReply` accepts both |
| `haan`/`nahi` with nothing pending | "Abhi koi kaam baaki nahi hai" / English equivalent | |
| Different action mid-draft | New medicine/booking replaces the old draft | "Dr. Sharma ki appointment" is not a correction |
| `nahi, stock chalis` | Negation words stripped, the rest re-parsed, merged | Otherwise "nahi" becomes the medicine name |
| Correction that parses to nothing | Draft unchanged, read back again | |
| Correction changes the doctor | `lastVisit` line recomputed | |
| Clinic confirmation correction | `parseClinicReply` merges day/time/token | |
| `haan` while filling | Repeats the open question | |
| `nahi` while filling | Drops the draft | |
| Answer to "Kitni goli hain?" is a bare number | `bareNumber` accepts it | The parser cannot see "tees"/"thirty" without a unit |
| Answer to "Kitni baar?" is "dono"/"both" | Morning + night, one each | `BOTH_RE` covers both spellings |
| Low confidence (< 0.70) with at least one slot | Readback prefixed "Maine suna: …" / "I heard: …" | Echo dropped when nothing was understood |
| Low confidence with no slots | Normal question, no echo | "goli" alone is not worth echoing |
| Numbers in Hindi readbacks | Words, and 100+ also echo digits ("ek sau bees, yaani 120") | Counts and tokens go through the same path |
| Numbers in English readbacks | Digits ("30 tablets left", "token 12") | TTS reads them naturally |
| Names | `bp ki goli` → `BP ki goli`, `sharma` → `Dr. Sharma` | Acronym casing + title added once |
| `undo` with empty stack | "Undo karne ke liye kuch nahi hai" / "There is nothing to undo." | |
| `undo` description | `Store.undo(lang)` returns the line in the current language | Demo rows are not undoable |
| `stop` while waiting for the clinic | Cancels the timer by clearing `mode` | Mock reply checks `mode` before firing |
| `wa.me` popup blocked | `try/catch`, flow continues to `waitingClinic` | The mock reply still arrives |
| Mock clinic reply | 5 s later: bubble with the message, parsed, read back, calendar question | Timer only fires in `waitingClinic` |
| Any text while `waitingClinic` | "Clinic ka jawab aa raha hai" / "The clinic is replying." | Other input is ignored for 5 s |
| Unknown twice in a row | Slow-down line, then a guided medicine draft | Escape is `stop`/`undo` |
| Mic unsupported or denied | Bubble + focus moved to `#textInput` | |
| Silence | Counted across attempts, reset on success; second miss says earphones | |
| Storage blocked | Saves are announced anyway (`store.js` swallows the error) | Confirm this is acceptable |
| Reload | `session` is memory-only, back to idle with store data intact, language back to Hindi | |
| Appointment order | `sortedAppointments()` puts booked first, oldest booking first | UI labels index 0 "Agli appointment" |

---

## 10. Parser changes that flows forced

These were bugs, not preferences — each one blocked a flow in the spec.

| Change | Why |
|---|---|
| `mergeContext` guards `slots.doses` | `haan` while a draft existed crashed with `Cannot read properties of undefined` |
| `keep` set in `parse()` | With a doctor follow-up pending, `haan`/`nahi`/`undo`/`stop`/`dohrao` were rewritten into `book_appointment`, so booking could never be confirmed |
| `NUMBER_WORDS`: `chalis`, `pachas`, `sattar`, `assi`, `nabbe` | The spec example "nahi, stock chalis" only worked up to 30 |
| `REPEAT_WORDS`: `dohrao`, `dohraye`, `dohrana` | The spec names `dohrao` as the repeat command |
| `DAY_WORDS`: `somvaar`, `mangalvaar`, … | The mock clinic reply says "Mangalvaar", which did not parse before |
| Punctuation now blocks slot matching backwards | "BP tablet, one in the morning" produced `stock:1` because the count was read past the comma |
| English filler words | "I took my medicine in the night" made a medicine called `i took my medicine in` |
| `DOCTOR_STOPWORDS` gains `next/week/days` | "appointment next week" booked a doctor called "next" |
| `detectLanguage` + marker sets | Needed to answer in the language the user actually spoke |
| `TODAY_DOSES_RE` accepts English word order | "what medicines should I take today" said "Samajh nahi aaya" |

---

## 11. Language handling

- `Parser.detectLanguage(text)` returns `"hi"`, `"en"` or `null`:
  - any Devanagari character → `"hi"`;
  - otherwise marker words are counted (`ki`, `goli`, `subah`, `hai` … vs `the`, `tablet`,
    `morning`, `want` …);
  - a tie, a bare number, or a command that is identical in both languages
    (`undo`, `stop`, `help`) returns `null`, and flows keeps the current language.
- Flows stores the choice in `session.lang` and uses it for:
  - the reply bubble text (`STRINGS.hi` / `STRINGS.en`);
  - the TTS voice and rate (`Voice.speak(text, lang)`);
  - the recogniser locale (`Voice.listenOnce({lang})`), so the next turn listens in
    the same language;
  - undo descriptions (`Store.undo(lang)`).
- Number words stay language-specific: Hindi readbacks spell numbers ("tees goli"),
  English readbacks use digits ("30 tablets left").
- Stored data is not translated. A medicine saved as "BP ki goli" stays that string
  when the conversation switches to English.

---

## 12. Open decisions after the language and listening work

- Should the mock clinic reply be cancellable with "ruko" instead of silently ignored input?
- Should "nahi" while filling drop the draft, or re-ask the same question?
- Should `demo()` switch to the Dawai tab so the seeded medicines are visible immediately?
- Should a booking confirmation also write a `visit` row (`Store.addVisit`) for future context?
- Should the user be able to pin a language (a small EN / हिं toggle) instead of relying
  on detection, for a noisy room where detection may misread a Hindi sentence as English?
- Should the mock clinic reply be bilingual in one line ("Mangalvaar/Tuesday 5 baje/5 pm"),
  so it reads correctly whichever language the confirmation is in?
- Is a 1.4 s silence window the right trade-off? Longer feels patient but adds dead air;
  shorter feels snappy but can cut a thinking user off.
- Promote the flows and voice harnesses into `tests/`?

