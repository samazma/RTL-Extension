---
layout: default
title: RTL Enforcer Privacy Policy
permalink: /PRIVACY.html
---

# RTL Enforcer — Privacy Policy / سياسة الخصوصية

[English](#en) | [العربية](#ar)

<a id="en"></a>

<div lang="en" dir="ltr" markdown="1">

## English

Last updated: November 29, 2026. This policy covers version 1.1.1 and later while the described behavior remains unchanged. Developer: Sam Azma.

### Core commitment

The extension does not send user data, settings, or browsing content to the developer or any other party. It makes no network requests and uses no developer server, analytics, advertising, tracking services, or remotely loaded code or fonts. Local-only storage without Google Sync begins with version 1.1.1.

### Information handled and its purpose

The extension uses a page hostname to match saved website rules and determine where to apply text settings. When you open the popup or request temporary application, it checks the active tab URL to extract the hostname and confirm that the page is supported. It does not retain browsing history, a list of all visited pages, full page URLs, or page titles. It retains only text preferences, language, enabled state, and the website domains in your settings, including defaults and domains you add or import.

### Page content and sensitive fields

Direction, alignment, and font changes are applied through CSS. The extension does not read website field values, messages, or passwords; extract page content; take screenshots; or record keystrokes. Technical fields, code elements, and code editors are excluded from text changes under the extension rules.

### Storage, retention, and deletion

Preferences and saved domains are stored only in chrome.storage.local in the browser profile on your device. This version does not use chrome.storage.sync or synchronize data between devices. Settings remain until you change or remove them or uninstall the extension. You can remove individual domains, import replacement settings, clear extension data, or uninstall. Independent operating-system or browser-profile backups are outside the extension and may follow your own backup settings.

### Import and export

Export creates a local JSON file only when you request it. It contains preferences, saved domains, version metadata, and an export timestamp, without page content or passwords. Import reads only the file you choose, validates it, and shows a preview before replacing settings locally. Files are not uploaded to a server. Saving an export to a cloud-synced folder or sharing it later is your separate choice.

### Permissions

storage saves preferences locally. activeTab lets the extension work with the current tab at your request. scripting runs locally bundled extension files on a page when needed. Website access matches page hostnames against saved rules and automatically applies CSS on saved websites; it is not used to collect or transmit browsing content.

### Sharing and limited use

The developer does not sell, share, or transfer extension user data and operates no server that receives such data. Information processed locally is used only for the user-facing text-direction features. It is not used for advertising, profiling, credit decisions, or purposes unrelated to the extension functionality. This use follows the Chrome Web Store User Data Policy, including the Limited Use requirements.

### Older versions and policy scope

Earlier versions used Google Sync for preferences and saved domains. Version 1.1.1 does not read or automatically delete that old account data. You may transfer settings by exporting JSON from the old version and importing it into the new one, and manage any old Google-held copy through browser or account settings. This policy covers extension behavior; browser, store, visited-website services, and independent device backups have their own practices.

### Contact and changes

Use the project page or GitHub Issues links below for questions or assistance. Do not include passwords, sensitive settings, or private content. Opening GitHub or submitting an issue is your own action and is subject to GitHub policies; the extension sends it no data automatically. This policy will be updated when practices change, including its effective date and applicable version.

Project: [RTL-Extension on GitHub](https://github.com/samazma/RTL-Extension)

Contact: [GitHub Issues](https://github.com/samazma/RTL-Extension/issues)

</div>

---

<a id="ar"></a>

<div lang="ar" dir="rtl" markdown="1">

## العربية

آخر تحديث: 29 نوفمبر 2026. تنطبق هذه السياسة على الإصدار 1.1.1 وما بعده ما دام السلوك الموصوف لم يتغير. المطوّر: Sam Azma.

### الالتزام الأساسي

تعمل الإضافة دون إرسال بيانات المستخدم أو إعداداته أو محتوى تصفحه إلى المطوّر أو أي جهة أخرى. لا تنفذ طلبات شبكة، ولا تستخدم خوادم للمطوّر أو خدمات تحليل أو إعلانات أو أدوات تتبع أو كودًا وخطوطًا محمّلة عن بعد. يبدأ الالتزام بالتخزين المحلي دون Google Sync في الإصدار 1.1.1.

### ما تتعامل معه الإضافة ولماذا

تستخدم الإضافة نطاق الصفحة لمطابقته مع قواعد المواقع وتحديد موضع تطبيق إعدادات النص. عند فتح نافذتها أو طلب التطبيق المؤقت، تفحص عنوان التبويب الحالي لاستخراج النطاق والتحقق من أن الصفحة مدعومة. لا تحفظ سجل تصفح أو قائمة بكل الصفحات التي تزورها، ولا تحفظ العناوين الكاملة أو عناوين الصفحات. تحفظ فقط إعدادات النص واللغة والتفعيل والنطاقات الموجودة في قائمتك، سواء كانت إعدادات افتراضية أو أدخلتها أو استوردتها بنفسك.

### المحتوى والحقول الحساسة

تعمل تغييرات الاتجاه والمحاذاة والخط عبر CSS. لا تقرأ الإضافة قيم حقول المواقع أو نصوص الرسائل أو كلمات المرور، ولا تستخرج محتوى الصفحات أو تصوّرها أو تسجّل ضغطات المفاتيح. تُستثنى حقول تقنية وعناصر الكود ومحرراته من تغييرات النص وفق قواعد الإضافة.

### التخزين والاحتفاظ والحذف

تُحفظ الإعدادات وقائمة المواقع في chrome.storage.local داخل ملف المتصفح على جهازك فقط. لا تستخدم هذه النسخة chrome.storage.sync ولا تزامن البيانات بين الأجهزة. تظل الإعدادات محفوظة إلى أن تعدّلها أو تحذفها أو تزيل الإضافة. يمكنك إزالة نطاق من القائمة، أو استيراد ملف إعدادات بديل، أو مسح بيانات الإضافة أو إزالتها. النسخ الاحتياطية المستقلة لنظام التشغيل أو ملف المتصفح ليست من عمل الإضافة وقد تخضع لإعداداتك الخاصة.

### الاستيراد والتصدير

يحدث تصدير الإعدادات إلى ملف JSON محلي بطلبك فقط. يتضمن الملف إعدادات النص وقائمة المواقع وبيانات الإصدار ووقت التصدير؛ لا يتضمن محتوى الصفحات أو كلمات المرور. يقرأ الاستيراد الملف الذي تختاره فقط، ويتحقق منه ويعرض معاينة قبل استبدال الإعدادات محليًا. لا تُرفع الملفات إلى خادم. حفظ ملف التصدير في مجلد سحابي أو مشاركته لاحقًا قرار مستقل منك.

### الصلاحيات

storage لحفظ الإعدادات محليًا. activeTab للتعامل مع التبويب الحالي عند طلبك. scripting لتشغيل ملفات الإضافة المحلية في الصفحة عند الحاجة. يتيح الوصول للمواقع مطابقة نطاق الصفحة مع قائمتك وتطبيق CSS تلقائيًا على المواقع المحفوظة؛ لا يُستخدم لجمع محتوى التصفح أو إرساله.

### المشاركة والاستخدام المحدود

لا يبيع المطوّر بيانات المستخدم ولا يشاركها أو ينقلها إلى جهات أخرى، ولا يملك خادمًا يستقبل بيانات الإضافة. ما يُعالج محليًا يُستخدم فقط لتنفيذ وظائف اتجاه النص التي تظهر للمستخدم، ولا يُستخدم للإعلانات أو بناء ملفات شخصية أو اتخاذ قرارات ائتمانية أو أغراض أخرى غير وظائف الإضافة. يلتزم هذا الاستخدام بسياسة بيانات المستخدم في Chrome Web Store، بما فيها متطلبات الاستخدام المحدود.

### الإصدارات القديمة ونطاق السياسة

كانت الإصدارات السابقة تستخدم Google Sync لحفظ الإعدادات والنطاقات. لا يقرأ الإصدار 1.1.1 تلك البيانات ولا يحذفها تلقائيًا من حسابك. يمكنك نقلها اختياريًا بتصدير JSON من الإصدار القديم ثم استيراده في الجديد، وإدارة أي نسخة سابقة محفوظة لدى Google من إعدادات المتصفح أو الحساب. هذه السياسة تخص تصرفات الإضافة؛ خدمات المتصفح والمتجر والمواقع التي تزورها وسياسات نسخ جهازك الاحتياطية مستقلة عنها.

### التواصل والتغييرات

للاستفسارات أو طلب المساعدة استخدم صفحة المشروع أو افتح مسألة على GitHub عبر الروابط أدناه. لا ترفق كلمات مرور أو إعدادات حساسة أو محتوى خاصًا. فتح GitHub أو إرسال مسألة يتم بمبادرتك ويخضع لسياسة GitHub؛ لا ترسل الإضافة إليه أي بيانات تلقائيًا. ستُحدّث هذه السياسة عند تغير الممارسات، مع تعديل تاريخ التحديث ونطاق الإصدار.

المشروع: [RTL-Extension على GitHub](https://github.com/samazma/RTL-Extension)

التواصل: [GitHub Issues](https://github.com/samazma/RTL-Extension/issues)

</div>
