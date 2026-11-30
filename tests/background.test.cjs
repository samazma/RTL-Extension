const { test } = require('node:test');
const assert = require('node:assert/strict');
const { S, backgroundHarness, flush } = require('./helpers.cjs');
const update = patch => ({ action: 'rtl:update', ...patch });
test('concurrent patches merge with latest data instead of overwriting each other', async () => {
  const h = backgroundHarness();
  const results = await Promise.all([
    h.send(update({ kind: 'value', key: 'language', value: 'ar' })),
    h.send(update({ kind: 'add', domain: 'example.com' }))
  ]);
  assert.ok(results.every(result => result.success));
  assert.equal(h.state.language, 'ar'); assert.ok(h.state.sites.includes('example.com'));
});
test('failed save is reported and queue recovers without success or partial import', async () => {
  const h = backgroundHarness(); const original = h.state;
  const save = h.chrome.storage.local.set;
  h.chrome.storage.local.set = async () => { throw Error('quota'); };
  assert.equal((await h.send(update({ kind: 'value', key: 'language', value: 'ar' }))).success, false);
  assert.deepEqual(h.state, original);
  h.chrome.storage.local.set = save;
  assert.equal((await h.send(update({ kind: 'value', key: 'language', value: 'ar' }))).success, true);
  const before = h.state;
  assert.equal((await h.send(update({ kind: 'import', text: JSON.stringify({ _rtlEnforcerExport: true, version: '1.0.0', sites: [12], language: 'xx' }) }))).success, false);
  assert.deepEqual(h.state, before);
});
test('page result, frame and missing content-script injection are checked', async () => {
  const h = backgroundHarness(); let n = 0;
  h.chrome.tabs.sendMessage = async (_id, _message, options) => {
    assert.equal(options.frameId, 0);
    if (!n++) throw Error('No receiver');
    return { success: true, status: { applied: true } };
  };
  assert.equal((await h.send({ action: 'rtl:status' })).success, true);
  assert.deepEqual(Array.from(h.injections[0].files), ['settings.js', 'content.js']);
  h.chrome.tabs.sendMessage = async () => ({ success: false, error: 'apply' });
  assert.equal((await h.send({ action: 'rtl:temporary', enabled: true })).error, 'apply');
});
test('missing tab, restricted pages and closed tab produce failures', async () => {
  const h = backgroundHarness();
  h.chrome.tabs.query = async () => [];
  assert.equal((await h.send({ action: 'rtl:status' })).error, 'noTab');
  h.chrome.tabs.query = async () => [{ id: 1, url: 'chrome://extensions' }];
  assert.equal((await h.send({ action: 'rtl:status' })).error, 'unsupported');
  h.chrome.tabs.query = async () => [{ id: 1, url: 'https://example.com' }];
  h.chrome.tabs.sendMessage = async () => { throw Error('closed'); };
  h.chrome.scripting.executeScript = async () => { throw Error('closed'); };
  assert.equal((await h.send({ action: 'rtl:status' })).success, false);
});
test('content scripts cannot invoke extension-page write commands', async () => {
  const h = backgroundHarness();
  assert.equal(await h.send(update({ kind: 'repair' }), { id: 'test-extension', tab: { id: 1 } }), undefined);
  assert.equal(h.saved.length, 0);
});
test('old unsafe option removed on a successful import', async () => {
  const h = backgroundHarness(); const data = S.defaults(); data.settings.forceRightAlign = true;
  const response = await h.send(update({ kind: 'import', text: JSON.stringify({ ...data, _rtlEnforcerExport: true, version: '1.0.0' }) }));
  assert.equal(response.success, true); assert.equal(Object.hasOwn(h.state.settings, 'forceRightAlign'), false);
});

test('local storage is used for read, update and install without touching sync', async () => {
  const h = backgroundHarness();
  Object.defineProperty(h.chrome.storage, 'sync', { get() { throw Error('Cloud storage must never be accessed'); } });
  assert.equal((await h.send({ action: 'rtl:read' })).success, true);
  assert.equal((await h.send({ action: 'rtl:update', kind: 'value', key: 'language', value: 'ar' })).success, true);
  assert.equal(h.state.language, 'ar');
  h.installed({ reason: 'update' }); await flush();
  assert.equal(h.state.language, 'ar');
});
