/**
 * Sample fictional hospital directory, department locations, doctor timings,
 * and appointment slots for the Aarogya Voice demonstration prototype.
 *
 * All data here is purely fictional sample data. Real hospital schedules,
 * room numbers, and appointment availability must be confirmed with the hospital.
 */

const SAMPLE_HOSPITAL = {
  name: {
    en: 'Aarogya Seva Sample Community Hospital',
    hi: 'आरोग्य सेवा सैंपल सामुदायिक अस्पताल',
    te: 'ఆరోగ్య సేవ నమూనా కమ్యూనిటీ హాస్పిటల్'
  },
  isSampleDemo: true,
  disclaimer: {
    en: 'Sample demo data only. Actual hospital timings, doctor arrival times, and slots must be confirmed with the hospital.',
    hi: 'यह केवल डेमो जानकारी है। वास्तविक समय, डॉक्टर के आने का समय और स्लॉट अस्पताल से पुष्टि करें।',
    te: 'ఇది నమూనా డెమో సమాచారం మాత్రమే. అసలు సమయాలు, డాక్టర్ వచ్చే సమయం మరియు స్లాట్‌లను ఆసుపత్రిలో నిర్ధారించుకోండి.'
  },
  timings: {
    opdHours: '8:00 AM – 4:00 PM (Monday to Saturday)',
    registrationHours: '7:30 AM – 4:00 PM',
    emergencyInfo: '24 Hours (Emergency Desk, Ground Floor Gate 2)',
    spoken: {
      en: 'Sample OPD hospital timings are 8:00 AM to 4:00 PM, Monday to Saturday. Registration opens at 7:30 AM. Please note these are sample timings and must be confirmed with the hospital.',
      hi: 'नमूना ओपीडी अस्पताल समय सोमवार से शनिवार सुबह 8:00 बजे से शाम 4:00 बजे तक है। पंजीकरण सुबह 7:30 बजे खुलता है। कृपया वास्तविक समय अस्पताल से पुष्टि करें।',
      te: 'నమూనా ఓపీడీ ఆసుపత్రి సమయాలు సోమవారం నుండి శనివారం వరకు ఉదయం 8:00 నుండి సాయంత్రం 4:00 వరకు ఉంటాయి. రిజిస్ట్రేషన్ ఉదయం 7:30 కి ప్రారంభమవుతుంది. దయచేసి అసలు సమయాలను ఆసుపత్రిలో నిర్ధారించుకోండి.'
    }
  }
};

const SAMPLE_SLOTS = [
  {
    id: '10:00 AM',
    label: { en: '10:00 AM', hi: 'सुबह 10:00 बजे (10:00 AM)', te: 'ఉదయం 10:00 గంటలకు (10:00 AM)' },
    keywords: ['10', '10 00', '10:00', 'ten', 'morning ten', '10 am', 'das', 'दस', 'పది', 'padi']
  },
  {
    id: '11:30 AM',
    label: { en: '11:30 AM', hi: 'सुबह 11:30 बजे (11:30 AM)', te: 'ఉదయం 11:30 గంటలకు (11:30 AM)' },
    keywords: ['11:30', '11 30', 'eleven thirty', '1130', 'eleven', 'gyarah', 'साढ़े ग्यारह', 'ग्यारह तीस', 'పదకొండు', 'padakondu']
  },
  {
    id: '2:00 PM',
    label: { en: '2:00 PM', hi: 'दोपहर 2:00 बजे (2:00 PM)', te: 'మధ్యాహ్నం 2:00 గంటలకు (2:00 PM)' },
    keywords: ['2', '2 00', '2:00', 'two', '2 pm', 'afternoon', 'do baje', 'दो', 'రెండు', 'rendu', 'madhyahnam']
  }
];

const DEPARTMENTS = [
  {
    id: 'general_medicine',
    name: {
      en: 'General Medicine (General Physician)',
      hi: 'जनरल मेडिसिन (सामान्य चिकित्सक)',
      te: 'జనరల్ మెడిసిన్ (జనరల్ ఫిజీషియన్)'
    },
    shortName: {
      en: 'General Physician',
      hi: 'सामान्य चिकित्सक',
      te: 'జనరల్ ఫిజీషియన్'
    },
    floor: {
      en: 'Ground Floor, Block A, Room 104',
      hi: 'भूतल (ग्राउंड फ्लोर), ब्लॉक A, कमरा 104',
      te: 'గ్రౌండ్ ఫ్లోర్, బ్లాక్ A, గది 104'
    },
    directions: {
      en: 'Enter through Main Gate 1, walk straight past the Registration Desk. Room 104 is on your left.',
      hi: 'मुख्य गेट 1 से अंदर आएं और पंजीकरण डेस्क से सीधे आगे बढ़ें। कमरा 104 बाईं ओर है।',
      te: 'మెయిన్ గేట్ 1 ద్వారా లోపలికి వచ్చి రిజిస్ట్రేషన్ డెస్క్ దాటి నేరుగా నడవండి. గది 104 ఎడమ వైపున ఉంటుంది.'
    },
    doctorName: 'Dr. Kavita Rao (Sample)',
    doctorArrival: '9:30 AM',
    doctorHours: '9:30 AM – 2:30 PM',
    keywords: [
      'general physician', 'general medicine', 'general doctor', 'physician', 'gp', 'general',
      'सामान्य', 'जनरल फिजिशियन', 'जनरल मेडिसिन', 'फिजिशियन', 'बुखार डॉक्टर',
      'జనరల్ ఫిజీషియన్', 'జనరల్ మెడిసిన్', 'సాధారణ వైద్యుడు', 'జ్వరం డాక్టర్', 'general checkup'
    ]
  },
  {
    id: 'cardiology',
    name: {
      en: 'Cardiology',
      hi: 'हृदय रोग विभाग (कार्डियोलॉजी)',
      te: 'కార్డియాలజీ (గుండె విభాగం)'
    },
    shortName: {
      en: 'Cardiology',
      hi: 'कार्डियोलॉजी',
      te: 'కార్డియాలజీ'
    },
    floor: {
      en: 'First Floor, Block B, Room 208',
      hi: 'पहली मंजिल, ब्लॉक B, कमरा 208',
      te: 'మొదటి అంతస్తు, బ్లాక్ B, గది 208'
    },
    directions: {
      en: 'Take the central lift or ramp near the Pharmacy to the First Floor. Turn right into Block B; Room 208 is clearly marked in blue.',
      hi: 'फार्मेसी के पास वाली लिफ्ट या रैंप से पहली मंजिल पर जाएं। ब्लॉक B में दाईं ओर मुड़ें; कमरा 208 नीले बोर्ड से चिह्नित है।',
      te: 'ఫార్మసీ దగ్గర ఉన్న లిఫ్ట్ లేదా ర్యాంప్ ద్వారా మొదటి అంతస్తుకు వెళ్ళండి. బ్లాక్ B లోకి కుడివైపు తిరగండి; గది 208 నీలం బోర్డుతో ఉంటుంది.'
    },
    doctorName: 'Dr. Arjun Reddy (Sample)',
    doctorArrival: '10:00 AM',
    doctorHours: '10:00 AM – 2:00 PM',
    keywords: [
      'cardiology', 'cardiologist', 'heart', 'dil', 'gunde', 'cardiac',
      'कार्डियोलॉजी', 'हृदय', 'दिल', 'హార్ట్', 'కార్డియాలజీ', 'గుండె'
    ]
  },
  {
    id: 'pediatrics',
    name: {
      en: 'Pediatrics (Children Care)',
      hi: 'बाल रोग विभाग (पीडियाट्रिक्स)',
      te: 'పీడియాట్రిక్స్ (పిల్లల విభాగం)'
    },
    shortName: {
      en: 'Pediatrics',
      hi: 'बाल रोग (पीडियाट्रिक्स)',
      te: 'పిల్లల విభాగం (పీడియాట్రిక్స్)'
    },
    floor: {
      en: 'Ground Floor, Block B, Room 112',
      hi: 'भूतल, ब्लॉक B, कमरा 112',
      te: 'గ్రౌండ్ ఫ్లోర్, బ్లాక్ B, గది 112'
    },
    directions: {
      en: 'From the Main Lobby, turn right toward the Waiting Courtyard. Pediatrics Room 112 is next to the drinking water station.',
      hi: 'मुख्य लॉबी से प्रतीक्षा आंगन की ओर दाईं ओर मुड़ें। पीडियाट्रिक्स कमरा 112 पीने के पानी के स्टेशन के पास है।',
      te: 'మెయిన్ లాబీ నుండి వెయిటింగ్ కోర్ట్‌యార్డ్ వైపు కుడివైపు తిరగండి. పీడియాట్రిక్స్ గది 112 తాగునీటి కేంద్రం పక్కనే ఉంటుంది.'
    },
    doctorName: 'Dr. Meena Sharma (Sample)',
    doctorArrival: '9:00 AM',
    doctorHours: '9:00 AM – 1:30 PM',
    keywords: [
      'pediatrics', 'paediatrics', 'pediatrician', 'child', 'children', 'baby', 'kids',
      'bachon', 'bacchon', 'बाल रोग', 'बच्चों', 'पीडियाट्रिक्स', 'పిల్లల', 'చిన్నపిల్లల', 'పీడియాట్రిక్స్', 'pillalu'
    ]
  },
  {
    id: 'orthopedics',
    name: {
      en: 'Orthopedics (Bone & Joint)',
      hi: 'हड्डी एवं जोड़ विभाग (ऑर्थोपेडिक्स)',
      te: 'ఆర్థోపెడిక్స్ (ఎముకలు & కీళ్ల విభాగం)'
    },
    shortName: {
      en: 'Orthopedics',
      hi: 'ऑर्थोपेडिक्स',
      te: 'ఆర్థోపెడిక్స్'
    },
    floor: {
      en: 'First Floor, Block A, Room 202',
      hi: 'पहली मंजिल, ब्लॉक A, कमरा 202',
      te: 'మొదటి అంతస్తు, బ్లాక్ A, గది 202'
    },
    directions: {
      en: 'Use the Block A ramp or lift near the main entrance to reach the First Floor. Room 202 is opposite the X-Ray room.',
      hi: 'मुख्य प्रवेश द्वार के पास ब्लॉक A रैंप या लिफ्ट से पहली मंजिल पर जाएं। कमरा 202 एक्स-रे रूम के सामने है।',
      te: 'మెయిన్ ఎంట్రన్స్ దగ్గర ఉన్న బ్లాక్ A ర్యాంప్ లేదా లిఫ్ట్ ద్వారా మొదటి అంతస్తుకు వెళ్ళండి. గది 202 ఎక్స్-రే గది ఎదురుగా ఉంటుంది.'
    },
    doctorName: 'Dr. Suresh Nair (Sample)',
    doctorArrival: '10:00 AM',
    doctorHours: '10:00 AM – 3:00 PM',
    keywords: [
      'orthopedics', 'orthopaedics', 'ortho', 'bone', 'joint', 'knee', 'haddi', 'emuka',
      'ऑर्थोपेडिक्स', 'हड्डी', 'जोड़', 'ఆర్థోపెడిక్స్', 'ఎముక', 'కీళ్ల'
    ]
  },
  {
    id: 'gynecology',
    name: {
      en: 'Gynecology & Women Care',
      hi: 'स्त्री रोग विभाग (गायनेकोलॉजी)',
      te: 'గైనకాలజీ (మహిళా విభాగం)'
    },
    shortName: {
      en: 'Gynecology',
      hi: 'स्त्री रोग (गायनेकोलॉजी)',
      te: 'గైనకాలజీ'
    },
    floor: {
      en: 'Second Floor, Block C, Room 305',
      hi: 'दूसरी मंजिल, ब्लॉक C, कमरा 305',
      te: 'రెండవ అంతస్తు, బ్లాక్ C, గది 305'
    },
    directions: {
      en: 'Take Lift 2 in the Women Care Wing to the Second Floor. Room 305 is straight ahead.',
      hi: 'वूमेन केयर विंग में लिफ्ट 2 से दूसरी मंजिल पर जाएं। कमरा 305 सीधे आगे है।',
      te: 'మహిళా విభాగంలోని లిఫ్ట్ 2 ద్వారా రెండవ అంతస్తుకు వెళ్ళండి. గది 305 నేరుగా ముందుంటుంది.'
    },
    doctorName: 'Dr. Priya Deshmukh (Sample)',
    doctorArrival: '9:30 AM',
    doctorHours: '9:30 AM – 2:30 PM',
    keywords: [
      'gynecology', 'gynaecology', 'gynec', 'women', 'maternity', 'mahila', 'stri rog',
      'स्त्री रोग', 'महिला', 'गायनेकोलॉजी', 'గైనకాలజీ', 'మహిళా'
    ]
  }
];

const FACILITIES = [
  {
    id: 'pharmacy',
    name: { en: 'Sample Pharmacy', hi: 'सैंपल फार्मेसी (दवाखाना)', te: 'నమూనా ఫార్మసీ (మందుల దుకాణం)' },
    floor: { en: 'Ground Floor, Main Lobby, Counter 3', hi: 'भूतल, मुख्य लॉबी, काउंटर 3', te: 'గ్రౌండ్ ఫ్లోర్, మెయిన్ లాబీ, కౌంటర్ 3' },
    directions: {
      en: 'Located beside the central lift in the Ground Floor Main Lobby.',
      hi: 'भूतल की मुख्य लॉबी में केंद्रीय लिफ्ट के बगल में स्थित है।',
      te: 'గ్రౌండ్ ఫ్లోర్ మెయిన్ లాబీలో సెంట్రల్ లిఫ్ట్ పక్కన ఉంటుంది.'
    },
    keywords: ['pharmacy', 'medicine counter', 'medical shop', 'दवाई', 'फार्मेसी', 'మందులు', 'ఫార్మసీ']
  },
  {
    id: 'reception',
    name: { en: 'Registration & Help Desk', hi: 'पंजीकरण एवं सहायता डेस्क', te: 'రిజిస్ట్రేషన్ & సహాయ డెస్క్' },
    floor: { en: 'Ground Floor, Main Entrance, Desk 1', hi: 'भूतल, मुख्य प्रवेश द्वार, डेस्क 1', te: 'గ్రౌండ్ ఫ్లోర్, మెయిన్ ఎంట్రన్స్, డెస్క్ 1' },
    directions: {
      en: 'Right inside Main Gate 1 at the front of the lobby.',
      hi: 'मुख्य गेट 1 से अंदर आते ही लॉबी के सामने है।',
      te: 'మెయిన్ గేట్ 1 లోపలికి రాగానే లాబీ ముందు భాగంలో ఉంటుంది.'
    },
    keywords: ['reception', 'registration', 'help desk', 'counter', 'पंजीकरण', 'रिसेप्शन', 'రిసెప్షన్', 'రిజిస్ట్రేషన్']
  }
];

module.exports = {
  SAMPLE_HOSPITAL,
  SAMPLE_SLOTS,
  DEPARTMENTS,
  FACILITIES
};
