const { test } = require('node:test');
const assert = require('node:assert/strict');
const { S } = require('./helpers.cjs');
test('normalizes domain URLs, IDN, wildcard and duplicates', () => {
  assert.equal(S.normalizeDomain('HTTPS://Example.COM/path'), 'example.com');
  assert.equal(S.normalizeDomain('*.مثال.إختبار'), '*.xn--mgbh0fb.xn--kgbechtv');
  assert.deepEqual(S.validate({ sites: ['EXAMPLE.com', 'example.com'] }).sites, ['example.com']);
  for (const domain of [null, 12, '*.bad.*.com', 'https://u:p@example.com', 'example.com:8080', 'localhost', '-bad.com', '127.0.0.1', 'a'.repeat(64) + '.com', 'example.com?x=1']) assert.throws(() => S.normalizeDomain(domain));
});
test('exact/www/wildcard matching respects domain boundaries', () => {
  assert.equal(S.matchingRule('www.example.com', ['example.com']), 'example.com');
  assert.equal(S.matchingRule('a.example.com', ['example.com']), null);
  assert.equal(S.matchingRule('a.example.com', ['*.example.com']), '*.example.com');
  assert.equal(S.matchingRule('example.com', ['*.example.com']), '*.example.com');
  assert.equal(S.matchingRule('evil-example.com', ['*.example.com']), null);
});
test('strict schema rejects invalid types, options, mode and language', () => {
  for (const value of [null, [], { sites: [123] }, { sites: [], enabled: 'true' }, { sites: [], language: 'xx' }, { sites: [], mode: 'x' }, { sites: [], settings: null }, { sites: [], settings: { paragraphDirection: 'guess' } }, { sites: [], settings: { dirRtl: 1 } }, { sites: [], extra: true }]) assert.throws(() => S.validate(value));
  for (const direction of ['rtl', 'auto']) assert.equal(S.validate({ sites: [], settings: { paragraphDirection: direction } }).settings.paragraphDirection, direction);
});
test('old settings migrate safely without activating fallback websites', () => {
  const migrated = S.readStored({ sites: [123, 'valid.com'], enabled: 'yes', language: 'xx', settings: { forceRightAlign: true } });
  assert.deepEqual(migrated.sites, ['valid.com']);
  assert.equal(migrated.enabled, false);
  assert.equal(migrated.settings.paragraphDirection, 'rtl');
  assert.equal(Object.hasOwn(migrated.settings, 'forceRightAlign'), false);
  assert.deepEqual(S.readStored({ sites: 'damaged' }).sites, []);
});
test('legacy and new exports round trip; future versions and malformed files fail', () => {
  const old = { _rtlEnforcerExport: true, version: '1.0.0', ...S.defaults() };
  old.settings.forceRightAlign = true;
  const parsed = S.parseImport(JSON.stringify(old));
  assert.equal(parsed.legacy, true);
  assert.equal(parsed.data.settings.paragraphDirection, 'rtl');
  const data = S.validate({ ...S.defaults(), settings: { paragraphDirection: 'auto' } });
  assert.deepEqual(S.parseImport(JSON.stringify(S.exportData(data))).data, data);
  assert.deepEqual(S.parseImport(JSON.stringify({ ...S.exportData(data), version: '1.1.0' })).data, data);
  for (const text of ['{', 'null', '{}', JSON.stringify({ ...S.exportData(data), schemaVersion: 999 }), JSON.stringify({ ...old, sites: [1] })]) assert.throws(() => S.parseImport(text));
  assert.throws(() => S.parseImport(' '.repeat(S.MAX_FILE_BYTES + 1)), { code: 'fileSize' });
});
test('storage quotas measure UTF-8 and per-item/total/count limits', () => {
  assert.throws(() => S.assertQuota({ sites: ['ع'.repeat(5000)] }), { code: 'quota' });
  assert.throws(() => S.assertQuota({ a: 'abc', b: 'def' }, { QUOTA_BYTES: 8 }), { code: 'quota' });
  assert.throws(() => S.assertQuota({ a: 1, b: 2 }, { MAX_ITEMS: 1 }), { code: 'quota' });
  S.assertQuota(S.validate(S.defaults()));
});