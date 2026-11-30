(function (scope) {
  'use strict';
  if (scope.RTLSettings) return;
  const VERSION = 2;
  const MAX_FILE_BYTES = 100 * 1024;
  const DEFAULTS = Object.freeze({
    enabled: true, sites: Object.freeze(['claude.ai']), mode: 'full', language: 'en',
    settings: Object.freeze({ dirRtl: true, paragraphDirection: 'rtl', textAlignRight: true, arabicFonts: true, rtlTables: false })
  });
  const allowed = ['enabled', 'sites', 'mode', 'language', 'settings', 'schemaVersion', '_rtlEnforcerExport', 'version', 'exportedAt'];
  const encoder = new TextEncoder();
  const bytes = text => encoder.encode(text).length;
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  function fail(code, field = '') { throw Object.assign(new Error(code), { code, field }); }
  function defaults() { return { ...DEFAULTS, sites: [...DEFAULTS.sites], settings: { ...DEFAULTS.settings } }; }
  function normalizeDomain(value) {
    if (typeof value !== 'string' || value.length > 2048) fail('domain');
    let text = value.trim().toLowerCase();
    const wildcard = text.startsWith('*.');
    if (wildcard) text = text.slice(2);
    if (!text || /[\s\\?#@]/u.test(text)) fail('domain');
    let url;
    try { url = new URL(text.includes('://') ? text : 'https://' + text); } catch { fail('domain'); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) fail('domain');
    const host = url.hostname.replace(/\.$/, '');
    const labels = host.split('.');
    if (host.length > 253 || labels.length < 2 || /^\d+(\.\d+){3}$/.test(host) ||
        !labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
        !/^(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(labels.at(-1))) fail('domain');
    return (wildcard ? '*.' : '') + host;
  }
  function matchingRule(host, sites) {
    host = host.toLowerCase().replace(/\.$/, '');
    return sites.find(site => site.startsWith('*.')
      ? host === site.slice(2) || host.endsWith('.' + site.slice(2))
      : host === site || host === 'www.' + site) || null;
  }
  function validate(value, legacy = false) {
    if (!isObject(value)) fail('format');
    for (const key of Object.keys(value)) if (!allowed.includes(key)) fail('format', key);
    if (value.schemaVersion !== undefined && value.schemaVersion !== VERSION) fail('version');
    if (!Array.isArray(value.sites)) fail('format', 'sites');
    const result = defaults();
    result.sites = [...new Set(value.sites.map(normalizeDomain))];
    if (value.enabled !== undefined) {
      if (typeof value.enabled !== 'boolean') fail('format', 'enabled');
      result.enabled = value.enabled;
    }
    for (const [key, choices] of [['mode', ['full', 'inputs']], ['language', ['ar', 'en']]]) {
      if (value[key] !== undefined) {
        if (!choices.includes(value[key])) fail('format', key);
        result[key] = value[key];
      }
    }
    if (value.settings !== undefined) {
      if (!isObject(value.settings)) fail('format', 'settings');
      for (const [key, setting] of Object.entries(value.settings)) {
        if (legacy && key === 'forceRightAlign' && typeof setting === 'boolean') continue;
        if (!Object.hasOwn(DEFAULTS.settings, key)) fail('format', 'settings.' + key);
        if (key === 'paragraphDirection' ? !['rtl', 'auto'].includes(setting) : typeof setting !== 'boolean') fail('format', 'settings.' + key);
        result.settings[key] = setting;
      }
    }
    return { ...result, schemaVersion: VERSION };
  }
  function readStored(raw) {
    raw = isObject(raw) ? raw : {};
    const safe = defaults();
    const sites = new Set();
    if (Array.isArray(raw.sites)) for (const site of raw.sites) {
      try { sites.add(normalizeDomain(site)); } catch { /* Keep other valid rules. */ }
    }
    safe.sites = [...sites];
    // An unknown enabled value must not activate saved sites.
    safe.enabled = raw.enabled === undefined ? true : raw.enabled === true;
    if (['full', 'inputs'].includes(raw.mode)) safe.mode = raw.mode;
    if (['ar', 'en'].includes(raw.language)) safe.language = raw.language;
    if (isObject(raw.settings)) for (const [key, fallback] of Object.entries(DEFAULTS.settings)) {
      const value = raw.settings[key];
      if (typeof fallback === 'boolean' ? typeof value === 'boolean' : ['rtl', 'auto'].includes(value)) safe.settings[key] = value;
    }
    return { ...safe, schemaVersion: VERSION };
  }
  function assertQuota(data, limits = {}) {
    let total = 0;
    for (const [key, value] of Object.entries(data)) {
      const size = bytes(key) + bytes(JSON.stringify(value));
      if (size > (limits.QUOTA_BYTES_PER_ITEM ?? 8192)) fail('quota', key);
      total += size;
    }
    if (total > (limits.QUOTA_BYTES ?? 102400) || Object.keys(data).length > (limits.MAX_ITEMS ?? 512)) fail('quota');
  }
  function parseImport(text) {
    if (bytes(text) > MAX_FILE_BYTES) fail('fileSize');
    let raw;
    try { raw = JSON.parse(text); } catch { fail('format'); }
    if (!isObject(raw) || raw._rtlEnforcerExport !== true) fail('format');
    const legacy = raw.schemaVersion === undefined && raw.version === '1.0.0';
    if (!legacy && raw.schemaVersion !== VERSION) fail('version');
    const data = validate(raw, legacy);
    assertQuota(data);
    return { data, legacy };
  }
  function exportData(data) {
    return { _rtlEnforcerExport: true, version: '1.1.1', exportedAt: new Date().toISOString(), ...validate(data) };
  }
  scope.RTLSettings = Object.freeze({ MAX_FILE_BYTES, DEFAULTS, defaults, fail, normalizeDomain, matchingRule, validate, readStored, assertQuota, parseImport, exportData });
  if (typeof module !== 'undefined' && module.exports) module.exports = scope.RTLSettings;
})(globalThis);