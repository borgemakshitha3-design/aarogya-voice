const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createServer } = require('../server');

class FakeElement {
  constructor(tag, id = '') {
    this.tagName = tag;
    this.id = id;
    this.textContent = '';
    this.value = '';
    this.dataset = {};
    this.attrs = {};
    this.listeners = {};
    this.children = [];
    this._innerHTML = '';
    this.className = '';
    const classes = new Set();
    this.classList = {
      add: (...c) => c.forEach((x) => classes.add(x)),
      remove: (...c) => c.forEach((x) => classes.delete(x)),
      toggle: (x, force) => {
        if (force === undefined) {
          if (classes.has(x)) classes.delete(x);
          else classes.add(x);
        } else if (force) {
          classes.add(x);
        } else {
          classes.delete(x);
        }
      },
      contains: (x) => classes.has(x)
    };
  }

  setAttribute(k, v) {
    this.attrs[k] = v;
  }

  addEventListener(ev, fn) {
    if (!this.listeners[ev]) this.listeners[ev] = [];
    this.listeners[ev].push(fn);
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

  set innerHTML(v) {
    this._innerHTML = v;
    if (v === '') this.children = [];
  }

  get innerHTML() {
    return this._innerHTML;
  }

  focus() {}

  async trigger(ev, eventObj = { preventDefault() {} }) {
    for (const fn of this.listeners[ev] || []) {
      await fn(eventObj);
    }
  }
}

test('Full typed UI booking renders exact patient name and chosen date on confirmation card', async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const html = fs.readFileSync('public/index.html', 'utf8');
    const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    const byId = new Map();
    for (const id of ids) byId.set(id, new FakeElement('div', id));
    byId.get('booking-confirm-card').classList.add('hidden');

    const langBtns = ['en', 'hi', 'te'].map((l) => {
      const e = new FakeElement('button');
      e.dataset.lang = l;
      return e;
    });
    const editBtns = ['name', 'department', 'date', 'slot'].map((k) => {
      const e = new FakeElement('button');
      e.dataset.edit = k;
      return e;
    });

    const doc = {
      getElementById: (id) => byId.get(id) || new FakeElement('div', id),
      createElement: (tag) => new FakeElement(tag),
      querySelector: (sel) => {
        const m = sel.match(/\.edit-btn\[data-edit="([^"]+)"\]/);
        return m ? editBtns.find((b) => b.dataset.edit === m[1]) : null;
      },
      querySelectorAll: (sel) => (sel === '.lang-btn' ? langBtns : sel === '.edit-btn' ? editBtns : [])
    };

    const win = {
      document: doc,
      fetch: (url, opts) => fetch(baseUrl + url, opts),
      setTimeout,
      clearTimeout
    };
    win.window = win;
    const ctx = vm.createContext({ ...win, console });

    vm.runInContext(fs.readFileSync('public/i18n.js', 'utf8'), ctx);
    vm.runInContext(fs.readFileSync('public/speech.js', 'utf8'), ctx);
    vm.runInContext(fs.readFileSync('public/app.js', 'utf8'), ctx);

    await new Promise((r) => setTimeout(r, 150));

    const input = byId.get('text-input');
    const form = byId.get('text-fallback-form');
    const submitTyped = async (txt) => {
      input.value = txt;
      await form.trigger('submit', { preventDefault() {} });
      await new Promise((r) => setTimeout(r, 50));
    };

    await submitTyped('I want to book an appointment with a general physician.');
    await submitTyped('Name: Priya Sharma');
    await submitTyped('Yes');
    await submitTyped('5 December 2026');
    await submitTyped('11:30 AM');
    await submitTyped('Yes');

    const cardHidden = byId.get('booking-confirm-card').classList.contains('hidden');
    const details = byId.get('confirmed-details').children.map((c) => c.textContent);

    assert.equal(cardHidden, false);
    assert.match(byId.get('confirm-card-badge').textContent, /DEMO BOOKING/);
    assert.match(byId.get('booking-ref').textContent, /^DEMO-AV-/);
    assert.equal(byId.get('val-name').textContent, 'Priya Sharma');
    assert.match(byId.get('val-date').textContent, /5 December 2026/);
    assert.equal(byId.get('val-slot').textContent, '11:30 AM');
    assert.ok(details.includes('Priya Sharma'));
    assert.ok(details.some((d) => /5 December 2026/.test(d)));
    assert.ok(details.includes('11:30 AM'));
    assert.match(byId.get('reminder-text').textContent, /Priya Sharma/);
    assert.match(byId.get('reminder-text').textContent, /5 December 2026/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
