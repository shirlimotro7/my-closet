'use strict';
// Shared test setup: a static server for the app, synthetic images, and mocks for
// Gemini and Firebase, so the tests never call a real service or use a real photo.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

function startServer() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ server, url: `http://127.0.0.1:${server.address().port}/` })));
}

// draws simple pictures in the browser: a "person", a "look" and a "garment"
async function makeImages(browser) {
  const page = await browser.newPage();
  const draw = (type, w, h, color) => page.evaluate(({ type, w, h, color }) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = '#f3eefc'; x.fillRect(0, 0, w, h);
    x.fillStyle = color; x.beginPath(); x.arc(w / 2, h * .2, w * .12, 0, 7); x.fill(); x.fillRect(w * .3, h * .33, w * .4, h * .55);
    return c.toDataURL(type, .9).split(',')[1];
  }, { type, w, h, color });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'closet-test-'));
  const out = {};
  for (const [name, type, w, h, color] of [['person.jpg', 'image/jpeg', 600, 900, '#e0479e'], ['look.jpg', 'image/jpeg', 600, 900, '#7a5bd6'], ['result.png', 'image/png', 600, 900, '#38b6c9']]) {
    const b64 = await draw(type, w, h, color);
    out[name.split('.')[0]] = path.join(dir, name);
    out[name.split('.')[0] + 'B64'] = b64;
    fs.writeFileSync(out[name.split('.')[0]], Buffer.from(b64, 'base64'));
  }
  await page.close();
  return out;
}

const reply = obj => ({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] } });

// Gemini mock: answers by what the prompt asks for. `log` records the calls.
function geminiMock(img, opts = {}) {
  const log = { images: 0, searches: [], prompts: [] };
  const handler = async route => {
    const url = route.request().url();
    if (url.includes('/models?') || /\/models$/.test(url.split('?')[0])) return route.fulfill({ json: { models: [] } });
    const j = route.request().postDataJSON() || {};
    const t = j.contents?.[0]?.parts?.at(-1)?.text || '';
    log.prompts.push(t);
    if (j.generationConfig?.responseModalities) { log.images++; return route.fulfill({ json: { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: img.resultB64 } }] } }] } }); }
    if (/Open each of these URLs/.test(t)) {
      // link check: URLs that contain "broken" are reported as not found
      const urls = [...t.matchAll(/^\d+\. (\S+)/gm)].map(m => m[1]);
      log.checked = (log.checked || []).concat(urls);
      return route.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify({ pages: urls.map(url => ({ url, ok: !/broken/.test(url) })) }) }] },
        urlContextMetadata: { urlMetadata: urls.map(u => ({ retrievedUrl: u, urlRetrievalStatus: /broken/.test(u) ? 'URL_RETRIEVAL_STATUS_ERROR' : 'URL_RETRIEVAL_STATUS_SUCCESS' })) } }] } });
    }
    if (j.tools) {
      log.searches.push(t);
      if (/Amazon search results page/.test(t)) return route.fulfill(reply({ products: [] }));
      return route.fulfill(reply(opts.products ? opts.products(t) : { products: [{ title: 'מכנסיים', store: 'זארה', price: '₪199', url: 'https://www.zara.com/il/he/p1', image: '', why: 'x' }] }));
    }
    if (/Create \d+ distinct outfits/.test(t)) {
      const ids = [...t.matchAll(/^(\w+) \|/gm)].map(m => m[1]);
      return route.fulfill(reply({ looks: [{ title: 'לוק', itemIds: ids.slice(0, 3), why: 'מתאים', tip: 'טיפ', missing: null }] }));
    }
    if (/running a "swipe" game/.test(t)) {
      const ids = [...t.matchAll(/^(\w+) \|/gm)].map(m => m[1]).filter(x => x !== 'id');
      return route.fulfill(reply({ looks: [
        { title: 'לוק מהארון', style: 'classic', itemIds: ids.slice(0, 2), new: null, why: 'קלאסי' },
        { title: 'לוק עם חדש', style: 'romantic', itemIds: ids.slice(0, 1), new: { name: 'חצאית סאטן ורודה', description: 'מידי', category: 'חצאית', color: '#ff8fc0', query: 'women pink satin skirt' }, why: 'רומנטי' },
        { title: 'לוק שלישי', style: 'street', itemIds: ids.slice(1, 2), new: null, why: 'רחוב' }] }));
    }
    if (/describe the client's style DNA/.test(t)) return route.fulfill(reply({ dna: [{ style: 'רומנטית', pct: 60 }, { style: 'קלאסית', pct: 40 }], summary: 'את אוהבת רכות', taste: 'loves soft romantic pieces', buy: [{ name: 'חצאית סאטן ורודה', description: 'מידי', category: 'חצאית', query: 'women pink satin skirt', why: 'עם החולצה הלבנה (itm00001) והמכנסיים itm00002.' }] }));
    if (/You are a fashion cataloguer/.test(t) && opts.found) return route.fulfill(reply({ productPhoto: false, items: opts.found }));
    if (/clothing the client loved/.test(t)) return route.fulfill(reply(opts.detect || { dept: 'women', items: [
      { name: 'חולצה לבנה', description: '', category: '', query: 'white shirt', brand: '', color: 'white' },
      { name: 'מכנסיים כחולים', description: '', category: '', query: 'blue pants', brand: '', color: 'blue' }] }));
    return route.fulfill(reply({ name: 'חולצה', category: 'חולצה', colors: [], style: [], seasons: [], occasions: [] }));
  };
  return { log, handler };
}

// Firebase mock (app, auth, firestore modules) backed by an in-memory object
function firebaseMock(data, uid = 'u1') {
  const state = { data, gets: [], sets: [] };
  const mod = {
    app: 'export const initializeApp=()=>({})',
    auth: `export const getAuth=()=>({});export const getRedirectResult=async()=>null;export const onAuthStateChanged=(a,f)=>{setTimeout(()=>f({uid:'${uid}'}));return()=>{}};export const signOut=async()=>{}`,
    firestore: `const DATA=window.__FS;
      export const initializeFirestore=()=>({});export const getFirestore=()=>({});
      export const doc=(db,...p)=>({p});export const collection=(db,...p)=>({p});
      export const getDocs=async c=>({docs:Object.entries(DATA[c.p[2]]||{}).map(([id,d])=>({id,data:()=>d}))});
      export const getDoc=async d=>{window.__gets.push(d.p.join('/'));window.__conc=(window.__conc||0)+1;window.__maxConc=Math.max(window.__maxConc||0,window.__conc);if(window.__delay)await new Promise(r=>setTimeout(r,window.__delay));window.__conc--;const v=d.p.length>3?(DATA[d.p[2]]||{})[d.p[3]]:{};return{exists:()=>!!v,data:()=>v}};
      export const setDoc=async(d,v)=>{window.__sets.push(d.p.join('/'));(DATA[d.p[2]]||={})[d.p[3]]=v};
      export const deleteDoc=async d=>{delete (DATA[d.p[2]]||{})[d.p[3]]};`,
    // Cloud Functions: credits are counted in window.__CR; 'ai' forwards to the (mocked) Gemini API
    functions: `export const getFunctions=()=>({});
      export const httpsCallable=(f,name)=>async data=>{
        const C=window.__CR||(window.__CR={granted:20,used:0});(window.__calls||=[]).push(name);
        const st=()=>({granted:C.granted,used:C.used,left:Math.max(0,C.granted-C.used)});
        if(name==='credits')return{data:st()};
        if(data.kind==='image'){if(C.used>=C.granted){const e=new Error('NO_CREDITS');e.code='functions/resource-exhausted';e.details=st();throw e}C.used++}
        const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+(data.model||'gemini-flash-latest')+':generateContent',{method:'POST',body:JSON.stringify(data.body)});
        return{data:{res:await r.json(),credits:st()}}};`,
  };
  return { state, mod };
}

async function launch() { return chromium.launch(); }

// a fresh app context. cloud: in-memory account data (or null for a guest)
async function newApp(browser, base, img, { cloud = null, gemini = {}, viewport = { width: 390, height: 844 }, noUid = false, lang = 'he', timezoneId, locale } = {}) {
  const ctx = await browser.newContext({ viewport, ...(timezoneId ? { timezoneId } : {}), ...(locale ? { locale } : {}) });
  // tests run in Hebrew unless they ask for English, or for 'auto' to test the detection
  if (lang !== 'auto') await ctx.addInitScript(l => { if (!localStorage.getItem('lookli-lang')) localStorage.setItem('lookli-lang', l); }, lang);
  const g = geminiMock(img, gemini);
  const errors = [];
  let fb = null;
  if (cloud) {
    fb = firebaseMock(cloud);
    await ctx.addInitScript(([data, noUid]) => { if (!noUid) localStorage.setItem('closet-uid', 'u1'); window.__FS = data; window.__gets = []; window.__sets = []; }, [cloud, noUid]);
  }
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.FIREBASE_CONFIG=' + (cloud ? '{apiKey:"test"}' : 'null') }));
  await ctx.route('https://www.gstatic.com/firebasejs/**', r => { const m = r.request().url().match(/firebase-(\w+)\.js/)[1]; r.fulfill({ contentType: 'text/javascript', body: fb.mod[m] }); });
  await ctx.route('https://generativelanguage.googleapis.com/**', g.handler);
  await ctx.route(/^https:\/\/(api\.microlink\.io|api\.open-meteo\.com|geocoding-api\.open-meteo\.com)\//, r => r.fulfill({ json: {} }));
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept(d.type() === 'prompt' ? 'אני' : undefined));
  let n = 0;
  // navigate with a fresh query so the page really reloads (a hash change alone does not)
  const open = async (hash = '') => { await page.goto(`${base}?t=${++n}${hash ? '#' + hash : ''}`); await page.waitForTimeout(400); };
  return { ctx, page, gemini: g.log, errors, open, dbName: cloud ? 'my-closet-u1' : 'my-closet' };
}

// write straight into the app's IndexedDB (call after the app opened it once)
async function seed(page, dbName, entries) {
  await page.evaluate(async ({ dbName, entries }) => {
    const db = await new Promise(r => { const q = indexedDB.open(dbName); q.onsuccess = () => r(q.result); });
    for (const [store, key, value] of entries) {
      let v = value;
      if (v && v.__b64) { const s = atob(v.__b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); v = new Blob([a], { type: v.type }); }
      await new Promise(r => { const t = db.transaction(store, 'readwrite'); t.objectStore(store).put(v, key); t.oncomplete = r; });
    }
    db.close();
  }, { dbName, entries });
}
async function read(page, dbName, store, key) {
  return page.evaluate(async ({ dbName, store, key }) => {
    const db = await new Promise(r => { const q = indexedDB.open(dbName); q.onsuccess = () => r(q.result); });
    const v = await new Promise(r => { const o = db.transaction(store).objectStore(store); const q = key === undefined ? o.getAll() : o.get(key); q.onsuccess = () => r(q.result); });
    db.close(); return v;
  }, { dbName, store, key });
}

const item = (id, img, extra = {}) => ({ id, name: 'חולצה', category: 'חולצה', img, cut: img, created: 1, colors: [], style: [], seasons: [], occasions: [], ...extra });

module.exports = { startServer, makeImages, launch, newApp, seed, read, item };
