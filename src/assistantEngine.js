const {
  SAMPLE_HOSPITAL,
  SAMPLE_SLOTS,
  DEPARTMENTS,
  FACILITIES
} = require('./hospitalData');

const SUPPORTED_LANGUAGES = ['en', 'hi', 'te'];

function normalizeLanguage(lang) {
  if (!lang || typeof lang !== 'string') return 'en';
  const short = lang.toLowerCase().slice(0, 2);
  return SUPPORTED_LANGUAGES.includes(short) ? short : 'en';
}

function createInitialState(language = 'en') {
  const lang = normalizeLanguage(language);
  const welcomeText = getWelcomePrompt(lang);
  return {
    language: lang,
    step: 'welcome',
    draft: {
      patientName: null,
      departmentId: null,
      suggestedDepartmentId: null,
      dateText: null,
      dateIso: null,
      slotId: null
    },
    pendingVerification: null,
    lastBooking: null,
    lastAssistantReply: welcomeText
  };
}

function getWelcomePrompt(lang) {
  const messages = {
    en: 'Welcome to Aarogya Voice. How can I help you today?',
    hi: 'आरोग्य वॉयस में आपका स्वागत है। आज मैं आपकी कैसे मदद कर सकता हूँ?',
    te: 'ఆరోగ్య వాయిస్‌కు స్వాగతం. ఈరోజు నేను మీకు ఎలా సహాయం చేయగలను?'
  };
  return messages[normalizeLanguage(lang)];
}

function cleanText(raw) {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, ' ');
}

function lowerNormalized(raw) {
  return cleanText(raw)
    .toLowerCase()
    .replace(/[.,!?;:'"()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsAny(haystack, terms) {
  return terms.some((term) => {
    const t = term.toLowerCase();
    // Use word boundary for pure ASCII single words <= 4 chars to avoid false matches
    if (/^[a-z0-9]+$/.test(t) && t.length <= 4) {
      const re = new RegExp(`\\b${t}\\b`, 'i');
      return re.test(haystack);
    }
    return haystack.includes(t);
  });
}

function detectAffirmative(text) {
  const norm = lowerNormalized(text);
  const yesTerms = [
    'yes', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay', 'confirm', 'confirmed',
    'correct', 'right', 'go ahead', 'book it', 'please confirm', 'haan', 'han', 'ha',
    'ji', 'ji haan', 'theek hai', 'thik hai', 'sahi hai', 'avunu', 'avnu', 'sare',
    'okandi', 'confirm cheyandi', 'हाँ', 'हां', 'जी', 'जी हाँ', 'ठीक है', 'सही है',
    'అవును', 'సరే', 'నిర్ధారించండి'
  ];
  return containsAny(norm, yesTerms);
}

function detectNegative(text) {
  const norm = lowerNormalized(text);
  const noTerms = [
    'no', 'nope', 'nah', 'not correct', 'wrong', 'incorrect', 'change', 'edit',
    'modify', 'nahi', 'nahin', 'na', 'galat', 'badalna', 'kaadu', 'kadu', 'ledu',
    'tappu', 'marchali', 'नहीं', 'ना', 'गलत', 'बदलना', 'కాదు', 'లేదు', 'మార్చాలి'
  ];
  return containsAny(norm, noTerms);
}

function detectCancel(text) {
  const norm = lowerNormalized(text);
  const terms = [
    'cancel', 'stop', 'start over', 'reset', 'exit', 'quit', 'abort',
    'band karo', 'radd', 'cancel karo', 'cancel cheyandi', 'aapandi',
    'रद्द', 'बंद करो', 'रद्द करें', 'రద్దు', 'ఆపండి', 'క్యాన్సిల్'
  ];
  return containsAny(norm, terms);
}

function detectRepeat(text) {
  const norm = lowerNormalized(text);
  const terms = [
    'repeat', 'say again', 'pardon', 'what did you say', 'speak again',
    'dobara', 'phir se', 'malli cheppandi', 'marla cheppandi',
    'दोहराएं', 'फिर से बोलिए', 'మళ్ళీ చెప్పండి', 'తిరిగి చెప్పండి'
  ];
  return containsAny(norm, terms);
}

function detectMedicalAdviceIntent(text) {
  const norm = lowerNormalized(text);
  const terms = [
    'what medicine', 'which tablet', 'which medicine', 'prescribe', 'prescription',
    'diagnose', 'diagnosis', 'what disease', 'do i have', 'symptom', 'chest pain',
    'severe pain', 'bleeding', 'breathing trouble', 'what should i take',
    'treatment for', 'cure for', 'dawa batao', 'kaunsi goli', 'tablet cheppandi',
    'em mandu', 'दवा बताइए', 'कौन सी गोली', 'क्या बीमारी', 'మందు చెప్పండి', 'ఏ టాబ్లెట్'
  ];
  return containsAny(norm, terms);
}

function matchDepartment(text) {
  const norm = lowerNormalized(text);
  for (const dept of DEPARTMENTS) {
    if (containsAny(norm, dept.keywords)) {
      return dept;
    }
  }
  return null;
}

function matchFacility(text) {
  const norm = lowerNormalized(text);
  for (const fac of FACILITIES) {
    if (containsAny(norm, fac.keywords)) {
      return fac;
    }
  }
  return null;
}

function matchSlot(text) {
  const norm = lowerNormalized(text);
  // Check 11:30 before 11 or 30, and check exact phrases first
  for (const slot of SAMPLE_SLOTS) {
    if (containsAny(norm, slot.keywords)) {
      return slot;
    }
  }
  return null;
}

function detectFieldToEdit(text) {
  const norm = lowerNormalized(text);
  if (containsAny(norm, ['name', 'patient name', 'naam', 'peru', 'नाम', 'పేరు'])) {
    return 'name';
  }
  if (containsAny(norm, ['department', 'dept', 'doctor', 'vibhag', 'విభాగం', 'विभाग'])) {
    return 'department';
  }
  if (containsAny(norm, ['date', 'day', 'tarikh', 'tareekh', 'tedi', 'तारीख', 'తేదీ'])) {
    return 'date';
  }
  if (containsAny(norm, ['time', 'slot', 'timing', 'samay', 'baje', 'samayam', 'समय', 'సమయం'])) {
    return 'slot';
  }
  return null;
}

function detectBookIntent(text) {
  const norm = lowerNormalized(text);
  const terms = [
    'book', 'appointment', 'schedule', 'consult', 'see a doctor', 'meet doctor',
    'visit doctor', 'register', 'booking', 'appointment chahiye', 'book karna',
    'appointment kavali', 'book cheyali', 'अपॉइंटमेंट', 'बुक', 'అపాయింట్‌మెంట్', 'బుక్'
  ];
  return containsAny(norm, terms);
}

function detectLocationQuestion(text) {
  const norm = lowerNormalized(text);
  const terms = [
    'where is', 'where are', 'location', 'floor', 'room', 'directions', 'how to reach',
    'which block', 'kahan hai', 'kidhar hai', 'kaha hai', 'ekkada', 'ekkada undi',
    'कहाँ है', 'किधर है', 'किस मंजिल', 'ఎక్కడ', 'ఎక్కడ ఉంది', 'ఏ ఫ్లోర్'
  ];
  return containsAny(norm, terms);
}

function detectHospitalTimingsQuestion(text) {
  const norm = lowerNormalized(text);
  const terms = [
    'hospital timing', 'hospital timings', 'hospital hours', 'open time', 'opening hours',
    'when does hospital', 'opd timing', 'opd timings', 'opd hours', 'closing time',
    'hospital kab khulta', 'अस्पताल का समय', 'ओपीडी समय', 'ఆసుపత్రి సమయం', 'ఓపీడీ సమయాలు'
  ];
  return containsAny(norm, terms);
}

function detectDoctorTimingsQuestion(text) {
  const norm = lowerNormalized(text);
  const terms = [
    'doctor arrive', 'doctor comes', 'doctor timing', 'doctor timings', 'what time does the doctor',
    'when does the doctor', 'doctor available', 'doctor kab aate', 'doctor eppudu vastaru',
    'डॉक्टर कब आते', 'डॉक्टर का समय', 'డాక్టర్ ఎప్పుడు వస్తారు', 'డాక్టర్ సమయం'
  ];
  return containsAny(norm, terms);
}

function extractPatientName(rawText) {
  let text = cleanText(rawText);
  if (!text) return null;

  // Strip common conversational prefixes in EN, HI, TE, Hinglish, Tenglish
  const prefixes = [
    /^(hi|hello|namaste|namaskaram)[,!\s]+/i,
    /^(?:patient(?:'s)?\s*name|full\s*name|name|patient)\s*[:\-]\s*/i,
    /^(my name is|i am|i'm|this is|patient name is|name is|it is|it's|call me|for my|for)\s+/i,
    /^(mera naam|main|patient ka naam)\s+/i,
    /^(na peru|naa peru|peru|patient peru)\s+/i,
    /^(मेरा नाम|रोगी का नाम|नाम)\s+/i,
    /^(నా పేరు|పేరు|రోగి పేరు)\s+/i
  ];
  for (const re of prefixes) {
    text = text.replace(re, '').trim();
  }
  text = text.replace(/\s+(hai|hain|undi|gaaru|garu|है|हैं|అండి|గారు)$/i, '').trim();
  text = text.replace(/[.!?।]+$/, '').trim();

  if (text.length < 2 || text.length > 60) return null;
  // Reject pure noise or digits-only
  if (/^\d+$/.test(text)) return null;
  // Reject obvious command/intent phrases if entered instead of a name
  const lower = text.toLowerCase();
  const reserved = [
    'yes', 'no', 'cancel', 'repeat', 'help', 'ok', 'okay',
    'book appointment', 'book an appointment', 'appointment'
  ];
  if (reserved.includes(lower)) return null;

  // Title-case ASCII words while preserving Telugu/Devanagari scripts
  return text
    .split(' ')
    .map((word) => {
      if (!/[a-zA-Z]/.test(word)) return word;
      if (/^[a-zA-Z]+$/.test(word)) {
        return word[0].toUpperCase() + word.slice(1).toLowerCase();
      }
      return word.replace(/(^|[.\-'])([a-zA-Z])/g, (m, sep, ch) => sep + ch.toUpperCase());
    })
    .join(' ');
}

function toLocalIsoDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateReadable(dateObj, lang) {
  const localeMap = { en: 'en-IN', hi: 'hi-IN', te: 'te-IN' };
  try {
    return new Intl.DateTimeFormat(localeMap[lang] || 'en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(dateObj);
  } catch {
    return toLocalIsoDate(dateObj);
  }
}

function parseAppointmentDate(rawText, lang, referenceDate = new Date()) {
  const text = cleanText(rawText);
  const norm = lowerNormalized(text);
  if (!norm) return null;

  const base = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const addDays = (days) => {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return d;
  };
  const makeResult = (d) => ({
    dateIso: toLocalIsoDate(d),
    dateText: formatDateReadable(d, lang)
  });

  if (containsAny(norm, ['day after tomorrow', 'parso', 'parson', 'ellundi', 'परसों', 'ఎల్లుండి'])) {
    return makeResult(addDays(2));
  }
  if (containsAny(norm, ['tomorrow', 'tmrw', 'kal', 'repu', 'कल', 'రేపు'])) {
    return makeResult(addDays(1));
  }
  if (containsAny(norm, ['today', 'aaj', 'eeroju', 'eroju', 'आज', 'ఈరోజు'])) {
    return makeResult(base);
  }
  if (containsAny(norm, ['next week', 'agla hafta', 'agle hafte', 'వచ్చే వారం'])) {
    return makeResult(addDays(7));
  }

  // Relative days: "in 2 days", "after 3 days"
  const relDaysMatch = norm.match(/\b(?:in|after)\s+(\d{1,2})\s+days?\b/);
  if (relDaysMatch) {
    const n = Number(relDaysMatch[1]);
    if (n >= 0 && n <= 90) {
      return makeResult(addDays(n));
    }
  }

  // ISO format YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = text.match(/\b(20\d{2})[/-](\d{1,2})[/-](\d{1,2})\b/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month && d.getDate() === day) {
      return makeResult(d);
    }
  }

  // Numeric DD/MM, DD-MM, DD.MM, or DD/MM/YYYY (plus MM/DD/YYYY when second number > 12)
  const slashMatch = text.match(/\b(\d{1,2})[./-](\d{1,2})(?:[./-](20\d{2}|\d{2}))?\b/);
  if (slashMatch) {
    let day = Number(slashMatch[1]);
    let month = Number(slashMatch[2]) - 1;
    if (month > 11 && day >= 1 && day <= 12) {
      const origDay = day;
      day = Number(slashMatch[2]);
      month = origDay - 1;
    }
    let year = base.getFullYear();
    if (slashMatch[3]) {
      year = slashMatch[3].length === 2 ? 2000 + Number(slashMatch[3]) : Number(slashMatch[3]);
    }
    let d = new Date(year, month, day);
    if (!slashMatch[3] && d < base) {
      d = new Date(year + 1, month, day);
    }
    if (!Number.isNaN(d.getTime()) && d.getMonth() === month && d.getDate() === day) {
      return makeResult(d);
    }
  }

  // Month name + day, or day + Month name (e.g. "2 December", "Dec. 2, 2026", "2-Dec-2026", "30th Nov")
  const months = {
    jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
    may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7,
    sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10,
    dec: 11, december: 11
  };
  const monthNamesPattern = Object.keys(months).join('|');
  const dmRe = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s-]+(?:of[\\s-]+)?(${monthNamesPattern})\\.?(?:[\\s,-]+(20\\d{2}))?\\b`, 'i');
  const mdRe = new RegExp(`\\b(${monthNamesPattern})\\.?[\\s-]+(\\d{1,2})(?:st|nd|rd|th)?(?:[,\\s-]+(20\\d{2}))?\\b`, 'i');

  const dmMatch = text.match(dmRe);
  if (dmMatch) {
    const day = Number(dmMatch[1]);
    const month = months[dmMatch[2].toLowerCase()];
    const year = dmMatch[3] ? Number(dmMatch[3]) : base.getFullYear();
    let d = new Date(year, month, day);
    if (!dmMatch[3] && d < base) d = new Date(year + 1, month, day);
    if (!Number.isNaN(d.getTime()) && d.getMonth() === month && d.getDate() === day) {
      return makeResult(d);
    }
  }

  const mdMatch = text.match(mdRe);
  if (mdMatch) {
    const month = months[mdMatch[1].toLowerCase()];
    const day = Number(mdMatch[2]);
    const year = mdMatch[3] ? Number(mdMatch[3]) : base.getFullYear();
    let d = new Date(year, month, day);
    if (!mdMatch[3] && d < base) d = new Date(year + 1, month, day);
    if (!Number.isNaN(d.getTime()) && d.getMonth() === month && d.getDate() === day) {
      return makeResult(d);
    }
  }

  // Weekday names ("Monday", "next Friday", etc.)
  const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  for (let i = 0; i < weekdays.length; i += 1) {
    if (norm.includes(weekdays[i])) {
      let diff = (i - base.getDay() + 7) % 7;
      if (diff === 0) diff = 7;
      return makeResult(addDays(diff));
    }
  }

  return null;
}

function getDepartmentById(id) {
  return DEPARTMENTS.find((d) => d.id === id) || null;
}

function formatDemoReference(seedText = '') {
  const num = 1000 + ((Date.now() + seedText.length * 137) % 9000);
  return `DEMO-AV-${num}`;
}

function getPromptForStep(step, draft, lang) {
  const l = normalizeLanguage(lang);
  const dept = getDepartmentById(draft.departmentId);
  const suggestedDept = getDepartmentById(draft.suggestedDepartmentId);

  if (step === 'collect_name') {
    return {
      en: "May I have the patient's full name?",
      hi: 'कृपया मरीज़ का पूरा नाम बताएं।',
      te: 'దయచేసి రోగి పూర్తి పేరు చెప్పండి.'
    }[l];
  }

  if (step === 'collect_department') {
    if (suggestedDept) {
      const dName = suggestedDept.name[l];
      return {
        en: `You mentioned ${dName}. Would you like to book with ${dName}, or say another department name?`,
        hi: `आपने ${dName} का उल्लेख किया था। क्या आप यही विभाग चुनना चाहते हैं, या कोई दूसरा विभाग बोलें?`,
        te: `మీరు ${dName} గురించి చెప్పారు. ఇదే విభాగాన్ని ఎంచుకోవాలా, లేదా వేరే విభాగం పేరు చెప్పండి?`
      }[l];
    }
    return {
      en: 'Which hospital department would you like to visit? For example, General Physician, Cardiology, Pediatrics, Orthopedics, or Gynecology.',
      hi: 'आप किस विभाग में दिखाना चाहते हैं? जैसे जनरल फिजिशियन, कार्डियोलॉजी, बाल रोग, ऑर्थोपेडिक्स, या स्त्री रोग।',
      te: 'మీరు ఏ ఆసుపత్రి విభాగాన్ని సందర్శించాలనుకుంటున్నారు? ఉదాహరణకు జనరల్ ఫిజీషియన్, కార్డియాలజీ, పీడియాట్రిక్స్, ఆర్థోపెడిక్స్, లేదా గైనకాలజీ.'
    }[l];
  }

  if (step === 'collect_date') {
    return {
      en: 'What appointment date would you prefer? You can say today, tomorrow, or a date like 2 December.',
      hi: 'आप किस तारीख को अपॉइंटमेंट चाहते हैं? आप आज, कल, या कोई तारीख जैसे 2 दिसंबर बोल सकते हैं।',
      te: 'మీరు ఏ తేదీన అపాయింట్‌మెంట్ కావాలనుకుంటున్నారు? మీరు ఈరోజు, రేపు, లేదా డిసెంబర్ 2 వంటి తేదీని చెప్పవచ్చు.'
    }[l];
  }

  if (step === 'select_slot') {
    return {
      en: 'Available sample time slots are 10:00 AM, 11:30 AM, and 2:00 PM. Which time would you like to choose?',
      hi: 'उपलब्ध नमूना समय स्लॉट हैं: सुबह 10:00 बजे, सुबह 11:30 बजे, और दोपहर 2:00 बजे। आप कौन-सा समय चुनना चाहेंगे?',
      te: 'అందుబాటులో ఉన్న నమూనా సమయాలు: ఉదయం 10:00 గంటలకు, ఉదయం 11:30 గంటలకు, మరియు మధ్యాహ్నం 2:00 గంటలకు. మీరు ఏ సమయాన్ని ఎంచుకుంటారు?'
    }[l];
  }

  if (step === 'review_confirm') {
    const deptName = dept ? dept.name[l] : '';
    return {
      en: `Please review your details: Patient name is ${draft.patientName}, Department is ${deptName}, Date is ${draft.dateText}, and Time is ${draft.slotId}. Would you like me to confirm this appointment?`,
      hi: `कृपया अपने विवरण जांचें: मरीज़ का नाम ${draft.patientName}, विभाग ${deptName}, तारीख ${draft.dateText}, और समय ${draft.slotId} है। क्या मैं इस अपॉइंटमेंट की पुष्टि करूँ?`,
      te: `దయచేసి మీ వివరాలను సరిచూసుకోండి: రోగి పేరు ${draft.patientName}, విభాగం ${deptName}, తేదీ ${draft.dateText}, మరియు సమయం ${draft.slotId}. ఈ అపాయింట్‌మెంట్‌ను నిర్ధారించమంటారా?`
    }[l];
  }

  if (step === 'choose_edit_field') {
    return {
      en: 'Which detail would you like to change: name, department, date, or time?',
      hi: 'आप कौन-सा विवरण बदलना चाहते हैं: नाम, विभाग, तारीख, या समय?',
      te: 'మీరు ఏ వివరాన్ని మార్చాలనుకుంటున్నారు: పేరు, విభాగం, తేదీ, లేదా సమయం?'
    }[l];
  }

  return getWelcomePrompt(l);
}

function answerHospitalQuestion(text, lang) {
  const l = normalizeLanguage(lang);
  const dept = matchDepartment(text);
  const fac = matchFacility(text);

  if (detectHospitalTimingsQuestion(text)) {
    return {
      answered: true,
      reply: SAMPLE_HOSPITAL.timings.spoken[l],
      infoCard: {
        type: 'hospital_timings',
        title: {
          en: 'Sample Hospital Timings',
          hi: 'नमूना अस्पताल समय',
          te: 'నమూనా ఆసుపత్రి సమయాలు'
        }[l],
        details: [
          `OPD Hours: ${SAMPLE_HOSPITAL.timings.opdHours}`,
          `Registration Desk: ${SAMPLE_HOSPITAL.timings.registrationHours}`,
          `Emergency Info: ${SAMPLE_HOSPITAL.timings.emergencyInfo}`
        ],
        disclaimer: SAMPLE_HOSPITAL.disclaimer[l]
      }
    };
  }

  if (detectDoctorTimingsQuestion(text)) {
    if (dept) {
      const reply = {
        en: `For ${dept.name.en}, ${dept.doctorName} arrives at ${dept.doctorArrival} and sample OPD hours are ${dept.doctorHours}. Please confirm actual timings with the hospital.`,
        hi: `${dept.name.hi} में ${dept.doctorName} का नमूना आने का समय ${dept.doctorArrival} है और ओपीडी समय ${dept.doctorHours} है। कृपया वास्तविक समय अस्पताल से पुष्टि करें।`,
        te: `${dept.name.te} విభాగంలో ${dept.doctorName} గారు ఉదయం ${dept.doctorArrival} కు వస్తారు మరియు నమూనా ఓపీడీ సమయం ${dept.doctorHours}. దయచేసి అసలు సమయాలను ఆసుపత్రిలో నిర్ధారించుకోండి.`
      }[l];
      return {
        answered: true,
        reply,
        infoCard: {
          type: 'doctor_timings',
          title: dept.name[l],
          details: [
            `Doctor (Sample): ${dept.doctorName}`,
            `Sample Arrival Time: ${dept.doctorArrival}`,
            `Sample OPD Hours: ${dept.doctorHours}`,
            `Location: ${dept.floor[l]}`
          ],
          disclaimer: SAMPLE_HOSPITAL.disclaimer[l]
        }
      };
    }

    const summaryList = DEPARTMENTS.map((d) => `${d.shortName.en}: ${d.doctorArrival}`).join(', ');
    const reply = {
      en: `Sample doctor arrival times are: ${summaryList}. Ask about a specific department for exact room directions, and please confirm actual timings with the hospital.`,
      hi: `डॉक्टरों के आने का नमूना समय: ${summaryList}। वास्तविक समय कृपया अस्पताल से पुष्टि करें।`,
      te: `డాక్టర్లు వచ్చే నమూనా సమయాలు: ${summaryList}. దయచేసి అసలు సమయాలను ఆసుపత్రిలో నిర్ధారించుకోండి.`
    }[l];
    return {
      answered: true,
      reply,
      infoCard: {
        type: 'doctor_timings',
        title: {
          en: 'Sample Doctor Arrival Times',
          hi: 'डॉक्टर आने का नमूना समय',
          te: 'డాక్టర్ వచ్చే నమూనా సమయాలు'
        }[l],
        details: DEPARTMENTS.map((d) => `${d.shortName[l]} — ${d.doctorArrival} (${d.doctorHours})`),
        disclaimer: SAMPLE_HOSPITAL.disclaimer[l]
      }
    };
  }

  if (detectLocationQuestion(text)) {
    const target = dept || fac;
    if (target) {
      const reply = {
        en: `${target.name[l]} is on ${target.floor[l]}. ${target.directions[l]}`,
        hi: `${target.name[l]} ${target.floor[l]} पर स्थित है। ${target.directions[l]}`,
        te: `${target.name[l]} ${target.floor[l]} లో ఉంది. ${target.directions[l]}`
      }[l];
      return {
        answered: true,
        reply,
        infoCard: {
          type: 'directions',
          title: target.name[l],
          details: [target.floor[l], target.directions[l]],
          disclaimer: SAMPLE_HOSPITAL.disclaimer[l]
        }
      };
    }

    const reply = {
      en: 'Please say which department you are looking for, such as Cardiology, General Physician, Pediatrics, Orthopedics, Gynecology, or Pharmacy.',
      hi: 'कृपया बताएं आप कौन-सा विभाग ढूंढ रहे हैं, जैसे कार्डियोलॉजी, जनरल फिजिशियन, पीडियाट्रिक्स, ऑर्थोपेडिक्स, या फार्मेसी।',
      te: 'దయచేసి మీరు ఏ విభాగం కోసం చూస్తున్నారో చెప్పండి: కార్డియాలజీ, జనరల్ ఫిజీషియన్, పీడియాట్రిక్స్, ఆర్థోపెడిక్స్, లేదా ఫార్మసీ.'
    }[l];
    return {
      answered: true,
      reply,
      infoCard: {
        type: 'directions',
        title: { en: 'Sample Hospital Directory', hi: 'नमूना अस्पताल निर्देशिका', te: 'నమూనా ఆసుపత్రి డైరెక్టరీ' }[l],
        details: DEPARTMENTS.map((d) => `${d.shortName[l]}: ${d.floor[l]}`),
        disclaimer: SAMPLE_HOSPITAL.disclaimer[l]
      }
    };
  }

  return { answered: false };
}

function buildResponse(state, reply, extra = {}) {
  const nextState = {
    ...state,
    lastAssistantReply: reply
  };
  return {
    state: nextState,
    reply,
    spokenText: reply,
    infoCard: extra.infoCard || null,
    booking: extra.booking || nextState.lastBooking || null,
    status: extra.status || 'ok',
    quickChoices: extra.quickChoices || null
  };
}

const LOCALIZED_CHOICES = {
  confirmHeard: { en: ['Yes', 'No'], hi: ['हाँ', 'नहीं'], te: ['అవును', 'కాదు'] },
  confirmBooking: {
    en: ['Yes, Confirm', 'No, Change Detail'],
    hi: ['हाँ, पुष्टि करें', 'नहीं, विवरण बदलें'],
    te: ['అవును, నిర్ధారించండి', 'కాదు, వివరాలు మార్చండి']
  },
  dates: { en: ['Today', 'Tomorrow'], hi: ['आज', 'कल'], te: ['ఈరోజు', 'రేపు'] },
  editFields: {
    en: ['Name', 'Department', 'Date', 'Time'],
    hi: ['नाम', 'विभाग', 'तारीख', 'समय'],
    te: ['పేరు', 'విభాగం', 'తేదీ', 'సమయం']
  }
};

function getLocalizedChoices(key, lang) {
  const l = normalizeLanguage(lang);
  return LOCALIZED_CHOICES[key] ? LOCALIZED_CHOICES[key][l] : null;
}

/**
 * Process one conversational turn without storing any state on the server.
 *
 * @param {object} currentState
 * @param {object} input
 * @param {string} input.text
 * @param {string} [input.language]
 * @param {number} [input.confidence]
 * @param {string} [input.signal] - 'speech' | 'text' | 'noise' | 'no_response' | 'repeat' | 'cancel' | 'edit_field'
 * @param {string} [input.editField] - optional direct UI field edit ('name'|'department'|'date'|'slot')
 * @param {Date} [input.referenceDate]
 */
function processTurn(currentState, input = {}) {
  const lang = normalizeLanguage(input.language || (currentState && currentState.language) || 'en');
  let state = currentState
    ? {
        ...currentState,
        language: lang,
        draft: { ...(currentState.draft || {}) }
      }
    : createInitialState(lang);

  const signal = input.signal || 'text';
  const rawText = cleanText(input.text || '');
  const confidence = typeof input.confidence === 'number' ? input.confidence : 1;
  const referenceDate = input.referenceDate ? new Date(input.referenceDate) : new Date();

  // 1. Handle Repeat
  if (signal === 'repeat' || (rawText && detectRepeat(rawText))) {
    const repeatMsg = state.lastAssistantReply || getPromptForStep(state.step, state.draft, lang);
    return buildResponse(state, repeatMsg, { status: 'repeated' });
  }

  // 2. Handle Cancel
  if (signal === 'cancel' || (rawText && detectCancel(rawText))) {
    const reset = createInitialState(lang);
    const cancelMsg = {
      en: 'Okay, I have cancelled that request and cleared temporary details. How can I help you today?',
      hi: 'ठीक है, मैंने आपका अनुरोध रद्द कर दिया है और अस्थायी विवरण हटा दिए हैं। आज मैं आपकी क्या मदद कर सकता हूँ?',
      te: 'సరే, నేను ప్రస్తుత అభ్యర్థనను రద్దు చేశాను మరియు తాత్కాలిక వివరాలను తొలగించాను. ఈరోజు నేను మీకు ఎలా సహాయం చేయగలను?'
    }[lang];
    return buildResponse(reset, cancelMsg, { status: 'cancelled' });
  }

  // 3. Handle explicit UI Edit Field button
  if (signal === 'edit_field' && input.editField) {
    const stepMap = {
      name: 'collect_name',
      department: 'collect_department',
      date: 'collect_date',
      slot: 'select_slot'
    };
    const targetStep = stepMap[input.editField];
    if (targetStep) {
      state.pendingVerification = null;
      if (input.editField === 'department') state.draft.suggestedDepartmentId = null;
      state.step = targetStep;
      const prompt = getPromptForStep(targetStep, state.draft, lang);
      return buildResponse(state, prompt, {
        status: 'editing',
        quickChoices: targetStep === 'select_slot' ? SAMPLE_SLOTS.map((s) => s.id) : null
      });
    }
  }

  // 4. Handle No Response
  if (signal === 'no_response') {
    const msg = {
      en: "I didn't hear anything yet. Take your time — tap Speak Again when you're ready, or type below.",
      hi: 'मुझे अभी कोई आवाज़ नहीं सुनाई दी। कोई जल्दी नहीं है — तैयार होने पर "फिर बोलें" दबाएं या नीचे टाइप करें।',
      te: 'నాకు ఇంకా ఏమీ వినిపించలేదు. కంగారు పడకండి — సిద్ధంగా ఉన్నప్పుడు "మళ్ళీ మాట్లాడండి" నొక్కండి లేదా క్రింద టైప్ చేయండి.'
    }[lang];
    return buildResponse(state, msg, { status: 'no_response' });
  }

  // 5. Handle Background Noise / Unintelligible short filler
  const normRaw = lowerNormalized(rawText);
  const fillerNoise = ['uh', 'um', 'hmm', 'hm', 'ah', 'er', 'noise'];
  if (signal === 'noise' || !rawText || fillerNoise.includes(normRaw)) {
    const msg = {
      en: 'There seems to be background noise or unclear audio. Could you please repeat that or move somewhere quieter?',
      hi: 'पृष्ठभूमि में शोर लग रहा है या आवाज़ साफ़ नहीं थी। कृपया शांत जगह पर जाकर दोबारा बोलें।',
      te: 'చుట్టుపక్కల శబ్దం ఉన్నట్లుంది లేదా మాట స్పష్టంగా లేదు. దయచేసి కొంచెం నిశ్శబ్దంగా ఉన్న చోటుకు వెళ్లి మళ్ళీ చెప్పండి.'
    }[lang];
    return buildResponse(state, msg, { status: 'noise' });
  }

  // 6. Safety Guardrail: Never diagnose, triage, or give medical advice
  if (detectMedicalAdviceIntent(rawText)) {
    const msg = {
      en: 'I cannot provide medical advice, diagnosis, or medicine recommendations. For urgent or severe symptoms, please seek immediate medical care. I can help you book a sample appointment or check department locations.',
      hi: 'मैं चिकित्सा सलाह, रोग की पहचान या दवा नहीं बता सकता। गंभीर लक्षणों के लिए तुरंत डॉक्टर से संपर्क करें। मैं सैंपल अपॉइंटमेंट बुक करने या विभाग की जानकारी देने में मदद कर सकता हूँ।',
      te: 'నేను వైద్య సలహా, వ్యాధి నిర్ధారణ లేదా మందుల వివరాలు ఇవ్వలేను. అత్యవసర లక్షణాలు ఉంటే వెంటనే ఆసుపత్రి అత్యవసర సేవలను సంప్రదించండి. నేను నమూనా అపాయింట్‌మెంట్ బుక్ చేయడంలో లేదా విభాగాల వివరాలు చెప్పడంలో సహాయపడగలను.'
    }[lang];
    return buildResponse(state, msg, { status: 'safety_guard' });
  }

  // 7. Handle pending low-confidence verification ("Did I understand correctly?")
  if (state.pendingVerification) {
    const pendingText = state.pendingVerification.originalText;
    if (detectAffirmative(rawText)) {
      state.pendingVerification = null;
      return processTurn(state, {
        text: pendingText,
        language: lang,
        confidence: 1.0,
        signal: 'text',
        referenceDate
      });
    }
    if (detectNegative(rawText)) {
      state.pendingVerification = null;
      const retryMsg = {
        en: `Sorry about that. Let's try again. ${getPromptForStep(state.step, state.draft, lang)}`,
        hi: `माफ़ कीजिए। आइए फिर से कोशिश करें। ${getPromptForStep(state.step, state.draft, lang)}`,
        te: `క్షమించండి. మళ్ళీ ప్రయత్నిద్దాం. ${getPromptForStep(state.step, state.draft, lang)}`
      }[lang];
      return buildResponse(state, retryMsg, { status: 'retry_after_misheard' });
    }
    // Otherwise treat their new utterance directly as the corrected input
    state.pendingVerification = null;
  }

  // 8. Low speech recognition confidence check (< 0.68)
  if (confidence < 0.68) {
    state.pendingVerification = {
      originalText: rawText,
      confidence
    };
    const confirmHeardMsg = {
      en: `I heard "${rawText}". Did I understand correctly? Please say yes to continue, or say no to speak again.`,
      hi: `मैंने "${rawText}" सुना। क्या मैंने सही समझा? आगे बढ़ने के लिए हाँ बोलें, या दोबारा बोलने के लिए नहीं कहें।`,
      te: `నేను "${rawText}" అని విన్నాను. నేను సరిగ్గానే అర్థం చేసుకున్నానా? కొనసాగడానికి అవును అని చెప్పండి, లేదా మళ్ళీ చెప్పడానికి కాదు అనండి.`
    }[lang];
    return buildResponse(state, confirmHeardMsg, {
      status: 'confirm_heard',
      quickChoices: getLocalizedChoices('confirmHeard', lang)
    });
  }

  // 9. Handle Hospital QA questions (work at welcome OR mid-booking!)
  const qa = answerHospitalQuestion(rawText, lang);
  if (qa.answered) {
    if (
      state.step !== 'welcome' &&
      state.step !== 'booked'
    ) {
      const resumeNote = {
        en: ` To continue your booking: ${getPromptForStep(state.step, state.draft, lang)}`,
        hi: ` बुकिंग जारी रखने के लिए: ${getPromptForStep(state.step, state.draft, lang)}`,
        te: ` మీ బుకింగ్ కొనసాగించడానికి: ${getPromptForStep(state.step, state.draft, lang)}`
      }[lang];
      return buildResponse(state, qa.reply + resumeNote, {
        status: 'qa_mid_flow',
        infoCard: qa.infoCard
      });
    }
    return buildResponse(state, qa.reply, {
      status: 'qa',
      infoCard: qa.infoCard
    });
  }

  // 10. Conversation step machine
  if (state.step === 'welcome' || state.step === 'booked') {
    if (detectBookIntent(rawText) || matchDepartment(rawText)) {
      const mentionedDept = matchDepartment(rawText);
      state.draft = {
        patientName: null,
        departmentId: null,
        suggestedDepartmentId: mentionedDept ? mentionedDept.id : null,
        dateText: null,
        dateIso: null,
        slotId: null
      };
      state.lastBooking = null;
      state.step = 'collect_name';

      const ack = {
        en: "Sure! I can help you book an appointment. First, may I have the patient's full name?",
        hi: 'ज़रूर! मैं अपॉइंटमेंट बुक करने में आपकी मदद कर सकता हूँ। सबसे पहले, मरीज़ का पूरा नाम बताएं।',
        te: 'తప్పకుండా! నేను అపాయింట్‌మెంట్ బుక్ చేయడంలో సహాయం చేయగలను. ముందుగా, రోగి పూర్తి పేరు చెప్పండి.'
      }[lang];
      return buildResponse(state, ack, { status: 'booking_started' });
    }

    const fallbackWelcome = {
      en: 'I can help you book a sample appointment, or answer questions about department locations, hospital timings, and doctor arrival times. What would you like to do?',
      hi: 'मैं सैंपल अपॉइंटमेंट बुक करने, या विभाग के स्थान, अस्पताल समय और डॉक्टर के आने के समय के बारे में बताने में मदद कर सकता हूँ। आप क्या करना चाहेंगे?',
      te: 'నేను నమూనా అపాయింట్‌మెంట్ బుక్ చేయడంలో, లేదా విభాగాల చిరునామా, ఆసుపత్రి సమయాలు మరియు డాక్టర్ వచ్చే సమయం గురించి చెప్పడంలో సహాయపడగలను. మీరు ఏమి చేయాలనుకుంటున్నారు?'
    }[lang];
    return buildResponse(state, fallbackWelcome, { status: 'clarify' });
  }

  if (state.step === 'collect_name') {
    const name = extractPatientName(rawText);
    if (!name) {
      const msg = {
        en: "I didn't catch the patient's name clearly. Could you please say the full name again?",
        hi: 'मुझे मरीज़ का नाम साफ़ समझ नहीं आया। कृपया पूरा नाम दोबारा बोलें।',
        te: 'నాకు రోగి పేరు స్పష్టంగా అర్థం కాలేదు. దయచేసి పూర్తి పేరు మళ్ళీ చెప్పండి.'
      }[lang];
      return buildResponse(state, msg, { status: 'invalid_name' });
    }
    state.draft.patientName = name;

    // If user was editing name and already completed department, date, and slot, return to review
    if (state.draft.departmentId && state.draft.dateText && state.draft.slotId) {
      state.step = 'review_confirm';
      return buildResponse(state, getPromptForStep('review_confirm', state.draft, lang), {
        status: 'updated_name',
        quickChoices: getLocalizedChoices('confirmBooking', lang)
      });
    }

    state.step = 'collect_department';
    const nextPrompt = getPromptForStep('collect_department', state.draft, lang);
    const ackPrefix = {
      en: `Thank you, ${name}. `,
      hi: `धन्यवाद, ${name}। `,
      te: `ధన్యవాదాలు, ${name}. `
    }[lang];
    return buildResponse(state, ackPrefix + nextPrompt, {
      status: 'collected_name',
      quickChoices: DEPARTMENTS.map((d) => d.shortName[lang])
    });
  }

  if (state.step === 'collect_department') {
    let dept = matchDepartment(rawText);
    if (!dept && state.draft.suggestedDepartmentId && detectAffirmative(rawText)) {
      dept = getDepartmentById(state.draft.suggestedDepartmentId);
    }
    if (!dept) {
      const msg = {
        en: 'I could not match that department. Please choose from General Physician, Cardiology, Pediatrics, Orthopedics, or Gynecology.',
        hi: 'मैं वह विभाग समझ नहीं पाया। कृपया जनरल फिजिशियन, कार्डियोलॉजी, पीडियाट्रिक्स, ऑर्थोपेडिक्स, या स्त्री रोग में से चुनें।',
        te: 'ఆ విభాగం పేరు నాకు అర్థం కాలేదు. దయచేసి జనరల్ ఫిజీషియన్, కార్డియాలజీ, పీడియాట్రిక్స్, ఆర్థోపెడిక్స్, లేదా గైనకాలజీలో ఒకటి చెప్పండి.'
      }[lang];
      return buildResponse(state, msg, {
        status: 'invalid_department',
        quickChoices: DEPARTMENTS.map((d) => d.shortName[lang])
      });
    }

    state.draft.departmentId = dept.id;
    state.draft.suggestedDepartmentId = null;

    // If user was editing department and already has date & slot, return to review
    if (state.draft.dateText && state.draft.slotId) {
      state.step = 'review_confirm';
      return buildResponse(state, getPromptForStep('review_confirm', state.draft, lang), {
        status: 'updated_department',
        quickChoices: getLocalizedChoices('confirmBooking', lang)
      });
    }

    state.step = 'collect_date';
    const prefix = {
      en: `Got it, ${dept.name.en}. `,
      hi: `ठीक है, ${dept.name.hi}। `,
      te: `సరే, ${dept.name.te}. `
    }[lang];
    return buildResponse(state, prefix + getPromptForStep('collect_date', state.draft, lang), {
      status: 'collected_department',
      quickChoices: getLocalizedChoices('dates', lang)
    });
  }

  if (state.step === 'collect_date') {
    const parsedDate = parseAppointmentDate(rawText, lang, referenceDate);
    if (!parsedDate) {
      const msg = {
        en: "I couldn't understand that date. Please say today, tomorrow, or a date like 2 December.",
        hi: 'मैं वह तारीख समझ नहीं पाया। कृपया आज, कल, या कोई तारीख जैसे 2 दिसंबर बोलें।',
        te: 'ఆ తేదీ నాకు అర్థం కాలేదు. దయచేసి ఈరోజు, రేపు, లేదా డిసెంబర్ 2 వంటి తేదీ చెప్పండి.'
      }[lang];
      return buildResponse(state, msg, {
        status: 'invalid_date',
        quickChoices: getLocalizedChoices('dates', lang)
      });
    }

    state.draft.dateIso = parsedDate.dateIso;
    state.draft.dateText = parsedDate.dateText;

    if (state.draft.slotId) {
      state.step = 'review_confirm';
      return buildResponse(state, getPromptForStep('review_confirm', state.draft, lang), {
        status: 'updated_date',
        quickChoices: getLocalizedChoices('confirmBooking', lang)
      });
    }

    state.step = 'select_slot';
    const prefix = {
      en: `Date set to ${parsedDate.dateText}. `,
      hi: `तारीख ${parsedDate.dateText} चुनी गई। `,
      te: `తేదీ ${parsedDate.dateText} గా నమోదైంది. `
    }[lang];
    return buildResponse(state, prefix + getPromptForStep('select_slot', state.draft, lang), {
      status: 'collected_date',
      quickChoices: SAMPLE_SLOTS.map((s) => s.id)
    });
  }

  if (state.step === 'select_slot') {
    const slot = matchSlot(rawText);
    if (!slot) {
      const msg = {
        en: 'Please choose one of the three available sample slots: 10:00 AM, 11:30 AM, or 2:00 PM.',
        hi: 'कृपया उपलब्ध तीन नमूना समय में से एक चुनें: 10:00 AM, 11:30 AM, या 2:00 PM।',
        te: 'దయచేసి అందుబాటులో ఉన్న మూడు నమూనా సమయాలలో ఒకదాన్ని ఎంచుకోండి: 10:00 AM, 11:30 AM, లేదా 2:00 PM.'
      }[lang];
      return buildResponse(state, msg, {
        status: 'invalid_slot',
        quickChoices: SAMPLE_SLOTS.map((s) => s.id)
      });
    }

    state.draft.slotId = slot.id;
    state.step = 'review_confirm';
    return buildResponse(state, getPromptForStep('review_confirm', state.draft, lang), {
      status: 'collected_slot',
      quickChoices: getLocalizedChoices('confirmBooking', lang)
    });
  }

  if (state.step === 'review_confirm') {
    // Allow direct field change request like "change date" or "change date to 5 December"
    const directField = detectFieldToEdit(rawText);
    if (directField) {
      const inlineMatch = rawText.match(/\b(?:to|as|is)\s+(.+)$/i);
      const inlineValue = inlineMatch ? cleanText(inlineMatch[1]) : null;
      if (inlineValue) {
        if (directField === 'name') {
          const updatedName = extractPatientName(inlineValue);
          if (updatedName) {
            state.draft.patientName = updatedName;
            return buildResponse(state, getPromptForStep('review_confirm', state.draft, lang), {
              status: 'updated_name',
              quickChoices: getLocalizedChoices('confirmBooking', lang)
            });
          }
        } else if (directField === 'department') {
          const updatedDept = matchDepartment(inlineValue);
          if (updatedDept) {
            state.draft.departmentId = updatedDept.id;
            return buildResponse(state, getPromptForStep('review_confirm', state.draft, lang), {
              status: 'updated_department',
              quickChoices: getLocalizedChoices('confirmBooking', lang)
            });
          }
        } else if (directField === 'date') {
          const updatedDate = parseAppointmentDate(inlineValue, lang, referenceDate);
          if (updatedDate) {
            state.draft.dateIso = updatedDate.dateIso;
            state.draft.dateText = updatedDate.dateText;
            return buildResponse(state, getPromptForStep('review_confirm', state.draft, lang), {
              status: 'updated_date',
              quickChoices: getLocalizedChoices('confirmBooking', lang)
            });
          }
        } else if (directField === 'slot') {
          const updatedSlot = matchSlot(inlineValue);
          if (updatedSlot) {
            state.draft.slotId = updatedSlot.id;
            return buildResponse(state, getPromptForStep('review_confirm', state.draft, lang), {
              status: 'updated_slot',
              quickChoices: getLocalizedChoices('confirmBooking', lang)
            });
          }
        }
      }

      const fieldStepMap = {
        name: 'collect_name',
        department: 'collect_department',
        date: 'collect_date',
        slot: 'select_slot'
      };
      state.step = fieldStepMap[directField];
      return buildResponse(state, getPromptForStep(state.step, state.draft, lang), {
        status: 'editing',
        quickChoices: state.step === 'select_slot' ? SAMPLE_SLOTS.map((s) => s.id) : null
      });
    }

    if (detectAffirmative(rawText)) {
      const dept = getDepartmentById(state.draft.departmentId);
      const booking = {
        referenceNumber: formatDemoReference(state.draft.patientName || ''),
        isDemoBooking: true,
        demoLabel: 'DEMO BOOKING — Temporary Browser Session Only',
        hospitalName: SAMPLE_HOSPITAL.name[lang],
        patientName: state.draft.patientName,
        departmentId: state.draft.departmentId,
        departmentName: dept ? dept.name[lang] : '',
        departmentFloor: dept ? dept.floor[lang] : '',
        doctorName: dept ? dept.doctorName : '',
        dateText: state.draft.dateText,
        dateIso: state.draft.dateIso,
        slotId: state.draft.slotId,
        simulatedReminder: {
          isSimulated: true,
          timing: '2 hours before sample slot',
          message: {
            en: `SIMULATED REMINDER (Demo Only): Dear ${state.draft.patientName}, remember your demo ${dept ? dept.shortName.en : ''} visit on ${state.draft.dateText} at ${state.draft.slotId} (${dept ? dept.floor.en : ''}). No real SMS or hospital notification is sent.`,
            hi: `नकली रिमाइंडर (केवल डेमो): ${state.draft.patientName}, आपकी डेमो ${dept ? dept.shortName.hi : ''} विज़िट ${state.draft.dateText} को ${state.draft.slotId} पर है। कोई वास्तविक संदेश नहीं भेजा गया है।`,
            te: `నమూనా రిమైండర్ (డెమో మాత్రమే): ${state.draft.patientName}, మీ డెమో ${dept ? dept.shortName.te : ''} అపాయింట్‌మెంట్ ${state.draft.dateText} న ${state.draft.slotId} కు ఉంది. అసలు SMS లేదా నోటిఫికేషన్ పంపబడదు.`
          }[lang]
        }
      };
      state.lastBooking = booking;
      state.step = 'booked';

      const successMsg = {
        en: `Your appointment has been successfully booked. Your demo booking reference is ${booking.referenceNumber}. This is a demo booking only, and a simulated reminder is shown below.`,
        hi: `आपका अपॉइंटमेंट सफलतापूर्वक बुक हो गया है। आपका डेमो बुकिंग संदर्भ नंबर ${booking.referenceNumber} है। यह केवल डेमो बुकिंग है, और नीचे एक नकली रिमाइंडर दिखाया गया है।`,
        te: `మీ అపాయింట్‌మెంట్ విజయవంతంగా బుక్ చేయబడింది. మీ డెమో బుకింగ్ రిఫరెన్స్ నంబర్ ${booking.referenceNumber}. ఇది డెమో బుకింగ్ మాత్రమే, మరియు క్రింద నమూనా రిమైండర్ చూపబడింది.`
      }[lang];
      return buildResponse(state, successMsg, {
        status: 'booked',
        booking
      });
    }

    if (detectNegative(rawText)) {
      state.step = 'choose_edit_field';
      return buildResponse(state, getPromptForStep('choose_edit_field', state.draft, lang), {
        status: 'choose_edit_field',
        quickChoices: getLocalizedChoices('editFields', lang)
      });
    }

    const clarifyConfirm = {
      en: 'Please say yes to confirm this demo appointment, or say no if you want to change any detail.',
      hi: 'कृपया इस डेमो अपॉइंटमेंट की पुष्टि के लिए हाँ बोलें, या कोई विवरण बदलने के लिए नहीं कहें।',
      te: 'దయచేసి ఈ డెమో అపాయింట్‌మెంట్‌ను నిర్ధారించడానికి అవును అని చెప్పండి, లేదా వివరాలు మార్చాలంటే కాదు అనండి.'
    }[lang];
    return buildResponse(state, clarifyConfirm, {
      status: 'clarify_confirm',
      quickChoices: getLocalizedChoices('confirmBooking', lang)
    });
  }

  if (state.step === 'choose_edit_field') {
    const field = detectFieldToEdit(rawText);
    if (!field) {
      const msg = {
        en: 'Please say which detail to change: Name, Department, Date, or Time.',
        hi: 'कृपया बताएं कौन-सा विवरण बदलना है: नाम, विभाग, तारीख, या समय।',
        te: 'దయచేసి ఏ వివరాన్ని మార్చాలో చెప్పండి: పేరు, విభాగం, తేదీ, లేదా సమయం.'
      }[lang];
      return buildResponse(state, msg, {
        status: 'clarify_edit_field',
        quickChoices: getLocalizedChoices('editFields', lang)
      });
    }
    const stepMap = {
      name: 'collect_name',
      department: 'collect_department',
      date: 'collect_date',
      slot: 'select_slot'
    };
    state.step = stepMap[field];
    return buildResponse(state, getPromptForStep(state.step, state.draft, lang), {
      status: 'editing',
      quickChoices: state.step === 'select_slot' ? SAMPLE_SLOTS.map((s) => s.id) : null
    });
  }

  return buildResponse(state, getWelcomePrompt(lang), { status: 'ok' });
}

module.exports = {
  createInitialState,
  processTurn,
  getWelcomePrompt,
  extractPatientName,
  parseAppointmentDate,
  matchDepartment,
  matchSlot,
  normalizeLanguage
};
