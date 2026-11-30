const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const S = require('../settings.js');
const root = path.resolve(__dirname, '..');
const source = name => fs.readFileSync(path.join(root, name), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
const flush = async () => { await new Promise(setImmediate); await new Promise(setImmediate); };
function element(tagName = 'DIV') {
  return {
    tagName: tagName.toUpperCase(), children: [], textContent: '', value: '', checked: false, disabled: false, hidden: false,
    dataset: {}, attributes: {}, handlers: {}, isConnected: false,
    setAttribute(key, value) { this.attributes[key] = value; },
    addEventListener(type, fn) { this.handlers[type] = fn; },
    append(...nodes) { for (const node of nodes) this.appendChild(node); },
    appendChild(node) { node.parentElement = this; node.isConnected = true; this.children.push(node); return node; },
    replaceChildren() { this.children = []; },
    remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(node => node !== this); this.isConnected = false; },
    click() { return this.handlers.click?.({ target: this }); }
  };
}
function contentHarness(raw = S.validate(S.defaults()), hostname = 'claude.ai') {
  let state = clone(raw), messageListener, storageListener;
  const observers = [];
  const doc = { documentElement: element('HTML'), head: element('HEAD'), createElement: element };
  doc.documentElement.attributes = { dir: 'ltr', style: 'color: red' };
  const chrome = { storage: { local: { get: async () => clone(state) }, onChanged: { addListener: fn => { storageListener = fn; } } },
    runtime: { onMessage: { addListener: fn => { messageListener = fn; } } } };
  const context = vm.createContext({ RTLSettings: S, chrome, document: doc, location: { hostname }, console, setTimeout, clearTimeout,
    MutationObserver: class { constructor(fn) { this.callback = fn; this.active = false; observers.push(this); } observe() { this.active = true; } disconnect() { this.active = false; } } });
  const code = source('content.js'); vm.runInContext(code, context);
  return { doc, chrome, context, observers, repeat: () => vm.runInContext(code, context),
    set(raw) { state = clone(raw); },
    change(changes, area = 'local') { storageListener(changes, area); },
    send(message) { return new Promise(resolve => messageListener(message, {}, resolve)); },
    css(config) { return context.__rtlEnforcer.buildCSS(config); } };
}
function backgroundHarness(raw = S.validate(S.defaults())) {
  let state = clone(raw), listener, installed;
  const saved = [], sent = [], injections = [];
  const chrome = {
    storage: { local: { get: async () => clone(state), set: async data => { saved.push(clone(data)); state = { ...state, ...clone(data) }; } }, onChanged: { addListener() {} } },
    runtime: { id: 'test-extension', onMessage: { addListener: fn => { listener = fn; } }, onInstalled: { addListener: fn => { installed = fn; } }, onStartup: { addListener() {} } },
    action: { setBadgeText: async () => {}, setBadgeBackgroundColor: async () => {} },
    tabs: { query: async () => [{ id: 3, url: 'https://claude.ai/' }], sendMessage: async (...args) => { sent.push(args); return { success: true, status: { applied: true } }; } },
    scripting: { executeScript: async args => { injections.push(args); } }
  };
  vm.runInNewContext(source('background.js'), { RTLSettings: S, chrome, importScripts() {}, console, URL });
  return { chrome, saved, sent, injections, get state() { return clone(state); }, installed: (...args) => installed(...args),
    send(message, sender = { id: 'test-extension' }) { return new Promise(resolve => { if (!listener(message, sender, resolve)) resolve(undefined); }); } };
}
function popupHarness(respond) {
  const elements = new Map();
  for (const match of source('popup.html').matchAll(/<([a-z]+)\b[^>]*\bid="([^"]+)"[^>]*>/g)) elements.set(match[2], element(match[1]));
  const translations = [...source('popup.html').matchAll(/data-i18n="([^"]+)"/g)].map(match => ({ ...element(), dataset: { i18n: match[1] } }));
  const modes = ['full', 'inputs'].map(value => ({ ...element('input'), value }));
  elements.get('notice').parentElement = element('footer');
  let ready;
  const document = { documentElement: element('html'), body: element('body'), createElement: element,
    getElementById: id => elements.get(id),
    querySelectorAll: selector => selector === '[data-i18n]' ? translations : selector === 'input[name="mode"]' ? modes : [...elements.values(), ...modes],
    addEventListener: (_event, fn) => { ready = fn; } };
  const chrome = { runtime: { sendMessage: respond }, storage: { onChanged: { addListener() {} } } };
  const context = vm.createContext({ RTLSettings: S, document, chrome, Blob, URL, console, setTimeout, clearTimeout });
  vm.runInContext(source('popup.js'), context);
  return { elements, modes, context, ready, evaluate: code => vm.runInContext(code, context) };
}
module.exports = { S, root, source, clone, flush, element, contentHarness, backgroundHarness, popupHarness };