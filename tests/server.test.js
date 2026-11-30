const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server');

test('HTTP server serves main screen, health, hospital info, and full booking walkthrough', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Main screen HTML
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const html = await homeRes.text();
    assert.match(html, /Aarogya Voice/);
    assert.match(html, /Welcome to Aarogya Voice\. How can I help you today\?/);

    // 2. Health endpoint
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.requiresApiKey, false);

    // 3. Hospital info endpoint
    const infoRes = await fetch(`${baseUrl}/api/hospital-info`);
    assert.equal(infoRes.status, 200);
    const info = await infoRes.json();
    assert.equal(info.slots.length, 3);
    assert.equal(info.hospital.isSampleDemo, true);

    // 4. Full assistant API flow
    const initRes = await fetch(`${baseUrl}/api/assistant/init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'en' })
    });
    let { state } = await initRes.json();

    const stepInputs = [
      { text: 'I want to book an appointment with a general physician.' },
      { text: 'Meera Nair' },
      { text: 'Yes' },
      { text: 'Tomorrow' },
      { text: '10:00 AM' },
      { text: 'Yes' }
    ];

    let lastBody = null;
    for (const payload of stepInputs) {
      const turnRes = await fetch(`${baseUrl}/api/assistant/turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state, ...payload })
      });
      assert.equal(turnRes.status, 200);
      lastBody = await turnRes.json();
      state = lastBody.state;
    }

    assert.equal(lastBody.status, 'booked');
    assert.equal(lastBody.booking.patientName, 'Meera Nair');
    assert.equal(lastBody.booking.slotId, '10:00 AM');
    assert.equal(lastBody.booking.isDemoBooking, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
