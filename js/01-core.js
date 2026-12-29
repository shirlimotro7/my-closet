'use strict';
// never inside another site's frame (clickjacking): GitHub Pages cannot send a frame header, so the page leaves the frame
if(window.top!==window.self){try{window.top.location.replace(location.href)}catch(e){document.documentElement.innerHTML=''}}
/* Constants, small helpers, IndexedDB storage and app state. */
/* ======================= constants ======================= */
const CATS=['חולצה','טופ','סוודר','ז׳קט','מעיל','שמלה','חצאית','מכנסיים','ג׳ינס','אוברול','נעליים','תיק','כובע','צעיף','חגורה','תכשיט','משקפיים','בגד ים','אחר'];
const SEASONS=['אביב','קיץ','סתיו','חורף'];
const OCC=['יומיומי','עבודה','ערב','אירוע חגיגי','דייט','ספורט','חופשה וחוף','בית'];
const STYLES=['קלאסי','מינימליסטי','קז׳ואל','רומנטי','בוהו','ספורטיבי','אדג׳י','אלגנטי','וינטג׳','טרנדי','סטריט'];
const STORES={'זארה':'zara.com/il','פול אנד בר':'pullandbear.com/il','טרמינל איקס':'terminalx.com','ברשקה':'bershka.com/il','מנגו':'mango.com/il','H&M':'hm.com/il','קסטרו':'castro.com','פוקס':'fox.co.il','סטרדיווריוס':'stradivarius.com/il','מאסימו דוטי':'massimodutti.com/il','סטורי':'','פלאן בי':'','רונן חן':'','רנואר':'renuar.co.il','ASOS':'asos.com','אמזון':'amazon.com','Amazon':'amazon.com','שיין':'shein.com','Shein':'shein.com','Revolve':'revolve.com','Nordstrom':'nordstrom.com'};
const DEFAULT_RULES=trLines(`1. לוק שלם הוא שמלה או אוברול, או חלק עליון וחלק תחתון. מוסיפים נעליים אם יש בארון, ושכבה עליונה כשקריר.
2. פלטה: עד שלושה צבעים עיקריים, בסיס ניטרלי אחד, ולכל היותר צבע מודגש אחד. חזרה על צבע (למשל בתיק ובנעליים) מחברת את הלוק.
3. פרופורציות: פריט רחב לצד פריט צמוד. מכנסיים או חצאית בגזרה גבוהה הולכים עם חלק עליון קצר או מוכנס.
4. רמת הלבוש מתאימה לאירוע, והבדים מתאימים לעונה ולמזג האוויר.
5. שילוב של טקסטורה מחוספסת ועדינה מוסיף עניין.
6. אקססוריז: אחד או שניים בכל לוק, לא יותר.
7. שלוש הצעות שונות: אחת בטוחה, אחת מעניינת ואחת נועזת.
8. ממליצים לקנות פריט רק כשהוא באמת משלים או משדרג את הלוק.`);
const PROFILE0={style:'',stores:LANG==='hi'?'Myntra, Ajio, Zara, H&M':LANG==='en'?'Zara, H&M, Mango, ASOS':'זארה, פול אנד בר, טרמינל איקס',budget:'',rules:DEFAULT_RULES,city:''};
// newest version first; "preview" builds only when nothing stable exists
const IMG_PREF=[/^gemini-([\d.]+)-flash-image$/,/^gemini-([\d.]+)-flash-image/,/^gemini-([\d.]+)-.*image/];
const TXT_PREF=[/^gemini-([\d.]+)-flash$/,/^gemini-([\d.]+)-flash-lite$/,/^gemini-([\d.]+)-flash/,/^gemini-flash-latest$/,/^gemini-([\d.]+)/];
const API='https://generativelanguage.googleapis.com/v1beta';

/* ======================= helpers ======================= */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const num=v=>Number.isFinite(+v)?+v:0;
const hex=h=>/^#[0-9a-f]{6}$/i.test(h||'')?h:'#999999';
const str=(v,n=80)=>String(v??'').slice(0,n);
const arr=v=>Array.isArray(v)?v:[];
const pad=n=>String(n).padStart(2,'0');
const today=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const heDate=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(LANG==='hi'?'hi-IN':LANG==='en'?'en-US':'he-IL',{weekday:'long',day:'numeric',month:'long'})};
const daysSince=s=>{if(!s)return Infinity;const[y,m,d]=s.split('-').map(Number);return Math.floor((Date.now()-new Date(y,m-1,d))/864e5)};
const MOBILE=/iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&matchMedia('(pointer:coarse)').matches);
const ANDROID=/Android/i.test(navigator.userAgent);
const AMZAPP='<span class="papp" role="button" tabindex="0" data-amzapp>פתיחה באפליקציית אמזון</span>';
const httpsOnly=u=>/^https:\/\//i.test(u||'')?u:'';
// saved search results are put back as HTML: keep only safe tags, attributes and links
const SAFE_ON='this.remove()';
function safeHTML(h){
  const t=document.createElement('template');t.innerHTML=String(h||'');
  t.content.querySelectorAll('script,iframe,frame,object,embed,style,link,meta,base,form,svg,math').forEach(n=>n.remove());
  t.content.querySelectorAll('*').forEach(el=>[...el.attributes].forEach(a=>{
    const n=a.name.toLowerCase(),v=a.value.trim();
    if(n.startsWith('on')){if(!(n==='onerror'&&v===SAFE_ON))el.removeAttribute(a.name);return}
    if(/^(href|src|srcset|action|formaction|xlink:href|poster|background)$/.test(n)&&!/^(https:|blob:|#)/i.test(v))el.removeAttribute(a.name);
    if(n==='style'&&/url\s*\(|expression|javascript:/i.test(v))el.removeAttribute(a.name);
  }));
  return t.innerHTML;
}
const cleanWL=l=>arr(l).filter(w=>w&&typeof w==='object').map(w=>({...w,url:httpsOnly(w.url),image:httpsOnly(w.image)}));
// anonymous usage events (Google Analytics): which feature was used, never photos, names or text
function track(name,params){try{if(window.gtag)gtag('event',name,params||{})}catch(e){}}
let tt;function toast(m){const t=$('#toast');t.textContent=m;clearTimeout(tt);if(m)tt=setTimeout(()=>t.textContent='',3500)}
// a friendly invitation instead of asking for a key: guests are invited to sign in for the free pictures
const keyMsg=()=>CLOUD.uid?'':'🎁 כל משתמשת חדשה מקבלת <b>20 תמונות AI בחינם</b>! <a href="#settings">מתחברים עם Google</a> ומתחילים לעצב.';
/* free credits from the app's own server, for signed-in accounts without a personal key */
const FREE={granted:0,used:0,left:0};
const FREEK=()=>'closet-free-'+(CLOUD.uid||'');
try{Object.assign(FREE,JSON.parse(localStorage.getItem(FREEK())||'{}'))}catch{}
const useFree=()=>!S.settings.key&&!!CLOUD.uid&&FREE.granted>0;
const hasAI=()=>!!S.settings.key||useFree();
const bannerOff=()=>banner(hasAI()?'':keyMsg());
function banner(html){$('#banner').innerHTML=html;$('#bannerWrap').hidden=!html}
function confirmBtn(btn,fn){if(btn.dataset.sure){delete btn.dataset.sure;fn();return}const o=btn.textContent;btn.dataset.sure=1;btn.textContent='בטוחה? לחצי שוב';setTimeout(()=>{if(btn.dataset.sure){delete btn.dataset.sure;btn.textContent=o}},3500)}
const opts=(list,first)=>(first?`<option value="">${esc(first)}</option>`:'')+list.map(x=>`<option>${esc(x)}</option>`).join('');
const busy=m=>`<div class="box"><p class="st">${esc(m)}</p><div class="bar"><i></i></div></div>`;

/* ======================= storage (IndexedDB) ======================= */
const STORES_DB=['items','boards','wear','blobs','kv'];
let dbp=null;
function idbNamed(name){return new Promise((res,rej)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{for(const s of STORES_DB)if(!r.result.objectStoreNames.contains(s))r.result.createObjectStore(s)};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function idb(){return dbp||=idbNamed(CLOUD.dbName())}
async function tx(store,mode,fn){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction(store,mode),q=fn(t.objectStore(store));t.oncomplete=()=>res(q&&'result' in q?q.result:undefined);t.onerror=t.onabort=()=>rej(t.error)})}
const dget=(s,k)=>tx(s,'readonly',o=>o.get(k));
const rput=(s,k,v)=>tx(s,'readwrite',o=>o.put(v,k));
const rdel=(s,k)=>tx(s,'readwrite',o=>o.delete(k));
const dput=async(s,k,v)=>{const r=await rput(s,k,v);CLOUD.put(s,k);return r};
const ddel=async(s,k)=>{const r=await rdel(s,k);CLOUD.del(s,k);return r};
const dall=s=>tx(s,'readonly',o=>o.getAll());
const dkeys=s=>tx(s,'readonly',o=>o.getAllKeys());
const urls=new Map();
const RAW={get:(s,k)=>dget(s,k),put:rput,del:rdel,keys:s=>dkeys(s)};
CLOUD.setLocal(RAW);
async function putBlob(b){const id=newId();const plain=b instanceof File?new Blob([await b.arrayBuffer()],{type:b.type||'image/jpeg'}):b;await dput('blobs',id,plain);return id}
const fetching=new Map();
async function blobUrl(id){if(!id)return'';if(urls.has(id))return urls.get(id);let b=await dget('blobs',id);if(!b&&CLOUD.uid){if(!fetching.has(id))fetching.set(id,CLOUD.getBlob(id).finally(()=>setTimeout(()=>fetching.delete(id),60000)));b=await fetching.get(id)}if(!b)return'';const u=URL.createObjectURL(b);urls.set(id,u);return u}
async function hydrate(root=document){await Promise.all([...root.querySelectorAll('img[data-blob]')].map(async im=>{const id=im.dataset.blob;im.removeAttribute('data-blob');const u=await blobUrl(id);if(u){im.addEventListener('error',()=>{im.removeAttribute('src');im.classList.add('noimg');im.dispatchEvent(new Event('noimg',{bubbles:true}))},{once:true});im.src=u}else im.classList.add('noimg')}))}

/* ======================= state ======================= */
const S={items:[],boards:[],wear:[],profile:{...PROFILE0},settings:{key:'',mImage:'',mText:'',images:0,textCalls:0},f:{cat:'',q:'',season:'',occ:'',sort:'new'},anchor:null};
const saveSettings=()=>dput('kv','settings',S.settings);
/* new closets: progress to the first look (3 items), then one tap to get it */
const FIRST_AT=3;
function renderFirst(){
  const n=S.items.length,done=localStorage.getItem('lookli-first-look')||localStorage.getItem('lookli-first-hide');
  document.querySelectorAll('.firstlook').forEach(el=>{
    const inCloset=!!el.closest('#v-closet');
    if(done||(inCloset&&!n)){el.innerHTML='';return}
    if(n<FIRST_AT){const left=FIRST_AT-n;
      el.innerHTML=`<div class="box firstbox"><p><b>${left===1?'עוד בגד אחד ותקבלי את הלוק הראשון שלך ✨':`עוד ${left} בגדים ותקבלי את הלוק הראשון שלך ✨`}</b></p>
        <div class="freebar" role="progressbar" aria-valuemin="0" aria-valuemax="${FIRST_AT}" aria-valuenow="${n}" aria-label="התקדמות ללוק הראשון"><i style="width:${Math.round(100*n/FIRST_AT)}%"></i></div>
        <p class="small muted">כל תמונה של אאוטפיט מוסיפה כמה בגדים בבת אחת.</p></div>`;return}
    if(!localStorage.getItem('lookli-first-ready')){localStorage.setItem('lookli-first-ready','1');track('first_look_ready',{items:n})}
    el.innerHTML=`<div class="box firstbox ready"><p><b>🎉 הארון מוכן ללוק הראשון שלך!</b></p><p class="small">הסטייליסטית תרכיב לך לוקים מהבגדים שהעלית.</p>
      <div class="row"><button class="primary" data-firstgo>לקבל את הלוק הראשון</button><button data-firsthide>הסתרה</button></div></div>`;
  });
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-firstgo]')){location.hash='stylist';setTimeout(()=>{const g=document.getElementById('go');if(g&&!g.disabled)g.click()},250)}
  if(e.target.closest('[data-firsthide]')){localStorage.setItem('lookli-first-hide','1');renderFirst()}
});
async function saveItem(it){await dput('items',it.id,it);const i=S.items.findIndex(x=>x.id===it.id);i<0?S.items.unshift(it):S.items[i]=it;renderCloset();renderToday()}
async function removeItem(it){await ddel('items',it.id);for(const b of[it.img,it.cut,it.src])if(b)ddel('blobs',b).catch(()=>{});S.items=S.items.filter(x=>x.id!==it.id);renderCloset();renderToday()}
async function saveBoard(b){await dput('boards',b.id,b);const i=S.boards.findIndex(x=>x.id===b.id);i<0?S.boards.unshift(b):S.boards[i]=b}
async function saveWear(w){await dput('wear',w.id,w);const i=S.wear.findIndex(x=>x.id===w.id);i<0?S.wear.push(w):S.wear[i]=w;renderToday();renderCloset()}

/* ======================= accessibility menu ======================= */
const A11YK='closet-a11y';
const a11y=(()=>{try{return JSON.parse(localStorage.getItem(A11YK)||'{}')}catch{return{}}})();
function applyA11y(){const c=document.documentElement.classList;
  c.remove('a11y-big1','a11y-big2','a11y-big3');if(a11y.big)c.add('a11y-big'+a11y.big);
  for(const k of['contrast','still','links','font'])c.toggle('a11y-'+k,!!a11y[k]);
  document.querySelectorAll('[data-a11y]').forEach(b=>{const k=b.dataset.a11y;if(k==='reset')return;b.setAttribute('aria-pressed',String(!!a11y[k]))});
  const l=document.querySelector('[data-a11ylvl]');if(l)l.textContent=a11y.big?`(${a11y.big}/3)`:'';
  try{localStorage.setItem(A11YK,JSON.stringify(a11y))}catch{}}
function a11yOpen(on){const p=document.getElementById('a11yPanel'),b=document.getElementById('a11yBtn');p.hidden=!on;b.setAttribute('aria-expanded',String(on));if(on)p.querySelector('button')?.focus();else b.focus()}
document.getElementById('a11yBtn').addEventListener('click',()=>a11yOpen(document.getElementById('a11yPanel').hidden));
document.getElementById('a11yClose').addEventListener('click',()=>a11yOpen(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.getElementById('a11yPanel').hidden)a11yOpen(false)});
document.getElementById('a11yPanel').addEventListener('click',e=>{const b=e.target.closest('[data-a11y]');if(!b)return;const k=b.dataset.a11y;
  if(k==='reset')for(const x of Object.keys(a11y))delete a11y[x];else if(k==='big')a11y.big=((a11y.big||0)+1)%4;else a11y[k]=!a11y[k];applyA11y()});
applyA11y();

// language, in Settings: the current one is marked
document.querySelectorAll('[data-lang]').forEach(b=>{const on=b.dataset.lang===LANG;b.classList.toggle('primary',on);b.setAttribute('aria-pressed',on);b.onclick=()=>{if(!on)setLang(b.dataset.lang)}});
// the city the visitor is in, from the device's time zone (stays on the device); none for Israel, where one zone covers the country
function tzCity(){let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
  if(!/^(Africa|America|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//.test(tz)||/^Asia\/(Jerusalem|Tel_Aviv)$/.test(tz))return'';
  return tz.split('/').pop().replace(/_/g,' ')}
