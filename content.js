(function () {
  'use strict';
  if (globalThis.__rtlEnforcer) return;
  const S = globalThis.RTLSettings;
  const CODE = 'pre, code, kbd, samp, var, .monaco-editor, .CodeMirror, .cm-editor, [class*="code-block"], [class*="codeBlock"], [class*="hljs"], .highlight, .shiki';
  const TECH = 'input[type]:not([type="text" i]):not([type="search" i]), select, button, [contenteditable="false" i]';
  const MEDIA = 'svg, img, video, canvas, iframe, math';
  const EDITORS = '[contenteditable=""], [contenteditable="true" i], [contenteditable="plaintext-only" i], [role="textbox"]';
  const INPUTS = `textarea, input:not([type]), input[type="text" i], input[type="search" i], ${EDITORS}, :is(${EDITORS}) :is(p, div, li)`;
  const TEXT = 'main, article, section, div, p, li, dt, dd, h1, h2, h3, h4, h5, h6, blockquote, figcaption, label, td, th';
  const excluded = `${CODE}, ${TECH}, ${MEDIA}`;
  // Protect the elements themselves, not entire containers that happen to include code.
  const protect = `:not(:is(${excluded})):not(:is(${excluded}) *)`;
  const inputs = `:is(${INPUTS})${protect}`;
  let data = S.readStored({});
  let temporary = false;
  let style = null;
  let observer = null;
  let revision = 0, commandRevision = 0, recoveries = 0;
  let latestRefresh = Promise.resolve();
  let rootTimer = null;
  let lastError = null;
  function buildCSS(config) {
    const opts = config.settings, full = config.mode === 'full';
    const selectors = full ? `:is(body, span, ${TEXT}, ${INPUTS})${protect}` : inputs;
    const paragraphs = full ? `:is(${TEXT}, ${INPUTS})${protect}` : inputs;
    const rules = [], safety = [];
    if (opts.dirRtl) {
      rules.push('direction: rtl !important;');
      safety.push('direction: ltr !important; unicode-bidi: isolate !important;');
      if (!opts.textAlignRight) rules.push('text-align: start !important;');
    }
    if (opts.textAlignRight) {
      rules.push('text-align: right !important;');
      safety.push('text-align: left !important;');
    }
    if (opts.arabicFonts) rules.push('font-family: "Segoe UI", Tahoma, Arial, sans-serif !important;');
    let css = rules.length ? `${selectors} { ${rules.join(' ')} }` : '';
    if (opts.dirRtl) css += `\n${paragraphs} { unicode-bidi: ${opts.paragraphDirection === 'auto' ? 'plaintext' : 'isolate'} !important; }`;
    if (full && opts.rtlTables && opts.dirRtl) css += `\ntable${protect} { direction: rtl !important; }`;
    if (safety.length) css += `\n:is(${excluded}, :is(${excluded}) *) { ${safety.join(' ')} }`;
    return css;
  }
  function status() {
    const rule = S.matchingRule(location.hostname, data.sites);
    return { enabled: data.enabled, temporary, rule, applied: !!style?.isConnected,
      reason: !data.enabled ? 'disabled' : lastError ? 'error' : rule ? 'permanent' : temporary ? 'temporary' : 'inactive', error: lastError };
  }
  function remove() {
    observer?.disconnect(); observer = null;
    clearTimeout(rootTimer); rootTimer = null;
    style?.remove(); style = null; recoveries = 0;
  }
  function watchAttachment() {
    observer.disconnect();
    observer.observe(document, { childList: true });
    if (document.documentElement) observer.observe(document.documentElement, { childList: true });
    if (document.head) observer.observe(document.head, { childList: true });
  }
  function attach() {
    const parent = document.head || document.documentElement;
    if (parent && style && !style.isConnected) parent.appendChild(style);
    if (parent) { clearTimeout(rootTimer); rootTimer = null; }
    else if (!rootTimer) rootTimer = setTimeout(() => { lastError = 'apply'; remove(); }, 10000);
  }
  function render() {
    const active = data.enabled && (temporary || S.matchingRule(location.hostname, data.sites));
    if (!active) { lastError = null; remove(); return; }
    if (lastError === 'conflict') return;
    lastError = null;
    const css = buildCSS(data);
    if (!css) { remove(); return; }
    try {
      if (!style) style = document.createElement('style');
      if (style.textContent !== css) style.textContent = css;
      attach();
      if (!observer) {
        observer = new MutationObserver(() => {
          if (style && !style.isConnected && (document.head || document.documentElement)) {
            // Stop fighting a page that repeatedly removes unregistered styles.
            if (recoveries++ >= 3) { lastError = 'conflict'; remove(); return; }
            try { attach(); watchAttachment(); } catch { lastError = 'apply'; remove(); }
          }
        });
        // Only attachment changes matter, not attributes or each streamed text token.
        watchAttachment();
      }
    } catch { lastError = 'apply'; remove(); }
  }
  function refresh() {
    const ticket = ++revision;
    const operation = (async () => {
      let raw;
      try { raw = await chrome.storage.local.get(null); }
      catch (error) { if (ticket !== revision) return latestRefresh; throw error; }
      // Message handlers must wait for the newest read, not continue with stale state.
      if (ticket !== revision) return latestRefresh;
      data = S.readStored(raw);
      if (!data.enabled) { temporary = false; commandRevision++; }
      render();
    })();
    latestRefresh = operation;
    return operation;
  }
  globalThis.__rtlEnforcer = { buildCSS };
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !Object.keys(changes).some(key => ['enabled', 'sites', 'mode', 'settings'].includes(key))) return;
    if (changes.enabled?.newValue === false) { commandRevision++; temporary = false; lastError = null; remove(); }
    refresh().catch(() => { lastError = 'storage'; remove(); });
  });
  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    if (!['rtl:status', 'rtl:temporary'].includes(message?.action)) return;
    const command = message.action === 'rtl:temporary' ? ++commandRevision : null;
    (async () => {
      await refresh();
      if (message.action === 'rtl:temporary') {
        if (!data.enabled) S.fail('disabled');
        if (command !== commandRevision) S.fail('cancelled');
        if (typeof message.enabled !== 'boolean') S.fail('format');
        if (message.enabled) { lastError = null; recoveries = 0; }
        temporary = message.enabled;
        render();
      }
      const current = status();
      if (lastError) S.fail(lastError);
      if (style && !current.applied) S.fail('apply');
      return { success: true, status: current };
    })().then(reply, error => reply({ success: false, error: error.code || 'apply' }));
    return true;
  });
  refresh().catch(() => { lastError = 'storage'; remove(); });
})();