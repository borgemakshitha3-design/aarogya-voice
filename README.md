# Aarogya Voice — Voice-First Hospital Assistance System

**Build for Bharat — Round 2 | Theme: Healthcare Access**

Aarogya Voice is a working **voice-first hospital assistance prototype** designed to help patients — especially elderly visitors, rural patients, first-time hospital visitors, and people with limited digital literacy or reading/typing difficulty — access routine hospital services through natural conversation in **Telugu, Hindi, or English**.

> **Prototype & Safety Notice:** This is a **demonstration prototype only** using **fictional sample hospital data**. It does **not** connect to a real hospital booking system, does **not** send real SMS/WhatsApp reminders, does **not** store or transmit real patient data (details remain in temporary browser memory only), and does **not** provide medical diagnosis, triage, or advice.

---

## Core Capabilities Implemented

1. **Multilingual Voice-First Conversation (`en-IN`, `hi-IN`, `te-IN`)**
   - Supports English, Hindi, and Telugu, plus best-effort matching for mixed-language inputs (Hinglish and Tenglish, e.g., *"repu"*, *"kal"*, *"avunu"*, *"haan"*, *"book cheyali"*).
   - Uses browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) and `speechSynthesis`, paired with a stateless local Node.js intent-and-detail parser (`src/assistantEngine.js`).
2. **Complete 8-Step Guided Appointment Flow**
   - **Welcome:** Prominent microphone button + spoken greeting: *"Welcome to Aarogya Voice. How can I help you today?"*
   - **Understand Request:** Recognizes requests like *"I want to book an appointment with a general physician."* and responds *"Sure! I can help you book an appointment."*
   - **Collect Details One at a Time:** Patient's name, preferred hospital department, and preferred date — one detail per turn, with repeat and correction support.
   - **Offer Sample Slots:** Presents and reads **10:00 AM, 11:30 AM, and 2:00 PM**.
   - **Review Before Confirmation:** Reads back name, department, date, and time and asks *"Would you like me to confirm this appointment?"* Confirms only after clear *"Yes"*; if *"No"*, lets the user pick which detail to change.
   - **Demo Booking Card:** Displays confirmation card and `DEMO-AV-XXXX` reference number clearly labeled as **DEMO BOOKING** and speaks *"Your appointment has been successfully booked."*
   - **Hospital Q&A:** Answers questions like *"Where is the cardiology department?"*, *"What are the hospital timings?"*, and *"What time does the doctor arrive?"* both standalone and mid-flow.
   - **Simulated Reminder:** Displays a clearly labeled **Simulated Reminder (Demo Only)** preview with a spoken playback button.
3. **Accessible Interface & Difficult-Situation Handling**
   - Large touch targets, high-contrast layout, live transcript, language switcher, **Repeat**, **Speak Again**, **Cancel**, field **Change** buttons, and typed input fallback.
   - Explicit handling for **background noise**, **misheard low-confidence input** (*"Did I understand correctly?"*), **no response**, **detail correction**, **speech/network/permission issues**, and a **medical-advice refusal guardrail**.

---

## Prerequisites

- **Option A (Recommended):** Docker & Docker Compose (`docker compose` v2+)
- **Option B (Local Runtime):** Node.js `>= 20.0.0` (verified on Node `v24.18.0`; zero external npm packages required)

**No API keys and no `.env` file are required.**

---

## Startup Steps

### Option A: Run with Docker Compose (One Command)

```bash
docker compose up --build
```

Then open **http://localhost:3000** in Google Chrome or Microsoft Edge (recommended for full Web Speech API voice recognition).

### Option B: Run Locally with Node.js

```bash
npm start
```

Open **http://localhost:3000** in your browser.

Optional environment configuration (see [`.env.example`](.env.example)):
- `PORT` (defaults to `3000`)
- `HOST` (defaults to `0.0.0.0`)

### Run Automated Tests

```bash
npm test
```

---

## How to Try the Demo

1. **Allow microphone access** when prompted by Chrome/Edge, or use the **typed input fallback** and **Quick Try** panel at the bottom of the main stage.
2. **Walk through a full booking:**
   - Tap the **Microphone** button and say: *"I want to book an appointment with a general physician."*
   - Provide a sample name (e.g., *"Lakshmi Devi"*).
   - Confirm the department or name another (*General Physician, Cardiology, Pediatrics, Orthopedics, Gynecology*).
   - Say a date (e.g., *"Tomorrow"*, *"Today"*, or *"2 December"*).
   - Choose a slot (**10:00 AM**, **11:30 AM**, or **2:00 PM**).
   - Review the read-back summary; try saying **"No"** to test changing a detail, then say **"Yes"** to view the **DEMO BOOKING** card and **Simulated Reminder**.
3. **Try hospital questions:**
   - *"Where is the cardiology department?"*
   - *"What are the hospital timings?"*
   - *"What time does the doctor arrive?"*
4. **Switch languages:** Tap **हिन्दी** or **తెలుగు** in the header and repeat or start a new request.
5. **Test difficult scenarios:** Expand **Quick Try & Difficult Scenario Tests** to simulate low-confidence misheard speech, background noise, no response, and the medical advice guardrail.

---

## Project Structure

```text
├── server.js                    # Stateless Node.js HTTP server & API endpoints
├── src/
│   ├── hospitalData.js          # Fictional sample hospital, departments, slots & timings
│   └── assistantEngine.js       # Multilingual intent/entity parser & 8-step state machine
├── public/
│   ├── index.html               # Accessible voice-first single-page interface
│   ├── styles.css               # High-contrast mobile-friendly healthcare styling
│   ├── i18n.js                  # English, Hindi, and Telugu UI translations
│   ├── speech.js                # Web Speech API (STT + TTS) wrapper with error recovery
│   └── app.js                   # Frontend controller & temporary in-memory state
├── tests/
│   ├── assistantEngine.test.js  # Unit tests for booking, correction, QA, & edge cases
│   └── server.test.js           # End-to-end HTTP server & flow verification tests
├── docs/
│   ├── DEMO_SCRIPT.md           # <= 3-minute YouTube recording script & checklist
│   └── pitch_deck.html          # Source HTML for the pitch deck
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── package.json
```

---

## Known Browser & Voice Limitations

- **Browser Support:** `SpeechRecognition` (`webkitSpeechRecognition`) is supported primarily in desktop/Android **Google Chrome** and **Microsoft Edge**. Firefox and some iOS browsers may not expose speech recognition; in those browsers, Aarogya Voice automatically displays a notice and keeps **typed input** and **quick-tap choices** active.
- **Voice / Accent & Mixed-Language Accuracy:** Recognition of Telugu (`te-IN`), Hindi (`hi-IN`), Indian English (`en-IN`), regional accents, and code-mixed speech depends on the browser's speech engine, microphone quality, and network connection. It is **best-effort** and not guaranteed to be 100% accurate.
- **Text-to-Speech Voices:** Spoken Telugu and Hindi replies depend on the operating system/browser having `te-IN` or `hi-IN` TTS voices installed. If missing, the browser falls back to the default voice while still displaying the full text in the target language.
- **Autoplay Restrictions:** Modern browsers often block audio playback before the user's first click/tap; tapping **Repeat** or the **Microphone** button enables spoken audio immediately.

---

## Proposed Pilot & Evaluation Targets (Not Achieved Outcomes)

- **Proposed Pilot Reach:** **5,000 patients across 2–3 hospitals in India** (proposed target, not an existing user count).
- **Proposed Testing Cohort:** At least **100 test patients** evaluating:
  - **>= 85%** successful completion of appointment-booking tasks (proposed target)
  - **>= 30%** reduction in average booking time (proposed target)
  - **>= 80%** of test users reporting the app is easy to use (proposed target)

---

## Challenge Submission Materials

- **YouTube Demo Script & Checklist:** [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md)
- **Pitch Deck Source HTML:** [`docs/pitch_deck.html`](docs/pitch_deck.html) (PDF export pending)
