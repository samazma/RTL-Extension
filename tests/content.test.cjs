const { test } = require('node:test');
const assert = require('node:assert/strict');
const { S, source, flush, element, contentHarness } = require('./helpers.cjs');
test('unmanaged pages keep original attributes and foreign styles across storage changes', async () => {
  const h = contentHarness(S.validate({ sites: ['other.com'] }));
  const foreign = element('style'); foreign.id = 'rtl-enforcer-styles'; h.doc.head.appendChild(foreign);
  await flush(); h.change({ settings: { newValue: {} } }); await flush();
  assert.deepEqual(h.doc.documentElement.attributes, { dir: 'ltr', style: 'color: red' });
  assert.deepEqual(h.doc.head.children, [foreign]);
});
test('permanent application owns one removable sheet and preserves later page changes', async () => {
  const h = contentHarness(); await flush();
  const sheet = h.doc.head.children[0];
  assert.equal(h.doc.head.children.length, 1);
  assert.match(sheet.textContent, /direction: rtl/);
  h.doc.documentElement.attributes.dir = 'auto';
  h.change({ settings: {} }); await flush();
  assert.equal(h.doc.head.children[0], sheet);
  h.set(S.validate({ sites: [] })); h.change({ sites: {} }); await flush();
  assert.equal(h.doc.head.children.length, 0);
  assert.equal(h.doc.documentElement.attributes.dir, 'auto');
  assert.ok(h.observers.every(observer => !observer.active));
});
test('manual apply uses same sheet; language changes preserve it; global off clears manual state', async () => {
  const h = contentHarness(S.validate({ sites: [] })); await flush();
  let response = await h.send({ action: 'rtl:temporary', enabled: true });
  assert.equal(response.status.temporary, true); assert.equal(response.status.applied, true);
  const sheet = h.doc.head.children[0];
  h.change({ language: {} }); await flush(); assert.equal(h.doc.head.children[0], sheet);
  h.set(S.validate({ sites: ['claude.ai'] })); h.change({ sites: {} }); await flush();
  assert.equal(h.doc.head.children[0], sheet);
  response = await h.send({ action: 'rtl:temporary', enabled: false });
  assert.equal(response.status.reason, 'permanent');
  h.set(S.validate({ sites: [], enabled: false })); h.change({ enabled: { newValue: false } }); await flush();
  assert.equal(h.doc.head.children.length, 0);
  assert.equal((await h.send({ action: 'rtl:temporary', enabled: true })).error, 'disabled');
  h.set(S.validate({ sites: [] })); h.change({ enabled: { newValue: true } }); await flush();
  assert.equal((await h.send({ action: 'rtl:status' })).status.temporary, false);
});
test('sync-area changes and duplicate injection do not create listeners/sheets', async () => {
  const h = contentHarness(); await flush(); const count = h.observers.length;
  h.repeat(); h.change({ enabled: {} }, 'sync'); await flush();
  assert.equal(h.observers.length, count); assert.equal(h.doc.head.children.length, 1);
});
test('a late older storage read cannot reactivate disabled settings', async () => {
  const h = contentHarness(); await flush();
  let resolveOld;
  h.chrome.storage.local.get = () => new Promise(resolve => { resolveOld = resolve; });
  h.change({ settings: {} });
  h.chrome.storage.local.get = async () => S.validate({ sites: ['claude.ai'], enabled: false });
  h.change({ enabled: { newValue: false } }); await flush();
  resolveOld(S.validate(S.defaults())); await flush();
  assert.equal(h.doc.head.children.length, 0);
});
test('attachment recovery only touches owned sheet', async () => {
  const h = contentHarness(); await flush(); const sheet = h.doc.head.children[0];
  sheet.remove(); h.observers[0].callback([]);
  assert.equal(h.doc.head.children[0], sheet);
});
test('CSS covers modern editable roots, automatic bidi, protected descendants and optional tables', async () => {
  const h = contentHarness(); await flush();
  const config = S.validate({ sites: [], mode: 'inputs', settings: { paragraphDirection: 'auto', textAlignRight: false } });
  const css = h.css(config);
  assert.match(css, /unicode-bidi: plaintext/); assert.match(css, /text-align: start/);
  for (const selector of ['plaintext-only', 'role="textbox"', '.monaco-editor', '.CodeMirror', '.cm-editor', 'pre, code', 'input[type]']) assert.ok(css.includes(selector));
  assert.doesNotMatch(css, /:has\(/);
  config.settings.dirRtl = false;
  assert.doesNotMatch(h.css(config), /direction:|unicode-bidi:/);
  assert.doesNotMatch(h.css(S.validate(S.defaults())), /\n(table|:is\(th, td\))/);
  const tables = S.validate({ sites: [], settings: { rtlTables: true } });
  assert.match(h.css(tables), /\ntable/);
  assert.doesNotMatch(source('content.js'), /insertCSS|removeCSS|\.setAttribute\(|\.classList\.|\.style\.|float\s*:/);
});
test('pending manual command waits for newer disabled state', async () => {
  const h = contentHarness(S.validate({ sites: [] })); await flush();
  let resolveOld;
  h.chrome.storage.local.get = () => new Promise(resolve => { resolveOld = resolve; });
  const manual = h.send({ action: 'rtl:temporary', enabled: true });
  h.chrome.storage.local.get = async () => S.validate({ sites: [], enabled: false });
  h.change({ enabled: { newValue: false } }); await flush();
  resolveOld(S.validate({ sites: [] }));
  assert.equal((await manual).error, 'disabled');
  assert.equal(h.doc.head.children.length, 0);
});
test('stale rejected reads cannot remove a newer valid sheet', async () => {
  const h = contentHarness(); await flush(); let rejectOld;
  h.chrome.storage.local.get = () => new Promise((_resolve, reject) => { rejectOld = reject; });
  h.change({ settings: {} });
  h.chrome.storage.local.get = async () => S.validate(S.defaults());
  h.change({ sites: {} }); await flush(); rejectOld(Error('old failure')); await flush();
  assert.equal(h.doc.head.children.length, 1);
});
test('newer temporary commands win even when earlier storage reads finish last', async () => {
  for (const latest of [false, true]) {
    const on = S.validate({ sites: [] }), h = contentHarness(on); await flush();
    let finishOld;
    h.chrome.storage.local.get = () => new Promise(resolve => { finishOld = resolve; });
    const oldCommand = h.send({ action: 'rtl:temporary', enabled: !latest });
    h.chrome.storage.local.get = async () => on;
    const newer = await h.send({ action: 'rtl:temporary', enabled: latest });
    assert.equal(newer.success, true); assert.equal(newer.status.temporary, latest);
    finishOld(on);
    const superseded = await oldCommand;
    assert.equal(superseded.success, false); assert.equal(superseded.error, 'cancelled');
    const final = await h.send({ action: 'rtl:status' });
    assert.equal(final.status.temporary, latest); assert.equal(final.status.applied, latest);
    assert.equal(h.doc.head.children.length, Number(latest));
  }
});
test('global OFF then ON invalidates a pending enable instead of reviving it', async () => {
  const on = S.validate({ sites: [] }), h = contentHarness(on); await flush();
  let finishOld;
  h.chrome.storage.local.get = () => new Promise(resolve => { finishOld = resolve; });
  const pending = h.send({ action: 'rtl:temporary', enabled: true });
  h.chrome.storage.local.get = async () => S.validate({ sites: [], enabled: false });
  h.change({ enabled: { newValue: false } }); await flush();
  h.chrome.storage.local.get = async () => on;
  h.change({ enabled: { newValue: true } }); await flush();
  finishOld(on);
  assert.equal((await pending).error, 'cancelled');
  const final = await h.send({ action: 'rtl:status' });
  assert.equal(final.status.temporary, false); assert.equal(final.status.applied, false);
});
test('repeated stylesheet deletion stops at three recoveries and reports a latched conflict', async () => {
  const h = contentHarness(); await flush();
  const foreign = element('style'); h.doc.head.appendChild(foreign);
  const observer = h.observers[0]; let restores = 0;
  for (let i = 0; i < 10 && observer.active; i++) {
    h.doc.head.children.find(node => node !== foreign)?.remove(); observer.callback([]);
    if (h.doc.head.children.some(node => node !== foreign)) restores++;
  }
  assert.equal(restores, 3); assert.equal(observer.active, false);
  assert.deepEqual(h.doc.head.children, [foreign]);
  for (let i = 0; i < 3; i++) {
    const result = await h.send({ action: 'rtl:status' });
    assert.equal(result.success, false); assert.equal(result.error, 'conflict');
    assert.deepEqual(h.doc.head.children, [foreign]);
  }
  assert.ok(h.observers.every(item => !item.active));
});
test('an explicit off/on cycle recovers from a stylesheet conflict with one sheet and observer', async () => {
  const h = contentHarness(); await flush();
  for (let i = 0; i < 4; i++) { h.doc.head.children[0]?.remove(); h.observers[0].callback([]); }
  assert.equal((await h.send({ action: 'rtl:status' })).error, 'conflict');
  h.set(S.validate({ sites: ['claude.ai'], enabled: false }));
  h.change({ enabled: { newValue: false } }); await flush();
  h.set(S.validate(S.defaults())); h.change({ enabled: { newValue: true } }); await flush();
  const result = await h.send({ action: 'rtl:status' });
  assert.equal(result.success, true); assert.equal(result.status.applied, true);
  assert.equal(h.doc.head.children.length, 1);
  assert.equal(h.observers.filter(item => item.active).length, 1);
});

test('full-page rules cover body, nonsemantic containers and mixed text blocks directly', async () => {
  const h = contentHarness(); await flush();
  const config = S.validate({ sites: [], settings: { paragraphDirection: 'auto', textAlignRight: false } });
  const css = h.css(config), general = css.slice(0, css.indexOf('}') + 1);
  assert.match(general, /:is\(body, span, main, article, section, div/);
  assert.match(general, /direction: rtl !important/);
  assert.match(general, /text-align: start !important/);
  const bidi = css.split('\n').find(rule => rule.includes('unicode-bidi: plaintext'));
  for (const selector of ['div', 'p, li', 'blockquote', 'h1', 'td, th', 'textarea', 'contenteditable']) assert.ok(bidi.includes(selector));
  assert.doesNotMatch(css, /:has\(|transform:|float:/);
  config.settings.paragraphDirection = 'rtl'; config.settings.textAlignRight = true;
  const forced = h.css(config);
  assert.match(forced.slice(0, forced.indexOf('}') + 1), /text-align: right !important/);
  assert.doesNotMatch(forced, /unicode-bidi: plaintext/);
});
test('strong LTR and isolate safeguards follow general rules for code descendants, technical fields and media', async () => {
  const h = contentHarness(); await flush();
  const css = h.css(S.validate(S.defaults())), lastRule = css.trim().split('\n').at(-1);
  assert.match(lastRule, /direction: ltr !important; unicode-bidi: isolate !important/);
  assert.match(lastRule, /text-align: left !important/);
  assert.match(lastRule, /\) \*\)/);
  for (const selector of ['pre, code, kbd, samp, var', '.monaco-editor', '.cm-editor', '.CodeMirror', 'input[type]', 'svg, img, video, canvas, iframe']) assert.ok(lastRule.includes(selector));
  const inputs = h.css(S.validate({ sites: [], mode: 'inputs' }));
  assert.doesNotMatch(inputs, /:is\(body, span/);
  const none = S.validate({ sites: [], settings: { dirRtl: false, textAlignRight: false, arabicFonts: false, rtlTables: false } });
  assert.equal(h.css(none), '');
});
