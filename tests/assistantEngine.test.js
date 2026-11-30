const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createInitialState,
  processTurn,
  getWelcomePrompt,
  parseAppointmentDate
} = require('../src/assistantEngine');

const REF_DATE = new Date(2026, 10, 29); // 29 Nov 2026

test('Welcome prompt matches required English wording', () => {
  assert.equal(
    getWelcomePrompt('en'),
    'Welcome to Aarogya Voice. How can I help you today?'
  );
});

test('Complete 8-step appointment booking flow in English', () => {
  let state = createInitialState('en');

  // Step 2: Request booking
  let res = processTurn(state, {
    text: 'I want to book an appointment with a general physician.',
    referenceDate: REF_DATE
  });
  state = res.state;
  assert.match(res.reply, /^Sure! I can help you book an appointment\./);
  assert.equal(state.step, 'collect_name');
  assert.equal(state.draft.suggestedDepartmentId, 'general_medicine');

  // Step 3a: Name
  res = processTurn(state, { text: 'My name is Lakshmi Devi', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.draft.patientName, 'Lakshmi Devi');
  assert.equal(state.step, 'collect_department');

  // Step 3b: Confirm suggested department
  res = processTurn(state, { text: 'Yes', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.draft.departmentId, 'general_medicine');
  assert.equal(state.step, 'collect_date');

  // Step 3c: Preferred date
  res = processTurn(state, { text: 'Tomorrow', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.draft.dateIso, '2026-11-30');
  assert.equal(state.step, 'select_slot');
  assert.match(res.reply, /10:00 AM, 11:30 AM, and 2:00 PM/);

  // Step 4: Choose slot
  res = processTurn(state, { text: '11:30 AM', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.draft.slotId, '11:30 AM');
  assert.equal(state.step, 'review_confirm');
  assert.match(res.reply, /Would you like me to confirm this appointment\?/);

  // Step 5 & 6: Confirm and generate DEMO booking + simulated reminder
  res = processTurn(state, { text: 'Yes', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.step, 'booked');
  assert.match(res.reply, /Your appointment has been successfully booked\./);
  assert.ok(res.booking);
  assert.equal(res.booking.isDemoBooking, true);
  assert.match(res.booking.referenceNumber, /^DEMO-AV-/);
  assert.equal(res.booking.simulatedReminder.isSimulated, true);
});

test('Detail correction before confirmation updates only the chosen field', () => {
  let state = createInitialState('en');
  state = processTurn(state, { text: 'Book an appointment', referenceDate: REF_DATE }).state;
  state = processTurn(state, { text: 'Ramesh Babu', referenceDate: REF_DATE }).state;
  state = processTurn(state, { text: 'Cardiology', referenceDate: REF_DATE }).state;
  state = processTurn(state, { text: 'Today', referenceDate: REF_DATE }).state;
  let res = processTurn(state, { text: '10:00 AM', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.step, 'review_confirm');

  // User says No at review
  res = processTurn(state, { text: 'No', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.step, 'choose_edit_field');

  // User chooses to change time slot
  res = processTurn(state, { text: 'Time', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.step, 'select_slot');

  // User selects 2:00 PM -> goes straight back to review_confirm
  res = processTurn(state, { text: '2 PM', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.draft.slotId, '2:00 PM');
  assert.equal(state.step, 'review_confirm');
  assert.equal(state.draft.patientName, 'Ramesh Babu');
  assert.equal(state.draft.departmentId, 'cardiology');
});

test('Cancel clears temporary state and returns to welcome', () => {
  let state = createInitialState('en');
  state = processTurn(state, { text: 'Book appointment', referenceDate: REF_DATE }).state;
  state = processTurn(state, { text: 'Sita', referenceDate: REF_DATE }).state;

  const res = processTurn(state, { signal: 'cancel', referenceDate: REF_DATE });
  assert.equal(res.status, 'cancelled');
  assert.equal(res.state.step, 'welcome');
  assert.equal(res.state.draft.patientName, null);
});

test('Answers sample hospital questions cleanly', () => {
  const base = createInitialState('en');

  const loc = processTurn(base, { text: 'Where is the cardiology department?' });
  assert.match(loc.reply, /First Floor, Block B, Room 208/);
  assert.equal(loc.infoCard.type, 'directions');

  const timings = processTurn(base, { text: 'What are the hospital timings?' });
  assert.match(timings.reply, /8:00 AM to 4:00 PM/);
  assert.equal(timings.infoCard.type, 'hospital_timings');

  const doc = processTurn(base, { text: 'What time does the doctor arrive?' });
  assert.match(doc.reply, /General Physician: 9:30 AM/);
  assert.equal(doc.infoCard.type, 'doctor_timings');
});

test('Handles difficult situations: misheard, noise, no response, medical advice guard', () => {
  let state = createInitialState('en');
  state = processTurn(state, { text: 'Book appointment' }).state;
  state = processTurn(state, { text: 'Anita' }).state;

  // Low confidence triggers confirmation
  let res = processTurn(state, {
    text: 'cardiology',
    confidence: 0.45,
    signal: 'speech',
    referenceDate: REF_DATE
  });
  state = res.state;
  assert.equal(res.status, 'confirm_heard');
  assert.match(res.reply, /Did I understand correctly\?/);

  // Confirming "Yes" replays the heard input
  res = processTurn(state, { text: 'Yes', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.draft.departmentId, 'cardiology');
  assert.equal(state.step, 'collect_date');

  // Background noise
  const noiseRes = processTurn(state, { text: '', signal: 'noise' });
  assert.equal(noiseRes.status, 'noise');
  assert.match(noiseRes.reply, /background noise/i);

  // No response
  const silentRes = processTurn(state, { text: '', signal: 'no_response' });
  assert.equal(silentRes.status, 'no_response');
  assert.match(silentRes.reply, /Take your time/i);

  // Medical advice guardrail
  const guardRes = processTurn(state, { text: 'I have chest pain, which tablet should I take?' });
  assert.equal(guardRes.status, 'safety_guard');
  assert.match(guardRes.reply, /cannot provide medical advice/i);
});

test('Supports Telugu and Hindi mixed-language inputs', () => {
  // Telugu
  let teState = createInitialState('te');
  let res = processTurn(teState, { text: 'నాకు జనరల్ ఫిజీషియన్ అపాయింట్‌మెంట్ కావాలి', referenceDate: REF_DATE });
  teState = res.state;
  assert.equal(teState.step, 'collect_name');
  res = processTurn(teState, { text: 'నా పేరు శ్రీనివాస్', referenceDate: REF_DATE });
  assert.equal(res.state.draft.patientName, 'శ్రీనివాస్');

  // Hindi
  let hiState = createInitialState('hi');
  res = processTurn(hiState, { text: 'मुझे कार्डियोलॉजी अपॉइंटमेंट बुक करना है', referenceDate: REF_DATE });
  hiState = res.state;
  assert.equal(hiState.step, 'collect_name');
  res = processTurn(hiState, { text: 'मेरा नाम अमित है', referenceDate: REF_DATE });
  assert.equal(res.state.draft.patientName, 'अमित');

  // Hinglish / Tenglish dates
  assert.equal(parseAppointmentDate('repu', 'te', REF_DATE).dateIso, '2026-11-30');
  assert.equal(parseAppointmentDate('kal', 'hi', REF_DATE).dateIso, '2026-11-30');
});

test('Captures various typed patient names and date formats accurately and supports name editing', () => {
  let state = createInitialState('en');
  state = processTurn(state, { text: 'I want to book an appointment', referenceDate: REF_DATE }).state;

  // Name with prefix "Name: "
  let res = processTurn(state, { text: 'Name: Ananya Reddy', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.draft.patientName, 'Ananya Reddy');

  res = processTurn(state, { text: 'Cardiology', referenceDate: REF_DATE });
  state = res.state;

  // Date in YYYY/MM/DD and dot/hyphen/comma formats
  assert.equal(parseAppointmentDate('2026/12/05', 'en', REF_DATE).dateIso, '2026-12-05');
  assert.equal(parseAppointmentDate('05.12.2026', 'en', REF_DATE).dateIso, '2026-12-05');
  assert.equal(parseAppointmentDate('Dec. 5, 2026', 'en', REF_DATE).dateIso, '2026-12-05');

  res = processTurn(state, { text: '5 December 2026', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.draft.dateIso, '2026-12-05');

  res = processTurn(state, { text: '2:00 PM', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.step, 'review_confirm');

  // Edit name from review via edit_field -> returns straight to review_confirm
  res = processTurn(state, { signal: 'edit_field', editField: 'name', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.step, 'collect_name');
  res = processTurn(state, { text: 'Priya Nair', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.draft.patientName, 'Priya Nair');
  assert.equal(state.step, 'review_confirm');

  // Inline change date at review_confirm
  res = processTurn(state, { text: 'Change date to 10 December', referenceDate: REF_DATE });
  state = res.state;
  assert.equal(state.draft.dateIso, '2026-12-10');
  assert.equal(state.step, 'review_confirm');

  // Confirm booking and verify exact details
  res = processTurn(state, { text: 'Yes', referenceDate: REF_DATE });
  assert.equal(res.status, 'booked');
  assert.equal(res.booking.patientName, 'Priya Nair');
  assert.equal(res.booking.dateIso, '2026-12-10');
  assert.match(res.booking.dateText, /10 December 2026/);
  assert.equal(res.booking.slotId, '2:00 PM');
});
