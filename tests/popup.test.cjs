const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { S, root, source, flush, clone, popupHarness } = require('./helpers.cjs');
function responder(initial = S.validate(S.defaults())) {
  let state = clone(initial); const messages = []; let fail = false;
  return { messages, set fail(value) { fail = value; }, async send(message) {
    messages.push(message);
    if (message.action === 'rtl:read') return { success: true, data: clone(state), needsRepair: false };
    if (message.action === 'rtl:status') return { success: true, hostname: 'claude.ai', status: { enabled: state.enabled, rule: 'claude.ai', applied: state.enabled, temporary: false, reason: 'permanent' } };
    if (fail) return { success: false, error: 'storage' };
    state = S.validate({ ...state, [message.key]: message.value }); return { success: true, data: clone(state) };
  } };
}
test('failed checkbox save restores saved value and shows actionable error, then retries', async () => {
  const server = responder(); const h = popupHarness(message => server.send(message)); h.ready(); await flush();
  server.fail = true; const toggle = h.elements.get('enabled'); toggle.checked = false;
  await toggle.handlers.change({ target: toggle }); await flush();
  assert.equal(toggle.checked, true);
  assert.match(h.elements.get('notice').textContent, /Could not save/);
  assert.equal(h.elements.get('retry').hidden, false);
  server.fail = false; await h.elements.get('retry').click(); await flush();
  assert.equal(toggle.checked, false); assert.equal(h.elements.get('notice').textContent, 'Settings saved.');
});
test('invalid imported language/sites do not change popup state or write storage', async () => {
  const server = responder(); const h = popupHarness(message => server.send(message)); h.ready(); await flush();
  await assert.rejects(h.evaluate(`previewImport({size:10,text:async()=>JSON.stringify({_rtlEnforcerExport:true,version:'1.0.0',sites:[123],language:'xx'})})`));
  assert.equal(h.evaluate('data.language'), 'en');
  assert.equal(server.messages.some(message => message.action === 'rtl:update'), false);
});
test('new automatic paragraph option is previewed without applying imported data', async () => {
  const server = responder(); const h = popupHarness(message => server.send(message)); h.ready(); await flush();
  const exported = S.exportData(S.validate({ sites: ['example.com'], language: 'ar', settings: { paragraphDirection: 'auto' } }));
  h.context.importText = JSON.stringify(exported);
  await h.evaluate('previewImport({size:importText.length,text:async()=>importText})'); h.evaluate('render()');
  assert.equal(h.elements.get('importPreview').hidden, false);
  assert.ok(h.elements.get('importSummary').textContent.includes(h.evaluate('i18n.en.auto')));
  assert.equal(h.evaluate('data.language'), 'en');
});
test('both translation dictionaries cover all UI/error keys and literal DOM references exist', () => {
  const h = popupHarness(async () => ({}));
  assert.deepEqual(Array.from(h.evaluate('Object.keys(i18n.en)')).sort(), Array.from(h.evaluate('Object.keys(i18n.ar)')).sort());
  assert.deepEqual(Array.from(h.evaluate('Object.keys(i18n.en.errors)')).sort(), Array.from(h.evaluate('Object.keys(i18n.ar.errors)')).sort());
  const html = source('popup.html');
  for (const [, id] of source('popup.js').matchAll(/\$\('([^']+)'\)/g)) assert.ok(html.includes('id="' + id + '"'), id);
  for (const [, key] of html.matchAll(/data-i18n="([^"]+)"/g)) assert.equal(h.evaluate(`typeof i18n.en[${JSON.stringify(key)}]`), 'string');
  assert.doesNotMatch(html, /https?:\/\/|\son\w+=/);
});
test('manifest and local assets are complete and permissions do not grow', () => {
  const manifest = JSON.parse(source('manifest.json'));
  assert.deepEqual(manifest.permissions, ['storage', 'activeTab', 'scripting']);
  assert.deepEqual(manifest.content_scripts[0].js, ['settings.js', 'content.js']);
  for (const file of [manifest.background.service_worker, manifest.action.default_popup, ...manifest.content_scripts[0].js, ...Object.values(manifest.icons), 'popup.css', 'base.css', 'tokens.css', 'popup.js']) assert.ok(fs.existsSync(path.join(root, file)), file);
});
test('a later invalid file clears a previously valid import preview', async () => {
  const server = responder(); const h = popupHarness(message => server.send(message)); h.ready(); await flush();
  h.context.importText = JSON.stringify(S.exportData(S.validate(S.defaults())));
  await h.evaluate('previewImport({size:importText.length,text:async()=>importText})');
  assert.equal(h.evaluate('pendingImport !== null'), true);
  await assert.rejects(h.evaluate('previewImport({size:1,text:async()=>"{"})'));
  assert.equal(h.evaluate('pendingImport'), null);
});
test('storage changes while busy refresh the global switch and available actions after the request', async () => {
  let state = S.validate(S.defaults()), onChanged, releaseStatus, blockStatus = false, reads = 0;
  const h = popupHarness(async message => {
    if (message.action === 'rtl:read') { reads++; return { success: true, data: clone(state), needsRepair: false }; }
    if (message.action === 'rtl:update') { state = S.validate({ ...state, [message.key]: message.value }); return { success: true, data: clone(state) }; }
    if (blockStatus) { blockStatus = false; await new Promise(resolve => { releaseStatus = resolve; }); }
    return { success: true, hostname: 'claude.ai', status: { enabled: state.enabled, applied: state.enabled, rule: 'claude.ai', reason: state.enabled ? 'permanent' : 'disabled' } };
  });
  h.context.chrome.storage.onChanged.addListener = fn => { onChanged = fn; };
  h.ready(); await flush(); blockStatus = true;
  const action = h.evaluate("change({kind:'value',key:'mode',value:'inputs'})"); await flush();
  state.enabled = false; onChanged({ enabled: { newValue: false } }, 'local');
  releaseStatus(); await action;
  assert.equal(reads, 2); assert.equal(h.elements.get('enabled').checked, false);
  assert.equal(h.elements.get('temporary').disabled, true);
  assert.equal(h.elements.get('pageStatus').textContent, 'Extension is switched off.');
});
test('a second storage event during resync is read before busy ends', async () => {
  let state = S.validate(S.defaults()), onChanged, finishTask, finishRead, reads = 0;
  const h = popupHarness(async message => {
    if (message.action === 'rtl:read') {
      reads++; const snapshot = clone(state);
      if (reads === 2) await new Promise(resolve => { finishRead = resolve; });
      return { success: true, data: snapshot, needsRepair: false };
    }
    return { success: true, hostname: 'claude.ai', status: { enabled: state.enabled, applied: state.enabled, rule: 'claude.ai', reason: state.enabled ? 'permanent' : 'disabled' } };
  });
  h.context.chrome.storage.onChanged.addListener = fn => { onChanged = fn; };
  h.ready(); await flush(); h.context.pause = () => new Promise(resolve => { finishTask = resolve; });
  const action = h.evaluate('run(pause)');
  state.enabled = false; onChanged({ enabled: { newValue: false } }, 'local'); finishTask(); await flush();
  state.language = 'ar'; onChanged({ language: { newValue: 'ar' } }, 'local'); finishRead(); await action;
  assert.equal(reads, 3); assert.equal(h.evaluate('busy'), false);
  assert.equal(h.evaluate('data.language'), 'ar'); assert.equal(h.elements.get('enabled').checked, false);
  assert.equal(h.elements.get('pageStatus').textContent, 'الإضافة متوقفة.');
});
test('resynchronizing after a failed save preserves its error and retry while updating newer settings', async () => {
  let state = S.validate(S.defaults()), onChanged, failSave;
  const h = popupHarness(async message => {
    if (message.action === 'rtl:read') return { success: true, data: clone(state), needsRepair: false };
    if (message.action === 'rtl:update') return new Promise(resolve => { failSave = () => resolve({ success: false, error: 'storage' }); });
    return { success: true, hostname: 'claude.ai', status: { enabled: state.enabled, applied: state.enabled, rule: 'claude.ai', reason: state.enabled ? 'permanent' : 'disabled' } };
  });
  h.context.chrome.storage.onChanged.addListener = fn => { onChanged = fn; };
  h.ready(); await flush();
  const action = h.evaluate("change({kind:'value',key:'mode',value:'inputs'})"); await flush();
  state.enabled = false; onChanged({ enabled: { newValue: false } }, 'local'); failSave(); await action;
  assert.equal(h.elements.get('enabled').checked, false); assert.equal(h.evaluate('data.mode'), 'full');
  assert.match(h.elements.get('notice').textContent, /Could not save/);
  assert.equal(h.elements.get('retry').hidden, false); assert.equal(h.evaluate('busy'), false);
});

test('all existing text settings stay directly visible without disclosure controls', () => {
  const html = source('popup.html');
  assert.doesNotMatch(html, /<details\b|<summary\b/);
  for (const id of ['dirRtl','paragraphDirection','textAlignRight','arabicFonts','rtlTables']) {
    const tag = html.match(new RegExp('<(?:input|select)\\b[^>]*id="'+id+'"[^>]*>'));
    assert.ok(tag, id); assert.doesNotMatch(tag[0], /\bhidden\b/);
  }
  assert.ok(source('popup.css').includes('min-width: 320px'));
  assert.doesNotMatch(source('popup.css'), /100vw|transition:\s*all/);
});


test('privacy boundary forbids cloud storage and outbound extension-page connections', () => {
  for (const file of ['background.js', 'content.js', 'popup.js', 'settings.js']) {
    assert.doesNotMatch(source(file), /storage\.sync|\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/);
  }
  const manifest = JSON.parse(source('manifest.json'));
  assert.match(manifest.content_security_policy.extension_pages, /connect-src 'none'/);
  assert.match(manifest.content_security_policy.extension_pages, /default-src 'self'/);
  assert.equal(S.exportData(S.validate(S.defaults())).version, manifest.version);
});
