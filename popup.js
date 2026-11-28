'use strict';
const S = globalThis.RTLSettings;
const $ = id => document.getElementById(id);
const i18n = {
  en: {
    enabled:'Enable', current:'This website', scope:'Apply to', full:'Page text', inputs:'Writing fields', shared:'Shared on saved sites.',
    options:'Text options', direction:'Text direction', paragraph:'Paragraph direction', rtl:'Force RTL', auto:'Auto per paragraph',
    directionHint:'Auto: first strong character.', align:'Align right', alignHint:'Uncheck to align by direction.',
    fonts:'Arabic fonts', tables:'Table direction (page mode)', protected:'Code and technical fields protected.',
    sites:'Saved websites', empty:'Add a website to enable it on future visits.', domain:'Website domain', add:'Add', domainHint:'Use *.example.com for all subdomains.',
    transfer:'Settings file', export:'Export', import:'Import', replace:'Replace settings', cancel:'Cancel', replaceHint:'This replaces your current settings and saved websites.',
    repairHint:'Some saved values were invalid. Valid websites were kept. Review the list, then save the repaired settings.', repair:'Save repaired settings', retry:'Retry',
    temporaryHint:'Until this page reloads.', temporary:'Use temporarily', stopTemporary:'Undo changes', permanent:'Always here',
    remove:'Remove', inactive:'Not enabled on this website.', permanentStatus:'Enabled by a saved website rule.', temporaryStatus:'Enabled for this page only.', disabled:'Extension is switched off.',
    noEffect:'Select at least one text effect below.', matched:'Matching rule: ', loading:'Loading…', saving:'Working…', saved:'Settings saved.', applied:'Page status updated.', ready:'Ready.',
    downloaded:'Settings file prepared for download.', preview:'Review the imported settings below.', summary:'Websites: {n}, {mode}, {direction}', legacy:'Old settings supported; the unsafe layout option will be removed.',
    errors:{ domain:'Enter a valid website domain, for example example.com.', duplicate:'This website is already saved.', format:'Invalid settings. Check the file and try again.', version:'This settings version is not supported.',
      quota:'Settings exceed the browser’s sync limit. Remove some websites and retry.', fileSize:'Choose a JSON file smaller than 100 KB.', storage:'Could not save or load settings. Retry.',
      cancelled:'A newer action cancelled this request. Retry if needed.', conflict:'The website repeatedly removed the text styles. Turn the extension off and on to retry.',
      unsupported:'This page cannot be changed. Open a regular website.', noTab:'No active tab is available.', apply:'Could not apply the text settings. Reload the website and retry.', disabled:'Enable the extension first.', file:'Could not read the file. Choose it again.' }
  },
  ar: {
    enabled:'تفعيل', current:'هذا الموقع', scope:'نطاق التأثير', full:'نصوص الصفحة', inputs:'حقول الكتابة', shared:'مشترك بين المواقع المحفوظة.',
    options:'خيارات النص', direction:'اتجاه النص', paragraph:'اتجاه الفقرات', rtl:'فرض اليمين', auto:'تلقائي للفقرات',
    directionHint:'التلقائي حسب أول حرف قوي.', align:'محاذاة لليمين', alignHint:'أوقف المحاذاة ليتبع النص اتجاه الفقرة.',
    fonts:'خط مناسب للعربية', tables:'اتجاه الجداول (وضع الصفحة)', protected:'الكود والحقول التقنية محمية.',
    sites:'المواقع المحفوظة', empty:'أضف موقعًا لتفعيله في الزيارات المقبلة.', domain:'نطاق الموقع', add:'إضافة', domainHint:'استخدم ‎*.example.com لكل النطاقات الفرعية.',
    transfer:'ملف الإعدادات', export:'تصدير', import:'استيراد', replace:'استبدال الإعدادات', cancel:'إلغاء', replaceHint:'سيستبدل هذا الإجراء إعداداتك الحالية وقائمة المواقع.',
    repairHint:'بعض القيم المحفوظة غير صالحة. احتُفظ بالمواقع الصالحة؛ راجع القائمة ثم احفظ الإعدادات المصححة.', repair:'حفظ الإعدادات المصححة', retry:'إعادة المحاولة',
    temporaryHint:'ينتهي عند إعادة تحميل الصفحة.', temporary:'تطبيق مؤقت', stopTemporary:'إلغاء التغييرات', permanent:'دائمًا لهذا الموقع',
    remove:'إزالة', inactive:'غير مفعّل على هذا الموقع.', permanentStatus:'مفعّل بقاعدة موقع محفوظة.', temporaryStatus:'مفعّل لهذه الصفحة فقط.', disabled:'الإضافة متوقفة.',
    noEffect:'اختر تأثيرًا واحدًا للنص على الأقل.', matched:'القاعدة المطابقة: ', loading:'جارٍ التحميل…', saving:'جارٍ تنفيذ الطلب…', saved:'تم حفظ الإعدادات.', applied:'تم تحديث حالة الصفحة.', ready:'جاهز.',
    downloaded:'تم تجهيز ملف الإعدادات للتنزيل.', preview:'راجع الإعدادات المستوردة أدناه.', summary:'المواقع: {n}، {mode}، {direction}', legacy:'ملف قديم مدعوم؛ سيُزال منه خيار التخطيط المضر.',
    errors:{ domain:'أدخل نطاق موقع صالحًا، مثل example.com.', duplicate:'هذا الموقع محفوظ بالفعل.', format:'الإعدادات غير صالحة. راجع الملف ثم أعد المحاولة.', version:'إصدار ملف الإعدادات هذا غير مدعوم.',
      quota:'تجاوزت الإعدادات حد مزامنة المتصفح. احذف بعض المواقع ثم أعد المحاولة.', fileSize:'اختر ملف JSON أصغر من 100 كيلوبايت.', storage:'تعذرت قراءة الإعدادات أو حفظها. أعد المحاولة.',
      cancelled:'ألغى إجراء أحدث هذا الطلب. أعد المحاولة عند الحاجة.', conflict:'يحذف الموقع أنماط النص بصورة متكررة. أوقف الإضافة ثم فعّلها لإعادة المحاولة.',
      unsupported:'لا يمكن تعديل هذه الصفحة. افتح موقع ويب عاديًا.', noTab:'لا يوجد تبويب نشط متاح.', apply:'تعذر تطبيق خيارات النص. أعد تحميل الموقع ثم حاول مجددًا.', disabled:'فعّل الإضافة أولًا.', file:'تعذرت قراءة الملف. اختره مجددًا.' }
  }
};
let data = null, page = null, pageError = null, busy = false, needsRepair = false, pendingImport = null, retryTask = null;
let renderedSites = '', storagePending = false;
const lang = () => data?.language || 'en';
const t = () => i18n[lang()];
async function request(message) {
  let response;
  try { response = await chrome.runtime.sendMessage(message); }
  catch { S.fail('storage'); }
  if (!response?.success) S.fail(response?.error || 'storage', response?.field);
  return response;
}
function notice(message, error = false) {
  $('notice').textContent = message;
  $('notice').parentElement.dataset.error = String(error);
  $('notice').setAttribute('role', error ? 'alert' : 'status');
  $('retry').hidden = !error || !retryTask;
}
function render() {
  const text = t();
  document.documentElement.lang = lang();
  document.documentElement.dir = lang() === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = text[el.dataset.i18n]; });
  $('language').textContent = lang() === 'ar' ? 'English' : 'عربي';
  $('language').lang = lang() === 'ar' ? 'en' : 'ar';
  document.querySelectorAll('button, input, select, fieldset').forEach(el => { el.disabled = busy || !data; });
  $('retry').disabled = busy;
  $('hostname').textContent = page?.hostname || (pageError ? text.current : text.loading);
  $('pageStatus').textContent = pageError ? (text.errors[pageError] || text.errors.apply) : !page ? text.loading :
    !page.status.enabled ? text.disabled : (page.status.rule || page.status.temporary) && !page.status.applied ? text.noEffect : text[page.status.reason + 'Status'] || text.inactive;
  $('matchedRule').hidden = !page?.status.rule;
  $('matchedRule').textContent = page?.status.rule ? text.matched + page.status.rule : '';
  const available = !!data?.enabled && !!page && !pageError;
  $('temporary').disabled = busy || !available;
  $('temporary').textContent = page?.status.temporary ? text.stopTemporary : text.temporary;
  $('permanent').disabled = busy || !available || !!page?.status.rule;
  $('permanent').textContent = text.permanent;
  $('importPreview').hidden = !pendingImport;
  $('repairBox').hidden = !needsRepair;
  if (!data) return;
  $('enabled').checked = data.enabled;
  document.querySelectorAll('input[name="mode"]').forEach(el => { el.checked = el.value === data.mode; });
  for (const key of ['dirRtl', 'textAlignRight', 'arabicFonts', 'rtlTables']) $(key).checked = data.settings[key];
  $('paragraphDirection').value = data.settings.paragraphDirection;
  $('paragraphDirection').disabled = busy || !data.settings.dirRtl;
  $('rtlTables').disabled = busy || data.mode === 'inputs';
  $('count').textContent = String(data.sites.length);
  $('empty').hidden = data.sites.length > 0;
  const list = $('sitesList'), sitesKey = JSON.stringify([lang(), data.sites]);
  if (sitesKey !== renderedSites) {
    renderedSites = sitesKey; list.replaceChildren();
    for (const site of data.sites) {
      const li = document.createElement('li'), label = document.createElement('bdi'), remove = document.createElement('button');
      label.dir = 'ltr'; label.textContent = site;
      remove.type = 'button'; remove.className = 'remove'; remove.textContent = text.remove; remove.disabled = busy;
      remove.setAttribute('aria-label', text.remove + ' ' + site);
      remove.addEventListener('click', () => change({ kind: 'remove', domain: site }));
      li.append(label, remove); list.append(li);
    }
  }
  if (pendingImport) {
    const imported = pendingImport.data;
    $('importSummary').textContent = text.summary.replace('{n}', imported.sites.length).replace('{mode}', text[imported.mode]).replace('{direction}', text[imported.settings.paragraphDirection]) + (pendingImport.legacy ? ' ' + text.legacy : '');
  }
  $('importFile').setAttribute('aria-label', text.import);
}
async function loadPage() {
  try { page = await request({ action: 'rtl:status' }); pageError = null; }
  catch (error) { page = null; pageError = error.code || 'apply'; }
}
async function load() {
  const result = await request({ action: 'rtl:read' });
  data = result.data; needsRepair = result.needsRepair;
  await loadPage();
}
async function run(task, success = 'saved') {
  if (busy) return;
  busy = true; storagePending = false; retryTask = null; $('siteInput').setAttribute('aria-invalid','false'); render(); notice(t().saving);
  let failure;
  try { await task(); } catch (error) { failure = error; }
  try {
    while (storagePending) { storagePending = false; await load(); }
  } catch (error) { failure ||= error; }
  finally { busy = false; render(); }
  if (failure) {
    retryTask = () => run(task, success);
    if (['domain','duplicate'].includes(failure.code)) { $('siteInput').setAttribute('aria-invalid','true'); $('siteInput').focus?.(); }
    notice((t().errors[failure.code] || t().errors.storage) + (failure.field ? ' (' + failure.field + ')' : ''), true);
  } else notice(t()[success]);
}
function change(patch) {
  return run(async () => {
    const result = await request({ action: 'rtl:update', ...patch });
    data = result.data; needsRepair = false;
    if (patch.kind === 'add') $('siteInput').value = '';
    if (patch.kind === 'import') pendingImport = null;
    await loadPage();
  });
}
async function previewImport(file) {
  pendingImport = null;
  if (file.size > S.MAX_FILE_BYTES) S.fail('fileSize');
  let text;
  try { text = await file.text(); } catch { S.fail('file'); }
  pendingImport = { ...S.parseImport(text), text };
}
document.addEventListener('DOMContentLoaded', () => {
  $('language').addEventListener('click', () => change({ kind: 'value', key: 'language', value: lang() === 'en' ? 'ar' : 'en' }));
  $('enabled').addEventListener('change', e => change({ kind: 'value', key: 'enabled', value: e.target.checked }));
  document.querySelectorAll('input[name="mode"]').forEach(el => el.addEventListener('change', () => change({ kind: 'value', key: 'mode', value: el.value })));
  for (const key of ['dirRtl', 'textAlignRight', 'arabicFonts', 'rtlTables', 'paragraphDirection']) {
    $(key).addEventListener('change', e => change({ kind: 'option', key, value: key === 'paragraphDirection' ? e.target.value : e.target.checked }));
  }
  $('temporary').addEventListener('click', () => {
    const enabled = !page?.status.temporary;
    run(async () => { page = await request({ action: 'rtl:temporary', enabled }); pageError = null; }, 'applied');
  });
  $('permanent').addEventListener('click', () => change({ kind: 'add', domain: page.hostname }));
  $('siteForm').addEventListener('submit', e => {
    e.preventDefault(); const domain = $('siteInput').value;
    change({ kind: 'add', domain });
  });
  $('import').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', e => {
    const file = e.target.files[0]; e.target.value = '';
    if (file) run(() => previewImport(file), 'preview');
  });
  $('cancelImport').addEventListener('click', () => { pendingImport = null; render(); notice(t().ready); });
  $('confirmImport').addEventListener('click', () => change({ kind: 'import', text: pendingImport.text }));
  $('repair').addEventListener('click', () => change({ kind: 'repair' }));
  $('retry').addEventListener('click', () => retryTask?.());
  $('export').addEventListener('click', () => run(async () => {
    const result = await request({ action: 'rtl:read' });
    data = result.data;
    const blob = new Blob([JSON.stringify(S.exportData(data), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'rtl-enforcer-settings.json';
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'downloaded'));
  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area !== 'sync') return;
    storagePending = true;
    if (!busy) run(load, 'ready');
  });
  run(load, 'ready');
});