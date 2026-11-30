# Bolo, Ho Gaya

**Say it. Hear it confirmed. Ho gaya.**

A voice-first health organizer for blind, low-vision and motor-impaired adults.
Book a clinic visit, record a medicine schedule, hear it read back -- all in
Hinglish, with no account, no app store, no typing.

Repo: `github.com/chromerai/Bolo-HoGaya` -- `docker compose up`, port 3000, no keys.

---

## One paragraph, if they only read one

India has roughly **50 million people with significant vision loss** and **5 million
with locomotor disability**, and most of them manage two or more daily medicines
inside a household smartphone they cannot comfortably read. The apps that exist
are menus of text with small buttons. They were not built for someone who cannot
see the screen, cannot hold the phone steadily, or reads Hindi but not English.
We built the opposite: one large **Bolo** button, a spoken question, a spoken
readback, and a spoken "Sahi hai?" before anything is saved. Everything the voice
does, a text box does too, so the app never dies with the microphone. In the
prototype this runs as **2,674 lines of our own plain HTML, CSS and JavaScript
served by nginx** -- no build step, no API key, no cloud parser. The hard part is
not the model. The hard part is earning the trust of a 68-year-old who has been
told "beta, phone mein daal do" and got it wrong before.

---

## 1. Problem and solution

### 1.1 Who has the problem

Three people, all of whom we have watched struggle with the same three tasks.

**a) The blind or low-vision adult who manages their own health.**
They can use a phone -- screen readers exist -- but a health app is a maze of
unlabelled buttons, date pickers and cards. A date picker is unusable without
sight. So they do what everyone does: they ask a family member. That means their
medicine schedule and their appointment are **not theirs** -- they are borrowed
from whoever is free that day.

**b) The adult with a motor impairment.**
Cerebral palsy, Parkinson's, a stroke, arthritis, one hand. Typing is slow;
small targets are a lottery; swipe gestures fail. Voice is the only input channel
that costs them nothing. But every assistant they have tried asks them to
*confirm by tapping* -- and the tap is the part they cannot do.

**c) The older adult with no vision or motor diagnosis at all.**
This is the biggest group, and the most overlooked. Presbyopia, cataract,
unsteady hands, and a phone set to the smallest font because nobody changed it.
They read Hindi comfortably and English badly. They forget whether the BP tablet
was taken. They miss the clinic because the appointment was written on a slip of
paper that went through the wash.

The common thread is **not** "needs accessibility features". It is: *the last
step of every health task is a small, precise, visual action, and that is exactly
the step they cannot do*.

### 1.2 What they do today

| Today | What breaks |
|---|---|
| Family member keeps the medicine list | Not available at 7 am; the list is in someone else's memory |
| Paper slip for the clinic appointment | Lost, unreadable, no reminder |
| WhatsApp text to the clinic | Requires typing a full sentence; no confirmation it was understood |
| Google Assistant / Siri | One-shot: no state, no undo, no "what did I save?" |
| Medicine reminder apps | Need a full schedule typed in first; English-first UI |
| Asking the chemist | Works, but the chemist is not there at 9 pm |

Note the pattern: the existing tools each solve *one* step and require the user
to own the rest. Our users fall out at the handoff between steps.

### 1.3 What we built

One screen. One big button. One conversation.

```
Namaste! Boliye kya karna hai.

  [        Bolo        ]      <- 176-272px target, keyboard + screen-reader friendly
  Sun raha hoon...            <- live status, aria-live, also spoken

  [ type here ................ ] [ Send ]   <- always visible, never hidden
  Use this if the microphone is blocked or unsupported.
```

That last line is a design rule, not a fallback message. Every voice action has a
typed equivalent and a button equivalent, because on the judges' laptop, and on a
real user's phone, the microphone is the least reliable component in the system.

**The four flows that are real today:**

| Say this | What happens |
|---|---|
| "BP ki goli, subah ek, raat ko ek, tees goli" | Parses name, two doses, stock 
ightarrow reads the whole thing back 
ightarrow "Sahi hai?" 
ightarrow saves on "haan" |
| "Dr. Sharma ko dikhaye kaafi time ho gaya, appointment book karo" | Drafts a WhatsApp message, asks before sending, "clinic" replies 5 s later with day/time/token, asks before saving to the calendar |
| "Agla appointment kab hai?" | Speaks the next appointment from the list, including the token number |
| "Aaj ki dawai" | Speaks today's doses for every medicine, and warns when stock is under 10 |

Plus: `undo` (reverses the last 10 actions, with a spoken description),
`dohrao` (repeat), `ruko` (stop), `madad` (help), and yes/no.

**What is real and what is mocked.**

| Part | Status |
|---|---|
| Speech input (hi-IN / en-IN), speech output, earcons | **Real**, browser Web Speech API |
| Hinglish + English + Devanagari phrase parsing, 6 intents | **Real**, our rule engine, no network |
| Slot filling, readback, confirmation, correction, undo | **Real** |
| Number words 
ightarrow speech (`tees goli`, `ek sau bees`), language switching | **Real** |
| Clinic reply | **Mock** -- a 5 s timer returns "Mangalvaar shaam 5 baje, token 12" |
| WhatsApp | **Semi-real** -- opens a pre-filled `wa.me` link, the human presses send |
| Storage | **Real but local** -- `localStorage`, no sync, no account |
| LLM fallback | **Not built** -- the parser returns `ai: "key not set"` by design |
| Recording / visit summaries / Awadhi-Bhojpuri | **Not built** -- roadmap |

### 1.4 Why a conversation and not a better menu

Five decisions, each one taken because the obvious alternative fails our users.

1. **Nothing saves without a spoken readback.** "BP ki goli. Subah ek, raat ko ek.
   Tees goli. Sahi hai?" A wrong stock number is harmless; a wrong *medicine*
   number is not. Confirmation is a hard gate, not a toast.
2. **Every action is undoable, in words.** "BP ki goli hata di." Blind users cannot
   see that a card disappeared; they need to hear what changed. Ten actions deep.
3. **Numbers are spoken, not shown.** `stock: 30` is read as "tees goli", with the
   digits appended above 100 ("ek sau bees, yaani 120"). A digit string read by a
   TTS engine is noise.
4. **Low confidence is admitted out loud.** Under 0.7 confidence the reply starts
   with "Maine suna: ..." and asks again. Two unknowns in a row switches from free
   speech to guided one-question-at-a-time. The app never pretends to understand.
5. **The reply language follows the user, not the app.** Say it in Hindi, it
   answers in Hindi; say the next one in English, it switches and *stays* switched.
   Stored values are never translated -- a medicine saved as "BP ki goli" stays
   that, because that is what the user said.

**What this costs us, stated plainly.** A rule parser covers the phrases we have
seen and nothing else; a general assistant covers everything and can invent an
appointment. For health data with a blind user who cannot verify the screen, we
choose the narrower, auditable system, and put the wide one behind a
confirmation step.

---

## 2. Who it is for

### 2.1 The user we are building for

**Primary: Ramesh, 64, Tier-2 town, low vision, two chronic conditions.**
He takes a BP tablet morning and night, and a diabetes tablet in the morning. He
lives with his son's family; the phone is his, a Rs9,000 Android. He reads Hindi
fluently and English at about the level of "Settings". He has missed a clinic
visit because the slip was lost. He does not want a health app. He wants to stop
forgetting. This is the demo persona seeded by the "Demo data bharo" button:
Dr. Sharma 35 days ago, 30 BP tablets, 20 diabetes tablets.

**Secondary: the caregiver who is currently doing this job.** A son, a daughter,
a daughter-in-law, a neighbour. They are not the user, but they are the
**installer** -- and in the pilot they are the single most important person,
because they are the one who will set up the phone.

**Tertiary: the clinic front desk.** One person, a register, a phone that rings
all morning. They are not our customer, but they are our distribution channel
(4) and they benefit directly: fewer repeat calls asking "doctor kab baithe
hain".

### 2.2 How many of them there could be

All figures are India, adults, and deliberately overlapping -- a person can be in
more than one row.

| Segment | Estimate | Source / basis |
|---|---|---|
| India population | ~1.45 billion | UN World Population Prospects, 2024 revision |
| Adults 45 and over | ~500 million | ~35% of population, UN age structure |
| Adults 60 and over | ~149 million (2022) 
ightarrow ~190 million by 2030 | UNFPA *India Ageing Report*, 2023 |
| Blind + low vision (registered) | ~5.0 million | Census of India 2011, disability tables |
| Any significant vision loss (incl. uncorrected refractive error, cataract) | ~50 million+ | Vision-loss prevalence studies; treat as an upper bound |
| Locomotor disability | ~5.4 million | Census of India 2011 (20% of 26.8 M with disability) |
| Adults who cannot read English | ~90% | Census 2011: ~10.6% report English |
| Smartphone users | ~750 million | 2024-25 industry estimates |
| Adults 45+ with a vision or mobility limitation **and** a smartphone in the household | **~40-60 million** | Stack-up of Census + industry estimates |

Serviceable market for the next two years -- not "everyone in India", but the
people a clinic-embedded product can actually reach:

| Layer | Who | Size |
|---|---|---|
| TAM | Adults 45+ in India with a vision/mobility limitation and a smartphone nearby | 40-60 M |
| SAM | Same, in the 12 states where we can run a clinic partnership with Hindi/Hinglish support | 8-12 M |
| SOM (24 months) | One district, 3-5 clinics, 5,000 activated users | 5,000 |

Why the SOM is small on purpose. Our user does not find software. Our user is
found -- in a waiting room, by a person they already trust. Growth is bounded by
clinic partnerships, not by downloads, and 5,000 activated users in one district
is a far better proof than 50,000 installs nobody opens twice.

### 2.3 What "activated" means

Not a download. A user is activated when, in their first week, they have
saved one medicine by voice, heard the readback, and confirmed it -- because
that is the moment the app has replaced a paper slip. Everything in 4 is
measured against that one event.

---

## 3. What it depends on

The current build has **zero API keys, zero paid services, and no backend**. That
is a deliberate constraint, and it is also the reason the app survives a bad
conference Wi-Fi. Here is every dependency, what it costs, and what happens when
it fails.

### 3.1 Today's dependency list

| Dependency | What it does | Controlled by | Cost today | If it gets costly or stops working | What we do instead |
|---|---|---|---|---|---|
| **Web Speech API -- `SpeechRecognition`** (hi-IN / en-IN) | Turns speech into text | The browser vendor. Chrome and Edge have it; Android Chrome is the main target; Firefox does not; Safari support is partial and inconsistent | Free to us | Chrome **streams audio to Google's servers**, so it needs internet and can change without notice. If Google restricts it, or a vendor drops it, voice input disappears overnight -- and we cannot self-host it | The text box and Send button are always on screen, never behind a toggle. `Voice.supported.recognition === false` 
ightarrow the app says "Mic nahi chal raha. Neeche likh kar bataiye" and puts the cursor in the text box. Everything downstream is identical |
| **Web Speech API -- `speechSynthesis`** (TTS) | Speaks replies at rate 0.9 | The OS / browser voice list | Free, on-device | Hindi voice may be missing on a given device; we fall back to an Indian-English voice reading Hindi text (accented but intelligible). A few devices have no voices at all | Every spoken line is *also* a text bubble with `aria-live`, so a screen reader can read it. Earcons (rising tone = listening, double chime = saved, low buzz = error) carry the state non-verbally. A watchdog timer resolves the speech promise even if `onend` never fires, so a hung synthesiser cannot freeze the app |
| **Our rule parser** (`app/js/parser.js`, ~870 lines) | Intent + slots, 6 intents, number words, day/time, language detection | Us, in the repo | Free, no network, no per-call cost | Nothing external can break it. The risk is **coverage**: a phrase we have not seen returns `unknown` | Readback ("Maine suna: ...") at confidence < 0.7; ask only the missing slot; after two unknowns, guided questions; `madad` lists what works. A committed 17-check corpus in `tests/parser-corpus.js` catches regressions |
| **Optional LLM** (designed, **not built**) | Would handle only `unknown` / low-confidence input | The provider | Rs0 today -- the parser literally returns `ai: "key not set"` | Per-token billing, latency spikes, outages, region blocks, and a key that must never ship in the browser | Rules stay the default and the app is fully functional without it. If enabled: behind a small server proxy, strict JSON schema, a hard timeout, and the same readback + confirmation gate as the rules path. Anything the model returns is *shown as a draft*, never saved directly |
| **WhatsApp** (currently a `wa.me` deep link) | Opens a pre-filled clinic message; the **user** presses send | Meta | Free -- no Business API, no verification, no template approval | Real sending needs the WhatsApp Business API: business verification, per-conversation fees, template approval, and a clinic willing to be onboarded. That is the most expensive dependency in the roadmap | Today: mock clinic reply after 5 s, parsed with `parseClinicReply` and read back ("Mangalvaar shaam 5 baje, token 12. Calendar mein daal doon?"). If the popup is blocked, the flow continues anyway. The user can also just correct the reply by voice |
| **`localStorage`** | Medicines, appointments, visits, dose log, undo stack | The browser | Free | Private mode or a full quota makes writes silently fail; clearing site data wipes the schedule | In-memory fallback keeps the session alive; a corrupt or partial object degrades to empty lists instead of throwing; "Demo data bharo" re-seeds a usable state in one tap |
| **nginx:alpine serving `./app`** | Hosting | Us | A few hundred rupees a month for a VPS; free on a static host | Nothing in the logic depends on it beyond the first page load. No database, no session store, no server-side parser | Any static host, or `docker compose up` on a laptop. This is why the demo cannot fail on stage |
| **The clinic's front desk** | The other half of the booking loop | A human | Their time | If nobody answers, "Agla appointment kab hai?" correctly says there is no appointment. We do not invent one | Escalation is a phone call, which is what happens today anyway |

### 3.2 What we deliberately do not depend on

No accounts. No keys in the browser. No build step, no bundler, no npm install.
No CDN, no web fonts, no analytics, no tracking pixels. No service worker, no
PWA install prompt. No real WhatsApp API. No cloud database.

A judge can clone the repo and have a working app in under a minute, offline,
with no signup. More importantly, so can a clinic technician in a district town.

### 3.3 What it costs to run at scale -- and why speech recognition is the whole bill

Our rule parser costs nothing per turn. The LLM, if we ever enable it, is
rounding error. **Cloud ASR is the only line item that can kill this product**,
which is exactly why the pilot runs on the browser's built-in recogniser.

| Model | Per-user cost, 3 min of speech/day (assumption) | 10,000 users / month | Note |
|---|---|---|---|
| Browser Web Speech API (today) | Rs0 | **Rs0** | Free, but vendor-controlled and needs internet on Chrome |
| Sarvam / Bhashini / IndicWhisper (self-hosted or API) | Rs0.30-Rs2 per audio minute 
ightarrow **Rs27-Rs180** | **Rs2.7-18 lakh** | Must be verified with real quotes; Bhashini's public-good terms could change this |
| Optional LLM on 4% of turns (~260 tokens per call) | Rs0.05-Rs0.60 | **Rs500-Rs6,000** | Cheap. Latency and privacy matter more than price |

**Verdict, and it is the important line in this section:** do not pay for ASR
until a clinic is paying for something. Ship on the free browser recogniser,
measure how often it fails on our users' actual audio, and only then decide
whether Rs27 or Rs180 per user per month buys enough accuracy to justify a paid
provider. If it never does, the text box is not a failure mode -- it is the product.

### 3.4 The degradation ladder

What actually happens, in order, as things break. Each rung was tested or is
enforced in code, not wished for.

1. **Everything works.** Voice in, voice out, readback, confirmation, undo.
2. **Microphone blocked or missing.** `{error: "denied" | "unsupported"}` 
ightarrow
   spoken and written explanation, cursor moved into the text box. Full feature
   parity, no loss.
3. **No Hindi TTS voice.** Reply is spoken with an Indian-English voice, and is
   also a text bubble; earcons still mark listening and saved.
4. **Internet drops.** On Chrome the recogniser fails, which the app can only
   report as *silence* -- it cannot honestly say "no internet", and we do not
   pretend otherwise. Typing still parses, saves and reads back, because all of
   that is local.
5. **Storage blocked.** The session continues in memory; saves are announced.
   This is a known honesty gap -- "Ho gaya" when the write was swallowed. **Fix
   before scale:** one line, "Storage band hai, data save nahi hoga."
6. **The LLM is down or has no key.** Nothing user-visible. Rules are the default
   path, and `ai: "key not set"` is a valid state, not an error.
7. **The clinic never replies.** "Abhi koi appointment nahi hai." No invented
   slot, no guessed token.
8. **The whole thing is offline and unhosted.** `docker compose up` still works,
   because there is no backend to be down.

### 3.5 Health data, consent and the law

- Data stays on the device. There is no upload, so there is no breach surface and
  no third-party processor to sign a DPA with -- today.
- The moment we add a server-side LLM, cloud ASR, or caregiver sync, health data
  leaves the device. That requires explicit consent in the user's language, a
  named retention period, encryption at rest, and a review against India's
  **DPDP Act, 2023** -- including children's-data and consent-manager provisions,
  plus whatever the partner clinic's own obligations are.
- The app **never generates medical advice**. It records, reads back, and
  confirms. A wrong dose is caught by the user, not by a model guessing.
- Roadmap items that are *not* built and must not be implied in a demo: real
  WhatsApp sending, call recording, visit summaries, accounts, caregiver access.

---

## 4. Launch plan

### 4.1 The one-sentence strategy

We do not launch an app. We launch a habit inside a clinic waiting room, with a
person handing over the phone.

Our users do not browse app stores, do not read English release notes, and do not
install things a stranger recommends. But they do sit in a clinic for 40 minutes,
and they do trust the person at the front desk. That is the entire go-to-market.

### 4.2 Phase 0 -- this week (validation, 5 users)

No code. Five people, three tasks, one observer.

- Recruit: 2 blind/low-vision adults (via a local NAB chapter), 1 person with a
  motor impairment, 2 older adults with no diagnosis.
- Tasks: save a medicine by voice; book an appointment; ask what to take today.
- Measure: **first-attempt task success**, number of readback corrections, times
  the user reached for the text box, and whether they said "ho gaya" back.
- Kill/continue: if fewer than 3 of 5 complete the medicine task unaided, the
  conversation design changes before anything else is built.

### 4.3 Phase 1 -- weeks 1-6 (one clinic, 30 users)

The only goal is a repeatable onboarding script.

| Item | Plan |
|---|---|
| Site | One clinic in one district town. Private or trust-run; a single doctor who will give us 10 minutes of front-desk time |
| Who onboards | The front-desk person, not us. If they cannot do it in two minutes while a queue forms, the product is not ready |
| Script | "Dawai ka naam boliye" 
ightarrow save one medicine together 
ightarrow hand the phone back 
ightarrow the patient repeats it alone |
| Materials | A printed card with three phrases in Hindi and a QR code; the "Demo data bharo" button, so the first screen is never empty |
| Users | 30 patients, each with 1-2 daily medicines |
| Success | \ge80% save a medicine unaided on the first try; \ge70% return within 7 days and speak to it again; \le20% of readbacks need a correction |
| Cost | Rs0 media. Staff time is the cost |

What we are explicitly not doing in Phase 1: no paid ads, no app store
listing, no accounts, no backend, no LLM. One clinic, one script, one number.

### 4.4 Phase 2 -- weeks 7-14 (three clinics, 150 users)

- **Real WhatsApp Business API** for the clinic reply, plus a reminder that
  actually arrives: SMS or a voice call, because a notification a blind user
  cannot see is not a reminder. This is the first paid dependency we accept.
- **Caregiver handoff:** the son or daughter can see the schedule -- with the
  patient's consent, revocable by voice. This is also the first thing that
  requires a real privacy story, so it ships with 3.5, not before.
- **A paid ASR evaluation** on our own audio: Sarvam Saaras, Bhashini,
  AI4Bharat IndicWhisper. Measure word error rate for Hindi, Hinglish, Awadhi and
  Bhojpuri **separately** -- a blended number hides the failure that matters.
- **Retention target:** 40% of Phase 1 users still active at day 30.

### 4.5 Phase 3 -- months 4-9 (district, 5,000 users)

| Channel | Why it works for this audience | Cost |
|---|---|---|
| **Clinic waiting rooms** (primary) | Captive, trusting, and the doctor already has their attention | Staff time |
| **ASHA / ANM workers** | They already visit these homes monthly and carry a phone | Per-visit incentive |
| **Chemist counters** | The pharmacist is asked "yeh goli kaise leni hai" every day | A poster and a demo |
| **Blind associations** (NAB state chapters, local federations) | A trusted peer group, not a marketing channel | Free talks, demo days |
| **Old-age homes and senior-citizen associations** | Density: one visit, twenty users | Free |
| **Community radio + local newspapers** | Reaches the 45+ non-internet audience in their language | Rs5,000-Rs20,000 per spot |
| **The caregiver's WhatsApp family group** | The installer is already there; one forward installs for a parent | Rs0 |

The growth loop we are betting on -- four steps, no paid acquisition:

1. A patient uses it in the waiting room and hears "Ho gaya."
2. They tell the person who usually does this for them: "ab main khud kar leta hoon."
3. The clinic notices fewer repeat calls asking for timings and tokens.
4. The doctor mentions it to the next patient, and to the doctor next door.

Step 3 is the one that makes this a business rather than a charity: **the clinic
gains staff time**. That is what we charge for later -- a per-clinic subscription
for the appointment and reminder side, free forever for the patient's medicine
list. Never charge the person who cannot see the screen.

### 4.6 What we will measure, and what would make us stop

| Metric | Target at 6 months | Why this one |
|---|---|---|
| Tasks completed unaided on first attempt | \ge80% | The only honest definition of "works" |
| Users active at day 30 | \ge40% | Habit, not novelty |
| Readbacks requiring a correction | \le20% | Parser quality, measured on real users |
| Voice failures that end the session | \le10% | Whether the mic is a real channel or decoration |
| Clinics that renew after the free pilot | \ge2 of 3 | Whether anyone pays |

Kill criteria. If, after 150 users, fewer than half save a second medicine in
week two -- the conversation is wrong, and no amount of model quality fixes it. If
ASR failure ends more than a quarter of sessions even after a paid provider -- the
product is a text app for caregivers, and we should build that instead of
pretending otherwise. If clinics will not pay and patients will not return, there
is no business here, only a good demo.

### 4.7 Risks we are carrying into the pitch

| Risk | Mitigation |
|---|---|
| Browser ASR is bad on Awadhi/Bhojpuri-accented Hindi | Measure WER per dialect before spending; the text box is the bridge until it improves |
| Users are afraid of the microphone ("yeh sun raha hai") | Earcons and an explicit listening state; nothing records to disk; say this out loud in the demo |
| The phone belongs to the son, not the patient | Onboarding is designed for the caregiver as installer; no account needed to start |
| Clinic staff have no time | The two-minute script is the product requirement. If it does not fit the queue, it does not ship |
| Someone acts on a misheard dose | Readback + "Sahi hai?" + undo + no medical advice generated, ever |
| Health data leaves the device when we add a backend | Consent in the user's language, retention limits, DPDP review, and no third-party processor without a DPA |

---

## Appendix A -- What is in the repo

```
docker-compose.yml   nginx:alpine serving ./app on port 3000 -- no keys, no .env
app/index.html       one screen: Bolo button, status, text box, three tabs
app/style.css        teal and soft yellow, 176-272px button, reduced-motion safe
app/js/voice.js      speech in/out, earcons, silence + restart handling (248 lines)
app/js/parser.js     intents, slots, number words, clinic reply (868 lines)
app/js/flows.js      state machine, readbacks, undo, booking (681 lines)
app/js/store.js      localStorage + undo log + demo data (162 lines)
app/js/ui.js         DOM only, no business logic (148 lines)
tests/parser-corpus.js   17 checks, `node tests/parser-corpus.js`, no build
RESILIENCE.md        every fallback and failure path, module by module
```

2,674 lines of our own code. No framework, no build step, no dependencies.

## Appendix B -- The 90-second demo

1. Open http://localhost:3000. It greets you out loud, in Hindi.
2. Press **Bolo**, say *"BP ki goli, subah ek, raat ko ek, tees goli."*
   It reads the whole thing back and asks "Sahi hai?" -- **it has not saved yet.**
3. Say *"haan."* Double chime. "Ho gaya."
4. Say *"undo."* "BP ki goli hata di." Do it again and re-save, so the judges see
   that undo is real and not a toast.
5. **Cover the microphone / deny permission.** The app says "Mic nahi chal raha,
   neeche likh kar bataiye" and the same three steps work from the text box.
   This is the point of the whole design.
6. Type *"Dr. Sharma ki appointment."* It mentions the last visit, drafts the
   WhatsApp message, asks before sending, shows the clinic reply 5 s later, and
   asks before adding it to the calendar.

---

Pitch for a prototype. Every number marked "assumption" needs a source before
this goes to a real audience. Replace `<you>` with the repo owner and re-check
the market figures in 2.2 -- those are the ones a judge will question.
