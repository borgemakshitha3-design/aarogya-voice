# Aarogya Voice — YouTube Demo Recording Script & Checklist (<= 3 Minutes)

**Target Duration:** 2 minutes 35 seconds (max 3:00)  
**Visibility:** Public or Unlisted YouTube video  
**Recommended Browser:** Google Chrome or Microsoft Edge at `http://localhost:3000` with microphone permission enabled

---

## Pre-Recording Checklist

- [ ] Start the app cleanly (`docker compose up --build` or `npm start`) and verify `http://localhost:3000` loads.
- [ ] Allow microphone access in Chrome/Edge and confirm system speakers are unmuted (so screen recorder captures spoken TTS responses).
- [ ] Test one quick phrase in `en-IN` (and optionally `hi-IN` or `te-IN`) to confirm mic levels.
- [ ] Close unrelated tabs/notifications and set browser zoom to 100% (or show mobile-width preview briefly).

---

## Shot-by-Shot Script

### 1. Problem & Opening Welcome (0:00 – 0:25)
- **Visual:** Show the Aarogya Voice main screen (`http://localhost:3000`). Point cursor to the big Microphone button, language selector (`English / हिन्दी / తెలుగు`), and `DEMO PROTOTYPE` badge.
- **Narration:** *"In many Indian hospitals, elderly, rural, and first-time patients struggle with long queues, confusing forms, and language barriers. This is Aarogya Voice — a voice-first hospital assistance prototype for Telugu, Hindi, and English."*
- **Action:** Click **Repeat** so viewers hear: *"Welcome to Aarogya Voice. How can I help you today?"*

### 2. Live Voice Booking Walkthrough (0:25 – 1:25)
- **Action:** Tap the **Microphone** button and speak:  
  *"I want to book an appointment with a general physician."*
- **Verify on screen:** Live transcript appears; assistant replies *"Sure! I can help you book an appointment..."* and asks for patient's name.
- **Action:** Speak patient name (e.g., *"Lakshmi Devi"*), confirm department (*"Yes"*), say date (*"Tomorrow"*), and choose slot (*"11:30 AM"*).
- **Show correction flow (1:05 – 1:25):** At the review step (*"Would you like me to confirm this appointment?"*), say **"No"** -> say **"Time"** -> choose **"2:00 PM"**. Show the temporary summary updating cleanly without restarting the whole booking.

### 3. Confirmation, Demo Booking & Simulated Reminder (1:25 – 1:50)
- **Action:** At the updated review step, say **"Yes"**.
- **Verify on screen:** Assistant speaks *"Your appointment has been successfully booked."* Display the green confirmation card clearly labeled **`DEMO BOOKING`** with reference number `DEMO-AV-XXXX`, plus the **Simulated Reminder (Demo Only)** panel. Click **Play Spoken Reminder** briefly.
- **Narration:** *"Notice everything stays in temporary browser memory only — clearly labeled as a demo booking with a simulated reminder."*

### 4. Hospital Questions, Multilingual Switch & Error Handling (1:50 – 2:25)
- **Action:** Ask *"Where is the cardiology department?"* and *"What are the hospital timings?"* -> show the directions card and spoken response.
- **Action:** Switch header language to **हिन्दी** or **తెలుగు** and tap a sample utterance (or speak) to show localized UI, spoken reply, and live transcript.
- **Action:** Open **Quick Try & Difficult Scenario Tests** and click **Test Misheard Input** to show *"Did I understand correctly?"* and **Test Medical Advice Guardrail** to show the assistant refusing to give diagnosis/medicine advice.

### 5. Pilot Vision & Closing (2:25 – 2:45)
- **Narration:** *"Our proposed pilot targets 5,000 patients across 2–3 hospitals in India, tested with at least 100 patients to measure booking completion, speed, and ease of use — all running locally with zero paid API keys via Docker. Thank you!"*
