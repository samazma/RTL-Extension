'use strict';
importScripts('settings.js');
const S = globalThis.RTLSettings;
let writes = Promise.resolve();
function ordered(task) {
  const result = writes.then(task);
  writes = result.catch(() => {});
  return result;
}
async function persist(next, raw) {
  S.assertQuota({ ...raw, ...next }, chrome.storage.local);
  await chrome.storage.local.set(next);
  return next;
}
async function update(message) {
  return ordered(async () => {
    const raw = await chrome.storage.local.get(null);
    let next = S.readStored(raw);
    switch (message.kind) {
      case 'value':
        if (!['enabled', 'mode', 'language'].includes(message.key)) S.fail('format');
        next[message.key] = message.value; break;
      case 'option':
        if (!Object.hasOwn(S.DEFAULTS.settings, message.key)) S.fail('format');
        next.settings[message.key] = message.value; break;
      case 'add': {
        const domain = S.normalizeDomain(message.domain);
        if (next.sites.includes(domain)) S.fail('duplicate');
        next.sites.push(domain); break;
      }
      case 'remove': next.sites = next.sites.filter(site => site !== message.domain); break;
      case 'import': next = S.parseImport(message.text).data; break;
      case 'repair': break;
      default: S.fail('format');
    }
    return persist(S.validate(next), raw);
  });
}
async function badge() {
  try {
    const data = S.readStored(await chrome.storage.local.get(null));
    await chrome.action.setBadgeText({ text: data.enabled ? String(data.sites.length) : 'OFF' });
    await chrome.action.setBadgeBackgroundColor({ color: data.enabled ? '#315b77' : '#66727e' });
  } catch (error) { console.warn('RTL Enforcer: badge unavailable', error); }
}
async function page(message) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) S.fail('noTab');
  let url;
  try { url = new URL(tab.url); } catch { S.fail('unsupported'); }
  if (!['http:', 'https:'].includes(url.protocol) || ['chrome.google.com', 'chromewebstore.google.com', 'microsoftedge.microsoft.com'].includes(url.hostname)) S.fail('unsupported');
  const hostname = url.hostname;
  const command = message.action === 'rtl:temporary' ? { action: 'rtl:temporary', enabled: message.enabled } : { action: 'rtl:status' };
  let result;
  try { result = await chrome.tabs.sendMessage(tab.id, command, { frameId: 0 }); }
  catch {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['settings.js', 'content.js'] });
      result = await chrome.tabs.sendMessage(tab.id, command, { frameId: 0 });
    } catch { S.fail('apply'); }
  }
  if (!result?.success) S.fail(result?.error || 'apply');
  return { ...result, hostname };
}
chrome.runtime.onInstalled.addListener(details => {
  ordered(async () => {
    const raw = await chrome.storage.local.get(null);
    const next = details.reason === 'install' && !Object.keys(raw).length ? S.validate(S.defaults()) : S.readStored(raw);
    await persist(next, raw);
  }).then(badge).catch(error => console.error('RTL Enforcer: initialization failed', error));
});
chrome.runtime.onStartup.addListener(badge);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && ('enabled' in changes || 'sites' in changes)) badge();
});
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.tab || sender.id !== chrome.runtime.id) return;
  let task;
  if (message?.action === 'rtl:read') task = writes.then(async () => {
    const raw = await chrome.storage.local.get(null);
    const data = S.readStored(raw);
    let needsRepair = false;
    try { S.validate(raw, true); } catch { needsRepair = true; }
    return { success: true, data, needsRepair };
  });
  else if (message?.action === 'rtl:update') task = update(message).then(data => ({ success: true, data }));
  else if (['rtl:status', 'rtl:temporary'].includes(message?.action)) task = page(message);
  else return;
  task.then(reply, error => reply({ success: false, error: error.code || 'storage', field: error.field || '' }));
  return true;
});