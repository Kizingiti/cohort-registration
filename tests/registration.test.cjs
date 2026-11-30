const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const html = readFileSync(require('node:path').join(__dirname, '../index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function page(copy, clipboard) {
  const nodes = new Map();
  function element() {
    return { style: {}, classList: { toggle() {} }, addEventListener() {}, focus() {}, select() {}, remove() {}, click() {} };
  }
  function byId(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  const timers = new Map();
  let id = 0;
  const ctx = {
    document: { getElementById: byId, querySelectorAll: () => [], createElement: element,
      body: { appendChild() {}, removeChild() {} }, execCommand: copy },
    navigator: { clipboard }, window: { scrollTo() {} },
    setTimeout(fn) { timers.set(++id, fn); return id; },
    clearTimeout(key) { timers.delete(key); },
  };
  vm.runInNewContext(script, ctx);
  return { ctx, byId, timers };
}

test('legacy copy reports failure, exception and success accurately', () => {
  for (const [copy, label] of [[() => false, 'Copy manually'], [() => { throw Error(); }, 'Copy manually'], [() => true, 'Copied']]) {
    const { ctx, byId, timers } = page(copy);
    const btn = byId('copy');
    ctx.copyVal('123', btn);
    ctx.copyVal('123', btn);
    assert.equal(btn.textContent, label);
    assert.equal(timers.size, 1);
    [...timers.values()][0]();
    assert.equal(btn.textContent, 'Copy');
  }
});

test('clipboard rejection falls back to honest manual-copy feedback', async () => {
  const { ctx, byId } = page(() => false, { writeText: async () => { throw Error(); } });
  ctx.copyVal('123', byId('copy'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(byId('copy').textContent, 'Copy manually');
});

test('registration handoff keeps the reviewed details in the encoded message', () => {
  const { ctx, byId } = page();
  byId('name').value = 'Test & Example';
  byId('phone').value = '0712 345 678';
  byId('email').value = 'test@example.invalid';
  ctx.goToPayment();
  byId('code').value = 'abc1234567';
  ctx.goToConfirm();
  assert.match(byId('summary').innerHTML, /Test &amp; Example/);
  ctx.sendToWhatsapp();
  const url = new URL(byId('waLink').href);
  assert.equal(url.hostname, 'wa.me');
  assert.equal(url.searchParams.get('text'), byId('fallbackText').textContent);
  assert.match(byId('fallbackText').textContent, /ABC1234567/);
});
