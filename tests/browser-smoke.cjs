// Browser CSS/UI smoke checks with mocked extension APIs, not an installed-extension test.
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const browsers = {
  chrome: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  edge: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
};
const mock = `
  globalThis.fixtureState = { enabled:true, sites:['rtl.test'], mode:'full', language:'en', schemaVersion:2, settings:{dirRtl:true,paragraphDirection:'auto',textAlignRight:false,arabicFonts:true,rtlTables:false} };
  globalThis.fixtureListeners = [];
  globalThis.chrome = {
    storage: { local: { get:async()=>structuredClone(fixtureState) }, onChanged:{addListener:fn=>fixtureListeners.push(fn)} },
    runtime: {
      onMessage:{addListener:fn=>globalThis.fixtureMessage=fn},
      sendMessage:async message=>{
        if(message.action==='rtl:read')return {success:true,data:structuredClone(fixtureState),needsRepair:false};
        if(message.action==='rtl:status')return {success:true,hostname:'claude.ai',status:{enabled:fixtureState.enabled,rule:'claude.ai',temporary:false,applied:fixtureState.enabled,reason:fixtureState.enabled?'permanent':'disabled'}};
        if(message.action==='rtl:update'){
          if(message.kind==='value')fixtureState[message.key]=message.value;
          else if(message.kind==='option')fixtureState.settings[message.key]=message.value;
          else if(message.kind==='add')fixtureState.sites.push(RTLSettings.normalizeDomain(message.domain));
          else if(message.kind==='remove')fixtureState.sites=fixtureState.sites.filter(x=>x!==message.domain);
          else if(message.kind==='import')fixtureState=RTLSettings.parseImport(message.text).data;
          return {success:true,data:structuredClone(fixtureState)};
        }
        return {success:false,error:'apply'};
      }
    }
  };
  globalThis.fixtureSet = async patch=>{Object.assign(fixtureState,patch);fixtureListeners.forEach(fn=>fn(Object.fromEntries(Object.entries(patch).map(([key,newValue])=>[key,{newValue}])), 'local')); await new Promise(r=>setTimeout(r,30));};
`;
async function connect(url) {
  const socket = new WebSocket(url); let id = 0; const pending = new Map();
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data); const entry = pending.get(message.id);
    if (!entry) return; pending.delete(message.id);
    message.error ? entry.reject(Error(JSON.stringify(message.error))) : entry.resolve(message.result);
  });
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once:true }); socket.addEventListener('error', reject, { once:true }); });
  return { close: () => socket.close(), send(method, params = {}) {
    return new Promise((resolve, reject) => { const key = ++id; pending.set(key, {resolve,reject}); socket.send(JSON.stringify({id:key,method,params})); });
  }};
}
(async () => {
  const server = http.createServer(async (req, res) => {
    try {
      const rel = new URL(req.url, 'http://rtl.test').pathname;
      const file = path.resolve(root, '.' + decodeURIComponent(rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
      const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream'); res.end(await fs.readFile(file));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  try {
    for (const name of (process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(browsers))) {
      assert.ok(browsers[name], 'Unknown browser');
      const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'rtl-smoke-'));
      const child = spawn(browsers[name], ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--no-proxy-server','--host-resolver-rules=MAP rtl.test 127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'], { windowsHide:true, stdio:'ignore' });
      let client;
      try {
        let debugPort;
        for (let i=0;i<200;i++) {
          try { debugPort = Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]); break; } catch { await delay(50); }
        }
        assert.ok(debugPort, name+' did not start DevTools');
        const target = await (await fetch('http://127.0.0.1:'+debugPort+'/json/new?about:blank',{method:'PUT'})).json();
        client = await connect(target.webSocketDebuggerUrl);
        await client.send('Page.enable');
        await client.send('Page.addScriptToEvaluateOnNewDocument',{source:mock});
        await client.send('Emulation.setDeviceMetricsOverride',{width:1000,height:900,deviceScaleFactor:1,mobile:false});
        const evaluate = async expression => {
          const result=await client.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
          if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));
          return result.result.value;
        };
        const go = async rel => {
          await client.send('Page.navigate',{url:'http://rtl.test:'+port+rel});
          for(let i=0;i<100;i++){try{if(await evaluate('document.readyState==="complete"'))return;}catch{} await delay(30);}
          throw Error('navigation timed out');
        };
        const inject = async () => {
          await evaluate(await fs.readFile(path.join(root,'settings.js'),'utf8'));
          await evaluate(await fs.readFile(path.join(root,'content.js'),'utf8'));
          await delay(50);
        };
        await go('/tests/fixtures/mixed-content.html');
        const beforeCode = await evaluate('getComputedStyle(document.getElementById("code")).fontFamily');
        await inject();
        const mixed = await evaluate(`({rtl:getComputedStyle(document.getElementById('arabic')).direction,bidi:getComputedStyle(document.getElementById('english')).unicodeBidi,codeFont:getComputedStyle(document.getElementById('code')).fontFamily,codeDir:getComputedStyle(document.getElementById('code')).direction,email:getComputedStyle(document.getElementById('email')).direction,table:getComputedStyle(document.getElementById('table')).direction,attributes:fixtureAttributesUnchanged()})`);
        assert.equal(mixed.rtl,'rtl'); assert.equal(mixed.bidi,'plaintext'); assert.equal(mixed.codeFont,beforeCode); assert.equal(mixed.codeDir,'ltr'); assert.equal(mixed.email,'ltr'); assert.equal(mixed.table,'rtl'); assert.equal(mixed.attributes,true);
        const edges = await evaluate(`['arabic','english'].map(id=>{const p=document.getElementById(id),r=document.createRange();r.setStart(p.firstChild,0);r.setEnd(p.firstChild,1);const a=r.getBoundingClientRect(),b=p.getBoundingClientRect();return {left:a.left-b.left,right:b.right-a.right};})`);
        assert.ok(edges[0].right < 30, 'Arabic plaintext starts on the right');
        assert.ok(edges[1].left < 30, 'English plaintext starts on the left');
        for (const paragraphDirection of ['rtl','auto']) for (const textAlignRight of [false,true]) {
          await evaluate('fixtureSet({settings:{...fixtureState.settings,paragraphDirection:'+JSON.stringify(paragraphDirection)+',textAlignRight:'+textAlignRight+'}})');
          const modern = await evaluate(`['modernMain','modernArticle','modernSection','modernDiv','modernSpan','inlineCode'].map(id=>{const s=getComputedStyle(document.getElementById(id));return {direction:s.direction,align:s.textAlign,bidi:s.unicodeBidi};})`);
          assert.equal(await evaluate('getComputedStyle(document.body).direction'),'rtl');
          assert.ok(modern.every(s=>s.direction==='rtl'&&s.align===(textAlignRight?'right':'start')), name+': modern div/span overrides');
          for (const style of modern.filter((_s,i)=>i!==4)) assert.equal(style.bidi,paragraphDirection==='auto'?'plaintext':'isolate');
          const safe = await evaluate(`['code','codeSpan','pre','email','url','tel','number','password','mediaSvg','mediaImg','mediaVideo','mediaCanvas','mediaFrame'].map(id=>{const s=getComputedStyle(document.getElementById(id));return {direction:s.direction,bidi:s.unicodeBidi,transform:s.transform};})`);
          assert.ok(safe.every(s=>s.direction==='ltr'&&s.bidi==='isolate'&&s.transform==='none'), name+': code, technical fields and media stay protected');
          assert.equal(await evaluate('getComputedStyle(document.getElementById("code")).fontFamily'),beforeCode);
          if (textAlignRight) assert.equal(await evaluate('getComputedStyle(document.getElementById("codeSpan")).textAlign'),'left');
          assert.equal(await evaluate('getComputedStyle(document.querySelector("#table td")).unicodeBidi'),paragraphDirection==='auto'?'plaintext':'isolate');
          assert.equal(await evaluate('fixtureAttributesUnchanged()'),true);
        }
        await evaluate("fixtureSet({settings:{...fixtureState.settings,paragraphDirection:'auto',textAlignRight:false}})");
        await evaluate(`document.getElementById('add').click()`);
        assert.equal(await evaluate(`getComputedStyle(document.querySelector('#dynamic p')).unicodeBidi`),'plaintext');
        await evaluate('fixtureSet({enabled:false})');
        assert.equal(await evaluate(`getComputedStyle(document.getElementById('arabic')).direction`),'ltr');
        assert.equal(await evaluate('fixtureAttributesUnchanged()'),true);
        await go('/tests/fixtures/editors.html'); await inject();
        for (const mode of ['inputs','full']) {
          await evaluate('fixtureSet({mode:'+JSON.stringify(mode)+'})');
          assert.equal(await evaluate('getComputedStyle(document.body).direction'),mode==='full'?'rtl':'ltr');
          for (const id of ['editable','editArabic','editEnglish','emptyEditable','plaintext','textbox','textarea','textInput']) assert.equal(await evaluate('getComputedStyle(document.getElementById('+JSON.stringify(id)+')).unicodeBidi'),'plaintext',name+': '+mode+' '+id);
          for (const id of ['monaco','cmOld','cmNew','editableCode','technicalRole']) assert.equal(await evaluate('getComputedStyle(document.getElementById('+JSON.stringify(id)+')).direction'),'ltr',name+': protected '+id);
        }
        assert.equal(await evaluate('fixtureAttributesUnchanged()'),true);
        await client.send('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:false});
        await go('/popup.html'); await delay(100);
        assert.equal(await evaluate('document.querySelector("#pageStatus").textContent'),'Enabled by a saved website rule.');
        await fs.mkdir(path.join(root,'qa'),{recursive:true});
        const englishScreenshot=await client.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
        await fs.writeFile(path.join(root,'qa',name+'-popup-en-light.png'),Buffer.from(englishScreenshot.data,'base64'));
        await evaluate('document.getElementById("language").click()'); await delay(100);
        assert.equal(await evaluate('document.documentElement.dir'),'rtl');
        assert.equal(await evaluate('document.documentElement.scrollWidth<=390'),true);
        assert.equal(await evaluate('document.querySelector("details")===null'),true);
        const visibleOptions = await evaluate(`['dirRtl','paragraphDirection','textAlignRight','arabicFonts','rtlTables'].every(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom<=600;})`);
        assert.equal(visibleOptions,true,'all text options visible without expanding a panel');
        for (const width of [320,380]) {
          await client.send('Emulation.setDeviceMetricsOverride',{width,height:600,deviceScaleFactor:2,mobile:false});
          assert.equal(await evaluate('document.documentElement.scrollWidth<='+width),true,'no horizontal overflow at '+width);
          assert.equal(await evaluate(`['enabled','paragraphDirection','siteInput','temporary','permanent','import','export'].every(id=>{const r=document.getElementById(id).getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})`),true,'controls remain inside the viewport');
          assert.equal(await evaluate(`getComputedStyle(document.querySelector('h1')).whiteSpace`),'nowrap');
        }
        await client.send('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:false});
        for (const theme of ['light','dark']) {
          await client.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme}]});
          const metrics=await client.send('Page.getLayoutMetrics');
          const screenshot=await client.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,clip:{x:0,y:0,width:390,height:metrics.cssContentSize.height,scale:1}});
          await fs.writeFile(path.join(root,'qa',name+'-popup-ar-'+theme+'.png'),Buffer.from(screenshot.data,'base64'));
        }
        console.log('PASS '+name+': actual CSS cascade, mixed/editable paragraphs in both modes, protected code/fields, dynamic content, removal, DOM attributes, popup Arabic/light/dark and width (mock Chrome APIs).');
      } finally {
        client?.close(); child.kill();
        // Windows may briefly retain profile locks; leave the isolated profile for OS temp cleanup.
        console.log('Temporary browser profile: '+profile);
      }
    }
  } finally { server.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});