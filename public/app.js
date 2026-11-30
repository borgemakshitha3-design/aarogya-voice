/**
 * Main frontend controller for Aarogya Voice.
 * Maintains temporary in-memory session state only (no database or localStorage persistence).
 */
(function () {
  const i18n = window.AAROGYA_I18N;
  const VoiceController = window.AarogyaVoiceController;

  let currentLang = 'en';
  let assistantState = null;
  let hospitalData = null;
  let lastInfoCard = null;
  let currentQuickChoices = null;
  let initPromise = null;
  let turnQueue = Promise.resolve();

  // DOM references
  const els = {
    appTitle: document.getElementById('app-title'),
    appSubtitle: document.getElementById('app-subtitle'),
    demoBadge: document.getElementById('demo-badge'),
    voiceToggleBtn: document.getElementById('voice-toggle-btn'),
    alertBanner: document.getElementById('alert-banner'),
    alertText: document.getElementById('alert-text'),
    alertRetryBtn: document.getElementById('alert-retry-btn'),
    stepList: document.getElementById('step-list'),
    assistantLabel: document.getElementById('assistant-label'),
    speechStatePill: document.getElementById('speech-state-pill'),
    assistantReply: document.getElementById('assistant-reply'),
    micBtn: document.getElementById('mic-btn'),
    micStatusLabel: document.getElementById('mic-status-label'),
    repeatBtn: document.getElementById('repeat-btn'),
    speakAgainBtn: document.getElementById('speak-again-btn'),
    cancelBtn: document.getElementById('cancel-btn'),
    transcriptLabel: document.getElementById('transcript-label'),
    confidenceBadge: document.getElementById('confidence-badge'),
    liveTranscript: document.getElementById('live-transcript'),
    quickChoices: document.getElementById('quick-choices'),
    textForm: document.getElementById('text-fallback-form'),
    textInput: document.getElementById('text-input'),
    sendBtn: document.getElementById('send-btn'),
    samplePromptsTitle: document.getElementById('sample-prompts-title'),
    bookingConfirmCard: document.getElementById('booking-confirm-card'),
    confirmCardBadge: document.getElementById('confirm-card-badge'),
    confirmCardTitle: document.getElementById('confirm-card-title'),
    refLabel: document.getElementById('ref-label'),
    bookingRef: document.getElementById('booking-ref'),
    confirmedDetails: document.getElementById('confirmed-details'),
    reminderTitle: document.getElementById('reminder-title'),
    reminderText: document.getElementById('reminder-text'),
    reminderNotice: document.getElementById('reminder-notice'),
    playReminderBtn: document.getElementById('play-reminder-btn'),
    newBookingBtn: document.getElementById('new-booking-btn'),
    summaryTitle: document.getElementById('summary-title'),
    summaryNote: document.getElementById('summary-note'),
    lblName: document.getElementById('lbl-name'),
    lblDept: document.getElementById('lbl-dept'),
    lblDate: document.getElementById('lbl-date'),
    lblSlot: document.getElementById('lbl-slot'),
    valName: document.getElementById('val-name'),
    valDept: document.getElementById('val-dept'),
    valDate: document.getElementById('val-date'),
    valSlot: document.getElementById('val-slot'),
    infoTitle: document.getElementById('info-title'),
    infoBody: document.getElementById('info-body'),
    sampleGuideBtn: document.getElementById('sample-guide-btn'),
    sampleGuidePanel: document.getElementById('sample-guide-panel'),
    privacyFooter: document.getElementById('privacy-footer')
  };

  const voice = new VoiceController({
    onSpeakStart: () => {
      setSpeechPill('speaking', t().speaking);
    },
    onSpeakEnd: () => {
      if (!voice.isListening) {
        setSpeechPill('ready', 'Ready');
      }
    },
    onListenStart: () => {
      hideAlert();
      els.micBtn.classList.add('listening');
      els.micStatusLabel.textContent = t().listening;
      setSpeechPill('listening', 'Listening');
    },
    onListenEnd: () => {
      els.micBtn.classList.remove('listening');
      els.micStatusLabel.textContent = t().tapToSpeak;
      setSpeechPill('ready', 'Ready');
    },
    onInterim: (interim) => {
      updateTranscript(interim, null, true);
    },
    onResult: (finalText, confidence) => {
      updateTranscript(finalText, confidence, false);
      sendTurn({ text: finalText, confidence, signal: 'speech' });
    },
    onNoResponse: () => {
      sendTurn({ text: '', signal: 'no_response' });
    },
    onError: (code, message) => {
      showAlert(message, code !== 'unsupported');
      if (code === 'unsupported') {
        els.textInput.focus();
      }
    }
  });

  function t() {
    return i18n[currentLang] || i18n.en;
  }

  function setSpeechPill(kind, label) {
    els.speechStatePill.className = 'state-pill';
    if (kind === 'speaking') els.speechStatePill.classList.add('speaking');
    if (kind === 'listening') els.speechStatePill.classList.add('listening');
    els.speechStatePill.textContent = label;
  }

  function showAlert(message, showRetry = false) {
    els.alertText.textContent = message;
    els.alertBanner.classList.remove('hidden');
    if (showRetry && voice.isRecognitionSupported()) {
      els.alertRetryBtn.classList.remove('hidden');
    } else {
      els.alertRetryBtn.classList.add('hidden');
    }
  }

  function hideAlert() {
    els.alertBanner.classList.add('hidden');
  }

  function updateTranscript(text, confidence, isInterim) {
    if (!text) {
      els.liveTranscript.textContent = t().transcriptPlaceholder;
      els.liveTranscript.classList.add('placeholder');
      els.confidenceBadge.classList.add('hidden');
      return;
    }
    els.liveTranscript.textContent = isInterim ? `${text}...` : text;
    els.liveTranscript.classList.remove('placeholder');

    if (typeof confidence === 'number' && !isInterim) {
      const pct = Math.round(confidence * 100);
      els.confidenceBadge.textContent = `${pct}%`;
      els.confidenceBadge.classList.remove('hidden');
      els.confidenceBadge.classList.toggle('low', confidence < 0.68);
    } else {
      els.confidenceBadge.classList.add('hidden');
    }
  }

  function renderSteps() {
    const stepOrder = ['welcome', 'collect_name', 'collect_department', 'collect_date', 'select_slot', 'review_confirm'];
    const currentStep = assistantState ? assistantState.step : 'welcome';
    let activeIdx = stepOrder.indexOf(currentStep);
    if (currentStep === 'choose_edit_field') activeIdx = 5;
    if (currentStep === 'booked') activeIdx = 6;

    els.stepList.innerHTML = '';
    t().steps.forEach((label, idx) => {
      const li = document.createElement('li');
      li.className = 'step-item';
      if (idx < activeIdx) li.classList.add('done');
      else if (idx === activeIdx) li.classList.add('active');
      li.textContent = `${idx + 1}. ${label}`;
      els.stepList.appendChild(li);
    });
  }

  function getDepartmentDisplayName(deptId) {
    if (!deptId || !hospitalData) return '';
    const found = hospitalData.departments.find((d) => d.id === deptId);
    return found ? found.name[currentLang] || found.name.en : deptId;
  }

  function renderSummary() {
    const draft = (assistantState && assistantState.draft) || {};
    const emptyText = t().notSet;

    const setField = (valEl, editKey, value) => {
      const btn = document.querySelector(`.edit-btn[data-edit="${editKey}"]`);
      if (value) {
        valEl.textContent = value;
        valEl.classList.remove('empty');
        if (btn) btn.classList.remove('hidden');
      } else {
        valEl.textContent = emptyText;
        valEl.classList.add('empty');
        if (btn) btn.classList.add('hidden');
      }
    };

    setField(els.valName, 'name', draft.patientName);
    setField(els.valDept, 'department', getDepartmentDisplayName(draft.departmentId));
    setField(els.valDate, 'date', draft.dateText);
    setField(els.valSlot, 'slot', draft.slotId);
  }

  function renderQuickChoices(choices) {
    currentQuickChoices = choices;
    if (!choices || !choices.length) {
      els.quickChoices.classList.add('hidden');
      els.quickChoices.innerHTML = '';
      return;
    }
    els.quickChoices.innerHTML = '';
    choices.forEach((choice) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = choice;
      btn.addEventListener('click', () => {
        updateTranscript(choice, 1, false);
        sendTurn({ text: choice, confidence: 1, signal: 'text' });
      });
      els.quickChoices.appendChild(btn);
    });
    els.quickChoices.classList.remove('hidden');
  }

  function renderInfoCard(infoCard) {
    if (!infoCard) return;
    lastInfoCard = infoCard;
    const container = document.createElement('div');
    container.className = 'info-card-result';

    const title = document.createElement('h3');
    title.textContent = infoCard.title;
    container.appendChild(title);

    const list = document.createElement('ul');
    (infoCard.details || []).forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      list.appendChild(li);
    });
    container.appendChild(list);

    if (infoCard.disclaimer) {
      const disc = document.createElement('p');
      disc.className = 'disclaimer-text';
      disc.textContent = infoCard.disclaimer;
      container.appendChild(disc);
    }

    els.infoBody.innerHTML = '';
    els.infoBody.appendChild(container);
  }

  function renderBookingConfirmation(booking) {
    if (!booking) {
      els.bookingConfirmCard.classList.add('hidden');
      return;
    }

    els.bookingRef.textContent = booking.referenceNumber;
    els.confirmedDetails.innerHTML = '';

    const rows = [
      [t().fieldName, booking.patientName],
      [t().fieldDept, booking.departmentName],
      ['Location (Sample)', booking.departmentFloor],
      [t().fieldDate, booking.dateText],
      [t().fieldSlot, booking.slotId],
      ['Doctor (Sample)', booking.doctorName]
    ];

    rows.forEach(([k, v]) => {
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      els.confirmedDetails.appendChild(dt);
      els.confirmedDetails.appendChild(dd);
    });

    els.reminderText.textContent = booking.simulatedReminder ? booking.simulatedReminder.message : '';
    els.bookingConfirmCard.classList.remove('hidden');
  }

  function renderSampleGuide() {
    if (!hospitalData) return;
    const { hospital, departments, slots } = hospitalData;
    const lines = [
      `<div class="guide-item"><strong>${hospital.name[currentLang] || hospital.name.en}</strong><br/>OPD: ${hospital.timings.opdHours}</div>`
    ];
    departments.forEach((d) => {
      lines.push(
        `<div class="guide-item"><strong>${d.name[currentLang] || d.name.en}</strong><br/>${d.floor[currentLang] || d.floor.en}<br/>Sample Doctor: ${d.doctorName} (${d.doctorArrival})</div>`
      );
    });
    lines.push(
      `<div class="guide-item"><strong>Sample Slots:</strong> ${slots.map((s) => s.id).join(', ')}</div>`
    );
    lines.push(
      `<p class="disclaimer-text">${hospital.disclaimer[currentLang] || hospital.disclaimer.en}</p>`
    );
    els.sampleGuidePanel.innerHTML = lines.join('');
  }

  function applyLanguageToUI() {
    const tr = t();
    els.appTitle.textContent = tr.appTitle;
    els.appSubtitle.textContent = tr.appSubtitle;
    els.demoBadge.textContent = tr.demoBadge;
    els.voiceToggleBtn.textContent = voice.voiceEnabled ? tr.voiceOn : tr.voiceOff;
    els.micStatusLabel.textContent = voice.isListening ? tr.listening : tr.tapToSpeak;
    els.micBtn.setAttribute('aria-label', tr.tapToSpeak);
    els.repeatBtn.textContent = tr.repeatBtn;
    els.speakAgainBtn.textContent = tr.speakAgainBtn;
    els.cancelBtn.textContent = tr.cancelBtn;
    els.transcriptLabel.textContent = tr.transcriptLabel;
    if (els.liveTranscript.classList.contains('placeholder')) {
      els.liveTranscript.textContent = tr.transcriptPlaceholder;
    }
    els.assistantLabel.textContent = tr.assistantLabel;
    els.textInput.placeholder = tr.typePlaceholder;
    els.sendBtn.textContent = tr.sendBtn;
    els.samplePromptsTitle.textContent = tr.samplePromptsTitle;
    els.confirmCardBadge.textContent = tr.confirmCardBadge;
    els.confirmCardTitle.textContent = tr.confirmCardTitle;
    els.refLabel.textContent = tr.refLabel;
    els.reminderTitle.textContent = tr.reminderTitle;
    els.reminderNotice.textContent = tr.reminderNotice;
    els.playReminderBtn.textContent = tr.playReminderBtn;
    els.newBookingBtn.textContent = tr.newBookingBtn;
    els.summaryTitle.textContent = tr.summaryTitle;
    els.summaryNote.textContent = tr.summaryNote;
    els.lblName.textContent = tr.fieldName;
    els.lblDept.textContent = tr.fieldDept;
    els.lblDate.textContent = tr.fieldDate;
    els.lblSlot.textContent = tr.fieldSlot;
    document.querySelectorAll('.edit-btn').forEach((b) => {
      b.textContent = tr.editBtn;
    });
    els.infoTitle.textContent = tr.infoTitle;
    els.sampleGuideBtn.textContent = tr.sampleGuideBtn;
    els.privacyFooter.textContent = tr.privacyFooter;

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === currentLang);
    });

    renderSteps();
    renderSummary();
    renderSampleGuide();
  }

  async function speakReply(text) {
    const res = await voice.speak(text, currentLang);
    if (!res.spoken) {
      if (!voice.isListening) {
        setSpeechPill('ready', 'Ready');
      }
      if (res.reason === 'autoplay_blocked') {
        showAlert(t().autoplayHint, false);
      }
    }
  }

  async function initSession(shouldSpeak = true) {
    const res = await fetch('/api/assistant/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: currentLang })
    });
    const data = await res.json();
    assistantState = data.state;
    els.assistantReply.textContent = data.reply;
    updateTranscript('', null, false);
    renderSteps();
    renderSummary();
    renderQuickChoices(null);
    renderBookingConfirmation(null);

    if (shouldSpeak) {
      speakReply(data.spokenText || data.reply);
    }
  }

  function sendTurn(payload) {
    turnQueue = turnQueue.then(async () => {
      if (!assistantState && initPromise) {
        await initPromise;
      }
      setSpeechPill('speaking', t().processing);
      try {
        const res = await fetch('/api/assistant/turn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            state: assistantState,
            language: currentLang,
            ...payload
          })
        });
        const data = await res.json();
        assistantState = data.state;
        els.assistantReply.textContent = data.reply;

        if (data.status === 'cancelled') {
          updateTranscript('', null, false);
          renderBookingConfirmation(null);
        }

        renderSteps();
        renderSummary();
        renderQuickChoices(data.quickChoices);
        if (data.infoCard) {
          renderInfoCard(data.infoCard);
        }
        if (data.booking) {
          renderBookingConfirmation(data.booking);
        } else if (assistantState.step !== 'booked') {
          renderBookingConfirmation(null);
        }

        await speakReply(data.spokenText || data.reply);
      } catch (err) {
        setSpeechPill('ready', 'Ready');
        showAlert('Connection issue with local assistant service. Please retry.', true);
      }
    });
    return turnQueue;
  }

  function wireEvents() {
    // Language switcher
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextLang = btn.dataset.lang;
        if (nextLang === currentLang) return;
        currentLang = nextLang;
        voice.setLanguage(currentLang);
        applyLanguageToUI();

        if (!assistantState || assistantState.step === 'welcome') {
          initPromise = initSession(true);
          await initPromise;
        } else {
          assistantState.language = currentLang;
          if (assistantState.lastBooking && assistantState.step === 'booked') {
            renderBookingConfirmation(assistantState.lastBooking);
          }
          await sendTurn({ signal: 'repeat', language: currentLang });
        }
      });
    });

    // Voice output toggle
    els.voiceToggleBtn.addEventListener('click', () => {
      const next = !voice.voiceEnabled;
      voice.setVoiceEnabled(next);
      els.voiceToggleBtn.setAttribute('aria-pressed', String(next));
      els.voiceToggleBtn.textContent = next ? t().voiceOn : t().voiceOff;
    });

    // Mic button
    els.micBtn.addEventListener('click', () => {
      hideAlert();
      voice.startListening(currentLang);
    });

    // Alert retry button
    els.alertRetryBtn.addEventListener('click', () => {
      hideAlert();
      voice.startListening(currentLang);
    });

    // Repeat button
    els.repeatBtn.addEventListener('click', () => {
      hideAlert();
      const text = (assistantState && assistantState.lastAssistantReply) || els.assistantReply.textContent;
      speakReply(text);
    });

    // Speak Again button
    els.speakAgainBtn.addEventListener('click', () => {
      hideAlert();
      if (voice.isRecognitionSupported()) {
        voice.startListening(currentLang);
      } else {
        showAlert(t().speechUnsupported, false);
        els.textInput.focus();
      }
    });

    // Cancel button
    els.cancelBtn.addEventListener('click', () => {
      voice.stopListening();
      hideAlert();
      sendTurn({ signal: 'cancel' });
    });

    // Typed fallback form
    els.textForm.addEventListener('submit', (e) => {
      e.preventDefault();
      hideAlert();
      const text = els.textInput.value.trim();
      if (!text) return;
      els.textInput.value = '';
      updateTranscript(text, 1, false);
      sendTurn({ text, confidence: 1, signal: 'text' });
    });

    // Field edit buttons
    document.querySelectorAll('.edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        sendTurn({ signal: 'edit_field', editField: btn.dataset.edit });
      });
    });

    // Sample prompt & difficult scenario buttons
    document.querySelectorAll('.sample-chip').forEach((chip) => {
      chip.addEventListener('click', async () => {
        hideAlert();
        if (chip.dataset.chipLang && chip.dataset.chipLang !== currentLang) {
          currentLang = chip.dataset.chipLang;
          voice.setLanguage(currentLang);
          applyLanguageToUI();
        }
        const scenario = chip.dataset.scenario;
        if (scenario === 'misheard') {
          updateTranscript('cardiology (simulated low confidence)', 0.44, false);
          await sendTurn({ text: 'cardiology', confidence: 0.44, signal: 'speech' });
          return;
        }
        if (scenario === 'noise') {
          updateTranscript('(background noise)', null, false);
          await sendTurn({ text: '', signal: 'noise' });
          return;
        }
        if (scenario === 'no_response') {
          updateTranscript('', null, false);
          await sendTurn({ text: '', signal: 'no_response' });
          return;
        }
        if (scenario === 'medical_guard') {
          const text = 'I have chest pain, which tablet should I take?';
          updateTranscript(text, 1, false);
          await sendTurn({ text, confidence: 1, signal: 'text' });
          return;
        }
        const utterance = chip.dataset.utterance;
        if (utterance) {
          updateTranscript(utterance, 1, false);
          await sendTurn({ text: utterance, confidence: 1, signal: 'text' });
        }
      });
    });

    // Play simulated reminder
    els.playReminderBtn.addEventListener('click', () => {
      const reminderMsg = els.reminderText.textContent;
      if (reminderMsg) {
        speakReply(reminderMsg);
      }
    });

    // New booking button
    els.newBookingBtn.addEventListener('click', () => {
      initSession(true);
    });

    // Toggle sample hospital guide
    els.sampleGuideBtn.addEventListener('click', () => {
      els.sampleGuidePanel.classList.toggle('hidden');
    });
  }

  async function bootstrap() {
    wireEvents();
    applyLanguageToUI();

    try {
      const infoRes = await fetch('/api/hospital-info');
      hospitalData = await infoRes.json();
      renderSampleGuide();
    } catch {
      // Non-fatal
    }

    initPromise = initSession(true);
    await initPromise;

    if (!voice.isRecognitionSupported()) {
      showAlert(t().speechUnsupported, false);
    }
  }

  bootstrap();
})();
