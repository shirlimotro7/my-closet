'use strict';
{
/* ======================= constants ======================= */
const CATS=['חולצה','טופ','סוודר','ז׳קט','מעיל','שמלה','חצאית','מכנסיים','ג׳ינס','אוברול','נעליים','תיק','כובע','צעיף','חגורה','תכשיט','משקפיים','בגד ים','אחר'];
const SEASONS=['אביב','קיץ','סתיו','חורף'];
const OCC=['יומיומי','עבודה','ערב','אירוע חגיגי','דייט','ספורט','חופשה וחוף','בית'];
const STYLES=['קלאסי','מינימליסטי','קז׳ואל','רומנטי','בוהו','ספורטיבי','אדג׳י','אלגנטי','וינטג׳','טרנדי','סטריט'];
const STORES={'זארה':'zara.com/il','פול אנד בר':'pullandbear.com/il','טרמינל איקס':'terminalx.com','ברשקה':'bershka.com/il','מנגו':'mango.com/il','H&M':'hm.com/il','קסטרו':'castro.com','פוקס':'fox.co.il','סטרדיווריוס':'stradivarius.com/il','מאסימו דוטי':'massimodutti.com/il','סטורי':'','פלאן בי':'','רונן חן':'','רנואר':'renuar.co.il','ASOS':'asos.com','אמזון':'amazon.com','Amazon':'amazon.com','שיין':'shein.com','Shein':'shein.com','Revolve':'revolve.com','Nordstrom':'nordstrom.com'};
const DEFAULT_RULES=`1. לוק שלם הוא שמלה או אוברול, או חלק עליון וחלק תחתון. מוסיפים נעליים אם יש בארון, ושכבה עליונה כשקריר.
2. פלטה: עד שלושה צבעים עיקריים, בסיס ניטרלי אחד, ולכל היותר צבע מודגש אחד. חזרה על צבע (למשל בתיק ובנעליים) מחברת את הלוק.
3. פרופורציות: פריט רחב לצד פריט צמוד. מכנסיים או חצאית בגזרה גבוהה הולכים עם חלק עליון קצר או מוכנס.
4. רמת הלבוש מתאימה לאירוע, והבדים מתאימים לעונה ולמזג האוויר.
5. שילוב של טקסטורה מחוספסת ועדינה מוסיף עניין.
6. אקססוריז: אחד או שניים בכל לוק, לא יותר.
7. שלוש הצעות שונות: אחת בטוחה, אחת מעניינת ואחת נועזת.
8. ממליצים לקנות פריט רק כשהוא באמת משלים או משדרג את הלוק.`;
const PROFILE0={style:'',stores:'זארה, פול אנד בר, טרמינל איקס',budget:'',rules:DEFAULT_RULES,city:''};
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
const heDate=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('he-IL',{weekday:'long',day:'numeric',month:'long'})};
const daysSince=s=>{if(!s)return Infinity;const[y,m,d]=s.split('-').map(Number);return Math.floor((Date.now()-new Date(y,m-1,d))/864e5)};
const MOBILE=/iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&matchMedia('(pointer:coarse)').matches);
const ANDROID=/Android/i.test(navigator.userAgent);
const AMZAPP='<span class="papp" role="button" tabindex="0" data-amzapp>פתיחה באפליקציית אמזון</span>';
const httpsOnly=u=>/^https:\/\//i.test(u||'')?u:'';
let tt;function toast(m){const t=$('#toast');t.textContent=m;clearTimeout(tt);if(m)tt=setTimeout(()=>t.textContent='',3500)}
const KEYMSG='כדי להתחיל צריך מפתח של Gemini. <a href="#settings">למדריך הקצר ולהדבקת המפתח</a>.';
const bannerOff=()=>banner(S.settings.key?'':KEYMSG);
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
async function hydrate(root=document){await Promise.all([...root.querySelectorAll('img[data-blob]')].map(async im=>{const id=im.dataset.blob;im.removeAttribute('data-blob');const u=await blobUrl(id);if(u)im.src=u;else im.classList.add('noimg')}))}

/* ======================= state ======================= */
const S={items:[],boards:[],wear:[],profile:{...PROFILE0},settings:{key:'',mImage:'',mText:'',images:0,textCalls:0},f:{cat:'',q:'',season:'',occ:'',sort:'new'},anchor:null};
const saveSettings=()=>dput('kv','settings',S.settings);
async function saveItem(it){await dput('items',it.id,it);const i=S.items.findIndex(x=>x.id===it.id);i<0?S.items.unshift(it):S.items[i]=it;renderCloset();renderToday()}
async function removeItem(it){await ddel('items',it.id);for(const b of[it.img,it.cut,it.src])if(b)ddel('blobs',b).catch(()=>{});S.items=S.items.filter(x=>x.id!==it.id);renderCloset();renderToday()}
async function saveBoard(b){await dput('boards',b.id,b);const i=S.boards.findIndex(x=>x.id===b.id);i<0?S.boards.unshift(b):S.boards[i]=b}
async function saveWear(w){await dput('wear',w.id,w);const i=S.wear.findIndex(x=>x.id===w.id);i<0?S.wear.push(w):S.wear[i]=w;renderToday();renderCloset()}

/* ======================= Gemini ======================= */
class ApiErr extends Error{}
const isAbort=e=>e?.name==='AbortError'||/CANCELLED|aborted/i.test(e?.message||'');
function friendly(e){const m=String(e?.message||e);
  if(isAbort(e))return'החיפוש בוטל.';
  if(/API key not valid|API_KEY_INVALID/i.test(m))return'המפתח לא תקין. בדקי אותו בהגדרות.';
  if(/limit: ?0\b/i.test(m))return'המודל הזה לא כלול במסלול החינמי של החשבון שלך. צריך להפעיל חיוב (Set up billing) ב-Google AI Studio. ('+m.slice(0,90)+')';
  if(/quota|RESOURCE_EXHAUSTED|429/i.test(m))return'Google חסמה זמנית: הגעת למגבלת הבקשות של המסלול החינמי, או שצריך להפעיל חיוב ב-Google AI Studio. נסי שוב בעוד דקה. ('+m.slice(0,90)+')';
  if(/billing/i.test(m))return'Google מבקשת חיוב פעיל (Billing) בפרויקט של המפתח כדי ליצור תמונות. בודקים ב-aistudio.google.com ← API keys שליד הפרויקט כתוב Paid ולא Free. (הודעת Google: '+m.slice(0,160)+')';
  if(/SAFETY|blocked/i.test(m))return'Gemini חסם את הבקשה הזו. נסי תמונה אחרת.';
  if(/Load failed|Failed to fetch|NetworkError|network connection/i.test(m))return'החיבור ל-Google נקטע באמצע (Load failed). זה קורה כשהאינטרנט חלש, או כשיוצאים מהאתר או נועלים את המסך בזמן שהוא עובד. נסי שוב ותישארי במסך עד שזה מסתיים.';
  if(/NO_KEY/.test(m))return'צריך להכניס מפתח API בהגדרות.';
  return'משהו השתבש: '+m.slice(0,140)}
async function gem(model,body,kind='text',tries=0){
  if(!S.settings.key)throw new ApiErr('NO_KEY');
  try{return await gemOnce(model,body)}catch(e){
    if(isAbort(e)||body.__signal?.aborted)throw new ApiErr('CANCELLED');
    if(/Load failed|Failed to fetch|NetworkError|network connection was lost/i.test(e.message)&&!body.__retried){body.__retried=1;await new Promise(r=>setTimeout(r,1500));try{return await gemOnce(model,body)}finally{delete body.__retried}}
    if(tries>3||!(/no longer available|not found|not supported|deprecated|retired/i.test(e.message)||(kind==='text'&&/limit: ?0\b/i.test(e.message))))throw e;
    retired.add(model);
    const sug=e.message.match(/models\/([\w.-]+)/g)?.map(x=>x.slice(7)).find(x=>x!==model&&!retired.has(x));
    if(!modelList.length)modelList=await listModels().catch(()=>[]);
    const next=sug||(kind==='image'?pickModel(modelList,IMG_PREF,m=>/image/i.test(m.id)&&!/imagen|veo/i.test(m.id),retired):pickModel(modelList,TXT_PREF,m=>/^gemini/.test(m.id)&&!/image|tts|audio|live|embedding|veo|imagen/i.test(m.id),retired));
    if(!next)throw e;
    if(kind==='image')S.settings.mImage=next;else S.settings.mText=next;
    saveSettings();refreshModelSelects();
    return gem(next,body,kind,tries+1);
  }
}
async function gemOnce(model,body){
  const{__retried,__signal,...send}=body;const r=await fetch(`${API}/models/${model}:generateContent`,{method:'POST',signal:__signal,headers:{'Content-Type':'application/json','x-goog-api-key':S.settings.key},body:JSON.stringify(send)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new ApiErr(j.error?.message||('HTTP '+r.status));
  const c=j.candidates?.[0];
  if(!c){throw new ApiErr(j.promptFeedback?.blockReason?'blocked '+j.promptFeedback.blockReason:'empty')}
  return c;
}
const textOf=c=>arr(c?.content?.parts).map(p=>p.text||'').join('');
function parseJSON(t){t=String(t||'').trim();const f=t.match(/```(?:json)?\s*([\s\S]*?)```/);if(f)t=f[1];try{return JSON.parse(t)}catch{}const a=t.search(/[\[{]/),b=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));if(a>=0&&b>a)try{return JSON.parse(t.slice(a,b+1))}catch{}throw new ApiErr('התשובה לא הגיעה בפורמט הנכון. נסי שוב.')}
const imgPart=(b64,mime='image/jpeg')=>({inline_data:{mime_type:mime,data:b64}});
async function askJSON(prompt,images=[],opt={}){
  const body={contents:[{role:'user',parts:[...images.map(i=>imgPart(i.b64,i.mime)),{text:prompt}]}],generationConfig:{temperature:opt.temperature??0.4}};
  if(opt.signal)body.__signal=opt.signal;
  if(opt.tools)body.tools=opt.tools;else if(opt.search)body.tools=[{google_search:{}}];else body.generationConfig.responseMimeType='application/json';
  const model=S.settings.mText||'gemini-flash-latest';
  if(opt.fast){const t=/gemini-3|flash-latest/.test(model)?{thinkingLevel:'low'}:/2\.5-flash/.test(model)?{thinkingBudget:0}:null;if(t)body.generationConfig.thinkingConfig=t}
  let c;try{c=await gem(model,body,'text')}catch(e){if(body.generationConfig.thinkingConfig&&/think/i.test(e.message)&&!opt.signal?.aborted){delete body.generationConfig.thinkingConfig;c=await gem(model,body,'text')}else throw e}
  S.settings.textCalls++;saveSettings();
  const out=parseJSON(textOf(c));
  if(opt.search)out.__sources=arr(c.groundingMetadata?.groundingChunks).map(g=>g.web).filter(w=>w?.uri).map(w=>({url:w.uri,title:w.title||w.uri}));
  return out;
}
async function genImage(prompt,images,aspect='3:4'){
  const body={contents:[{role:'user',parts:[...images.map(i=>imgPart(i.b64,i.mime)),{text:prompt}]}],generationConfig:{responseModalities:['IMAGE','TEXT'],imageConfig:{aspectRatio:aspect}}};
  let c;try{c=await gem(S.settings.mImage||'gemini-2.5-flash-image',body,'image')}
  catch(e){if(/imageConfig|aspect/i.test(e.message)){delete body.generationConfig.imageConfig;c=await gem(S.settings.mImage||'gemini-2.5-flash-image',body,'image')}else throw e}
  const p=arr(c.content?.parts).find(x=>x.inlineData||x.inline_data);
  if(!p)throw new ApiErr(textOf(c)?('Gemini לא יצר תמונה: '+textOf(c).slice(0,120)):'Gemini לא יצר תמונה.');
  const d=p.inlineData||p.inline_data;
  S.settings.images++;saveSettings();renderUsage();
  return b64Blob(d.data,d.mimeType||d.mime_type||'image/png');
}
async function listModels(){
  const r=await fetch(`${API}/models?pageSize=200`,{headers:{'x-goog-api-key':S.settings.key}});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new ApiErr(j.error?.message||('HTTP '+r.status));
  return arr(j.models).filter(m=>arr(m.supportedGenerationMethods).includes('generateContent')).map(m=>({id:String(m.name).replace(/^models\//,''),label:m.displayName||m.name}));
}
const ver=(id,re)=>{const m=id.match(re);return m&&m[1]?m[1].split('.').map(Number):[0]};
const cmpVer=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(b[i]||0)-(a[i]||0);if(d)return d}return 0};
const pickModel=(list,prefs,filter=()=>true,skip=new Set())=>{const c=list.filter(x=>filter(x)&&!skip.has(x.id));for(const p of prefs){const ms=c.filter(x=>p.test(x.id)).sort((a,b)=>cmpVer(ver(a.id,p),ver(b.id,p))||(/preview|exp/.test(a.id)?1:0)-(/preview|exp/.test(b.id)?1:0));if(ms.length)return ms[0].id}return c[0]?.id||''};
const retired=new Set();let modelList=[];

/* ======================= images ======================= */
const loadImg=src=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>j(new Error('img'));i.src=src});
const toBlob=(c,t='image/jpeg',q=.9)=>new Promise(r=>c.toBlob(r,t,q));
const canvasOf=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
async function blobCanvas(blob,max=1600){const u=URL.createObjectURL(blob);try{const im=await loadImg(u);const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=canvasOf(im.naturalWidth*k,im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(u)}}
const b64Of=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=()=>rej(r.error);r.readAsDataURL(blob)});
function b64Blob(b64,mime){const s=atob(b64),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type:mime})}
async function forApi(blob,max=1536){const c=await blobCanvas(blob,max);const b=await toBlob(c,'image/jpeg',.9);return{b64:await b64Of(b),mime:'image/jpeg',canvas:c}}
// white background -> transparent, by flood fill from the edges (for boards)
async function cutWhite(blob){
  const c=await blobCanvas(blob,1200),x=c.getContext('2d'),W=c.width,H=c.height,im=x.getImageData(0,0,W,H),d=im.data;
  const white=i=>d[i]>232&&d[i+1]>232&&d[i+2]>232;
  const seen=new Uint8Array(W*H),st=[];
  for(let i=0;i<W;i++){st.push(i,(H-1)*W+i)}for(let j=0;j<H;j++){st.push(j*W,j*W+W-1)}
  while(st.length){const p=st.pop();if(seen[p])continue;const i=p*4;if(!white(i))continue;seen[p]=1;d[i+3]=0;const px=p%W,py=(p/W)|0;
    if(px>0)st.push(p-1);if(px<W-1)st.push(p+1);if(py>0)st.push(p-W);if(py<H-1)st.push(p+W)}
  for(let p=0;p<W*H;p++){if(seen[p])continue;const px=p%W,py=(p/W)|0;const nb=(px>0&&seen[p-1])||(px<W-1&&seen[p+1])||(py>0&&seen[p-W])||(py<H-1&&seen[p+W]);if(nb){const i=p*4;const br=(d[i]+d[i+1]+d[i+2])/3;if(br>200)d[i+3]=Math.round(255*(255-br)/55)}}
  x.putImageData(im,0,0);
  let x0=W,y0=H,x1=0,y1=0;for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++)if(d[(y*W+xx)*4+3]>16){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<=x0||y1<=y0)return toBlob(c,'image/png');
  const o=canvasOf(x1-x0+1,y1-y0+1);o.getContext('2d').drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height);return toBlob(o,'image/png');
}

/* ======================= prompts ======================= */
const TAGS_SPEC=`- name: short descriptive Hebrew product title (e.g. "מעיל צמר אפור כפול רכיסה")
- category: exactly one of: ${CATS.join(', ')}
- colors: up to 3 objects {"name": Hebrew color name, "hex": "#rrggbb"}, main color first
- pattern: Hebrew (e.g. חלק, פסים, פרחוני, משבצות)
- material: Hebrew best guess
- style: 1-3 of: ${STYLES.join(', ')}
- seasons: the suitable ones of: ${SEASONS.join(', ')}
- occasions: 1-4 of: ${OCC.join(', ')}
- description: one Hebrew sentence describing cut and details, as in a product catalog
- visual: one detailed ENGLISH sentence describing the item exactly as it looks (garment type, cut, length, fit, collar, closures and button count, pockets, hems, fabric texture, exact colors) for an image generator`;
const detectPrompt=want=>`You are a fashion cataloguer. The photo shows a person wearing clothes, or a product photo.
"productPhoto": true if the image is already a clean product or catalog photo (an item on its own on a plain background, no person wearing it).
${want?`The client asked to extract ONLY this: "${want}" (may be Hebrew). Return only the matching items, in the order asked. If nothing matches, return an empty list.`:'List every distinct clothing item and accessory that is clearly visible (skip tiny or mostly hidden items, skip the phone).'}
For each item give:
${TAGS_SPEC}
Reply with only JSON: {"productPhoto":false,"items":[{"name":"","category":"","colors":[{"name":"","hex":"#000000"}],"pattern":"","material":"","style":[],"seasons":[],"occasions":[],"description":"","visual":""}]}`;
const catalogPrompt=(it,extra='')=>`Create a professional e-commerce product photo of ONLY this item from the photo: ${it.visual||it.description||it.name}.
Requirements:
- The item alone, front view, laid out symmetrically and neatly as in an online fashion store (ghost-mannequin / flat product style), fully visible from top to bottom and centered with even margins.
- Reconstruct every part hidden by arms, hands, a phone, a bag, hair, other clothes or the image edge, so the item is complete.
- Keep it IDENTICAL to the original: exact color and shade, fabric texture, length, cut, collar, number and color of buttons, pockets, seams, hems and any print or logo.
- Pure white background (#FFFFFF), soft even studio lighting, very subtle natural shadow.
- No person, no body parts, no hanger, no mannequin, no props, no text, no watermark.${extra?`\nAlso: ${extra}`:''}`;
function normalize(r){const pick=(a,L)=>[...new Set(arr(a).map(String).filter(x=>L.includes(x)))];
  return{name:str(r?.name||'פריט',80),category:CATS.includes(r?.category)?r.category:'אחר',colors:arr(r?.colors).slice(0,3).map(c=>({name:str(c?.name,20),hex:hex(c?.hex)})),pattern:str(r?.pattern,30),material:str(r?.material,30),style:pick(r?.style,STYLES),seasons:pick(r?.seasons,SEASONS),occasions:pick(r?.occasions,OCC),description:str(r?.description,240),visual:str(r?.visual,600),notes:''}}
const P=()=>S.profile;
const wardrobeText=()=>S.items.slice(0,300).map(i=>[i.id,i.name,i.category,arr(i.colors).map(c=>c.name).join('/'),arr(i.style).join('/'),arr(i.seasons).join('/'),arr(i.occasions).join('/')].join(' | ')).join('\n');
const skill=()=>`STYLIST SKILL (follow these rules):\n${P().rules||DEFAULT_RULES}\n\nCLIENT STYLE PROFILE: ${P().style||'(not given)'}`;
function looksPrompt({occ,season,notes,weather,anchor}){
  const a=S.items.find(x=>x.id===anchor);
  return`You are a personal stylist who works only with the client's own wardrobe.
${skill()}
REQUEST: occasion: ${occ||'any'}; season: ${season||'any'}; ${weather?`today's weather: ${weather}; `:''}notes: ${notes||'none'}
${a?`Every outfit MUST include item ${a.id} (${a.name}).`:''}
WARDROBE (id | name | category | colors | style | seasons | occasions):
${wardrobeText()}

Create 3 distinct outfits using ONLY ids from the wardrobe list. If the wardrobe cannot make a complete outfit, use what exists and describe the most important missing piece in "missing".
"missing" is one purchasable piece that would clearly complete or elevate that outfit, or null.
Write all text in Hebrew, warm and concise. why: 1-2 sentences. tip: one concrete styling tip.
Reply with only JSON: {"looks":[{"title":"","itemIds":[""],"why":"","tip":"","missing":{"name":"","description":"","category":""}}]}`}
const storeList=()=>String(P().stores||'').split(/[,،\n]/).map(s=>s.trim()).filter(Boolean);

/* ======================= tiles ======================= */
const tile=(it,extra='')=>`<span class="tile">${extra}<img data-blob="${esc(it.img)}" alt="${esc(it.name)}"></span>`;
function wearStats(){const m={};for(const w of S.wear)for(const e of arr(w.entries))for(const id of arr(e.itemIds)){const o=m[id]||={n:0,last:''};o.n++;if(w.id>o.last)o.last=w.id}return m}

/* ======================= routing ======================= */
const VIEWS=['closet','add','today','stylist','boards','tryon','shop','settings'];
function route(){const h=location.hash.slice(1);let v=VIEWS.includes(h)?h:'closet';
  VIEWS.forEach(x=>$('#v-'+x).hidden=x!==v);
  $$('#tabs a,.gear').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+v?'page':'false'));
  if(v==='boards'&&!cur)renderBoards();
  scrollTo(0,0)}
addEventListener('hashchange',route);

/* ======================= closet ======================= */
$('#fSeason').innerHTML=opts(SEASONS,'כל העונות');$('#fOcc').innerHTML=opts(OCC,'כל האירועים');
$('#sOcc').innerHTML=opts(OCC,'כל אירוע');$('#sSeason').innerHTML=opts(SEASONS,'כל עונה');$('#dOcc').innerHTML=opts(OCC);
$('#q').addEventListener('input',e=>{S.f.q=e.target.value.trim();renderCloset()});
$('#fSeason').addEventListener('change',e=>{S.f.season=e.target.value;renderCloset()});
$('#fOcc').addEventListener('change',e=>{S.f.occ=e.target.value;renderCloset()});
$('#fSort').addEventListener('change',e=>{S.f.sort=e.target.value;renderCloset()});
$('#cats').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(b){S.f.cat=b.dataset.cat;renderCloset()}});
document.addEventListener('click',e=>{const c=e.target.closest('[data-item]');if(c&&!c.closest('.pick'))openItem(c.dataset.item)});
function renderCloset(){
  const all=S.items,f=S.f,ws=wearStats();
  const present=CATS.filter(c=>all.some(i=>i.category===c));
  $('#cats').innerHTML=[['','הכול'],...present.map(c=>[c,c])].map(([v,l])=>`<button class="chip" data-cat="${esc(v)}" aria-pressed="${f.cat===v}">${esc(l)}</button>`).join('');
  const q=f.q.toLowerCase();
  let list=all.filter(i=>(!f.cat||i.category===f.cat)&&(!f.season||arr(i.seasons).includes(f.season))&&(!f.occ||arr(i.occasions).includes(f.occ))&&(!q||[i.name,i.category,i.pattern,i.material,i.description,i.notes,...arr(i.style),...arr(i.colors).map(c=>c.name)].join(' ').toLowerCase().includes(q)));
  const n=i=>ws[i.id]?.n||0;
  list=[...list].sort(f.sort==='least'?(a,b)=>n(a)-n(b)||num(a.created)-num(b.created):f.sort==='most'?(a,b)=>n(b)-n(a):(a,b)=>num(b.created)-num(a.created));
  $('#count').textContent=all.length?`${all.length} פריטים`+(list.length!==all.length?` · מוצגים ${list.length}`:''):'';
  if(!all.length){$('#grid').innerHTML=`<div class="empty" style="grid-column:1/-1"><h3>הארון עוד ריק</h3><p class="muted">מעלים תמונה שלך לבושה, כותבים מה לחלץ, ומקבלים צילום קטלוג.</p><a class="btn primary" href="#add">הוספת בגד ראשון</a></div>`;return}
  $('#grid').innerHTML=list.length?list.map(i=>`<button class="card" data-item="${esc(i.id)}">${tile(i)}<b>${esc(i.name)}</b><small>${esc(i.category)}${n(i)?` · נלבש ${n(i)} פעמים`:''}</small><span class="dots">${arr(i.colors).map(c=>`<i style="background:${hex(c.hex)}"></i>`).join('')}</span></button>`).join(''):'<p class="muted">אין פריטים שמתאימים לסינון.</p>';
  hydrate($('#grid'));
}

/* ======================= add & process ======================= */
function takeFiles(files){
  const list=[...files].filter(f=>/^image\//.test(f.type)||/\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
  if(!list.length)return;
  for(const f of list){
    const c=document.createElement('div');c.className='pcard';const u=URL.createObjectURL(f);
    c.innerHTML=`<img alt=""><div class="f"><label>מה לחלץ, או שם הבגד<input class="want" placeholder="למשל: המעיל האפור"></label>
      <div class="row"><button class="primary go1">יצירת צילום קטלוג</button><button class="go2">הוספה כמו שהיא</button></div>
      <p class="note">"הוספה כמו שהיא" שומרת את התמונה בדיוק כמו שהיא, בלי עיבוד. <button class="rm small" style="min-height:32px;padding:0 10px">הסרה</button></p></div>`;
    c.querySelector('img').src=u;
    const done=()=>{URL.revokeObjectURL(u);c.remove();$('#allBar').hidden=$('#pending').children.length<2};
    c.run=(a=false)=>{if(!a&&!S.settings.key){toast('ליצירת צילום קטלוג צריך מפתח API בהגדרות.');return}const w=c.querySelector('.want').value;done();processFile(f,a,w)};
    c.querySelector('.go1').onclick=()=>c.run(false);c.querySelector('.go2').onclick=()=>c.run(true);c.querySelector('.rm').onclick=done;
    c.querySelector('.want').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();c.run()}});
    $('#pending').append(c);
  }
  $('#allBar').hidden=$('#pending').children.length<2;
}
$('#runAll').onclick=()=>[...$('#pending').children].forEach(c=>c.run(false));
$('#files').addEventListener('change',e=>{takeFiles(e.target.files);e.target.value=''});
$('#filesReady').addEventListener('change',e=>{const fs=[...e.target.files].filter(f=>/^image\//.test(f.type)||/\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));e.target.value='';fs.forEach(f=>processFile(f,true,''));if(fs.length)toast(fs.length===1?'מוסיפה לארון…':`מוסיפה ${fs.length} תמונות לארון…`)});
const drop=$('#drop');
drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over')});
drop.addEventListener('dragleave',()=>drop.classList.remove('over'));
drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');takeFiles(e.dataTransfer.files)});
function addJob(){
  const el=document.createElement('div');el.className='job';
  el.innerHTML=`<img alt=""><div><p class="st">מכינה את התמונה…</p><div class="bar"><i></i></div><div class="found"></div></div>`;
  $('#jobs').prepend(el);
  return{thumb:c=>{el.querySelector('img').src=c.toDataURL('image/jpeg',.6)},
    status:(m,cls='')=>{const s=el.querySelector('.st');s.textContent=m;s.className='st '+cls;if(cls)el.querySelector('.bar')?.remove()},
    add:it=>{const w=document.createElement('div');w.innerHTML=tile(it);const t=w.firstChild;t.dataset.item=it.id;t.style.cursor='pointer';el.querySelector('.found').append(t);hydrate(t)}}
}
async function processFile(file,asIs=false,want=''){
  const job=addJob();want=str(want.trim(),200);
  let step='קריאת התמונה';
  try{
    const src=await forApi(file,1536);job.thumb(src.canvas);
    if(asIs)return await saveAsIs(file,src,job,null,want);
    step='זיהוי הבגדים';
    job.status(want?`Gemini מחפש בתמונה: ${want}…`:'Gemini מזהה את הבגדים…');
    const res=await askJSON(detectPrompt(want),[src]);
    let list=arr(res?.items);
    if(res?.productPhoto===true)return await saveAsIs(file,src,job,list[0]);
    if(!list.length){job.status(want?`לא מצאתי בתמונה: ${want}`:'לא זוהו בגדים בתמונה.','err');return}
    const srcId=await putBlob(await toBlob(src.canvas,'image/jpeg',.85));
    let done=0,fail=null;
    job.status(`יוצרת ${list.length===1?'צילום קטלוג':list.length+' צילומי קטלוג'}… (בערך חצי דקה לפריט)`);
    for(const raw of list){
      const it={...normalize(raw),id:newId(),created:Date.now(),src:srcId};
      try{const b=await genImage(catalogPrompt(it),[src]);it.img=await putBlob(b);it.cut=await putBlob(await cutWhite(b));await saveItem(it);job.add(it);done++;
        job.status(`נוצרו ${done} מתוך ${list.length}…`)}
      catch(e){fail=e;if(e instanceof ApiErr&&/NO_KEY|key|quota|429|billing/i.test(e.message))break}
    }
    job.status(fail?`נוצרו ${done} מתוך ${list.length}. ${friendly(fail)}`:`הושלם: ${done} פריטים נוספו לארון.`,fail?'err':'ok');
  }catch(e){job.status(`שלב "${step}" נכשל. ${friendly(e)}`,'err')}
}
// keep the photo exactly as it is: save first, add tags after
async function saveAsIs(file,src,job,tags=null,name=''){
  job.status('שומרת את התמונה כמו שהיא…');
  const plain=/^image\/(jpeg|png|webp|gif)$/.test(file.type)&&file.size<15e6;
  const keep=plain?new Blob([await file.arrayBuffer()],{type:file.type}):await toBlob(src.canvas,'image/jpeg',.95);
  let it={...normalize(tags||{name:name||'פריט חדש'}),id:newId(),created:Date.now(),asIs:true,untagged:!tags};
  it.img=await putBlob(keep);
  it.cut=await cutWhite(keep).then(putBlob).catch(()=>it.img);
  await saveItem(it);job.add(it);
  if(tags){job.status('נשמרה כמו שהיא, עם תגיות.','ok');return}
  if(!S.settings.key){job.status('נשמרה בארון כמו שהיא.','ok');return}
  job.status('נשמרה בארון. Gemini מוסיף תגיות…');
  try{it=await autoTag(it,src,name);job.status('נשמרה בארון כמו שהיא, עם תגיות.','ok')}
  catch(e){job.status('נשמרה בארון כמו שהיא. התגיות לא נוספו כרגע, ואפשר להוסיף אותן אחר כך בלחיצה על הפריט.','ok')}
}
async function autoTag(it,src,name=''){
  if(!src)src=await forApi(await dget('blobs',it.img),1280);
  const r=await askJSON(detectPrompt(''),[src]);const t=arr(r?.items)[0]||r;
  const n={...it,...normalize(t),id:it.id,created:it.created,asIs:it.asIs,img:it.img,cut:it.cut,src:it.src,notes:it.notes,untagged:false};
  if(name)n.name=str(name,80);
  await saveItem(n);return n;
}

/* ======================= item sheet ======================= */
const sheet=$('#sheet'),panel=$('#panel');let lastFocus=null;
function openSheet(html){lastFocus=document.activeElement;panel.innerHTML=html;sheet.hidden=false;hydrate(panel);panel.querySelector('button,input')?.focus()}
function closeSheet(){sheet.hidden=true;panel.innerHTML='';lastFocus?.focus?.()}
sheet.addEventListener('click',e=>{if(e.target===sheet||e.target.closest('[data-close]'))closeSheet()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.hidden)closeSheet()});
const chipSet=(name,list,sel)=>`<div class="wrapchips">${list.map(x=>`<label class="chip"><input type="checkbox" name="${name}" value="${esc(x)}"${arr(sel).includes(x)?' checked':''}><span>${esc(x)}</span></label>`).join('')}</div>`;
function openItem(id){
  const it=S.items.find(x=>x.id===id);if(!it)return;const w=wearStats()[id];
  openSheet(`<div class="sheethead"><h2>${esc(it.name)}</h2><button data-close>סגירה</button></div>
  <div class="detail">${tile(it)}
  <div class="form">
    <p class="meta">${w?`נלבש ${w.n} פעמים · לאחרונה ${esc(heDate(w.last))}`:'עוד לא נלבש לפי היומן'}</p>
    <label>שם<input id="eName" value="${esc(it.name)}"></label>
    <label>קטגוריה<select id="eCat">${CATS.map(c=>`<option${c===it.category?' selected':''}>${esc(c)}</option>`).join('')}</select></label>
    <fieldset><legend>עונות</legend>${chipSet('es',SEASONS,it.seasons)}</fieldset>
    <fieldset><legend>אירועים</legend>${chipSet('eo',OCC,it.occasions)}</fieldset>
    <fieldset><legend>סגנון</legend>${chipSet('ey',STYLES,it.style)}</fieldset>
    <p class="meta"><span class="dots" style="display:inline-flex;vertical-align:middle">${arr(it.colors).map(c=>`<i style="background:${hex(c.hex)}"></i>`).join('')}</span> ${esc(arr(it.colors).map(c=>c.name).join(', '))}${it.pattern?' · '+esc(it.pattern):''}${it.material?' · '+esc(it.material):''}</p>
    ${it.description?`<p>${esc(it.description)}</p>`:''}
    <label>הערות שלי<textarea id="eNotes" placeholder="מידה, איפה קניתי…">${esc(it.notes)}</textarea></label>
    <div class="row"><button class="primary" id="eSave">שמירה</button><button id="eWore">לבשתי היום</button><button id="eStyle">לוקים עם הפריט</button><button id="eTag">${it.untagged?'הוספת תגיות אוטומטית':'תיוג מחדש'}</button></div>
    ${it.src?`<label>תיקון לצילום (לא חובה)<input id="eFix" placeholder="למשל: השרוולים ארוכים יותר, 6 כפתורים"></label>
    <div class="row"><button id="eRegen">יצירה מחדש</button></div>`:''}
    <div class="row"><button class="danger" id="eDel">מחיקה</button></div>
    <p class="note" id="eNote"></p>
  </div></div>`);
  const vals=n=>$$(`input[name=${n}]:checked`).map(x=>x.value);
  $('#eSave').onclick=async()=>{await saveItem({...it,name:str($('#eName').value.trim()||it.name),category:$('#eCat').value,seasons:vals('es'),occasions:vals('eo'),style:vals('ey'),notes:str($('#eNotes').value,500)});toast('נשמר');closeSheet()};
  $('#eTag').onclick=async e=>{if(!S.settings.key){$('#eNote').textContent='צריך מפתח API בהגדרות.';return}const b=e.currentTarget;b.disabled=true;$('#eNote').textContent='Gemini מוסיף תגיות…';
    try{const n=await autoTag(it,null,it.untagged?'':it.name);toast('התגיות נוספו');closeSheet();openItem(n.id)}catch(err){$('#eNote').textContent=friendly(err);b.disabled=false}};
  $('#eWore').onclick=async()=>{await logWear([it.id],it.name);toast('נרשם ביומן של היום');closeSheet()};
  $('#eStyle').onclick=()=>{S.anchor=it.id;closeSheet();location.hash='stylist';renderAnchor()};
  if($('#eRegen'))$('#eRegen').onclick=async e=>{const b=e.currentTarget;b.disabled=true;$('#eNote').textContent='Gemini יוצר את הצילום מחדש… (בערך חצי דקה)';
    try{const sb=await dget('blobs',it.src);const src=await forApi(sb,1536);const nb=await genImage(catalogPrompt(it,str($('#eFix').value,300)),[src]);
      const old=[it.img,it.cut];const n={...it,img:await putBlob(nb),cut:await putBlob(await cutWhite(nb))};await saveItem(n);old.forEach(o=>o&&ddel('blobs',o).catch(()=>{}));toast('הצילום עודכן');closeSheet();openItem(n.id)}
    catch(err){$('#eNote').textContent=friendly(err);b.disabled=false}};
  $('#eDel').onclick=e=>confirmBtn(e.currentTarget,async()=>{await removeItem(it);closeSheet();toast('הפריט נמחק')});
}

/* ======================= wear log ======================= */
async function logWear(itemIds,title=''){
  const d=today(),w=S.wear.find(x=>x.id===d)||{id:d,date:d,entries:[]};
  await saveWear({...w,entries:[...arr(w.entries),{itemIds:[...new Set(itemIds)],title:str(title,80),at:Date.now()}]});
}
$('#logToday').onclick=()=>{
  if(!S.items.length){toast('הארון ריק. קודם מוסיפים בגדים.');return}
  openSheet(`<div class="sheethead"><h2>מה לבשתי היום?</h2><button data-close>סגירה</button></div>
  ${pickTabs()}<div class="pick">${S.items.map(i=>`<label class="card">${tile(i)}<input type="checkbox" value="${esc(i.id)}"><small>${esc(i.name)}</small></label>`).join('')}</div>
  <div class="row" style="margin-top:14px"><button class="primary" id="logSave">שמירה ביומן</button></div>`);
  $('#logSave').onclick=async()=>{const ids=$$('.pick input:checked').map(x=>x.value);if(!ids.length){toast('בחרי לפחות פריט אחד');return}await logWear(ids);closeSheet();toast('נשמר ביומן')};
};
function renderToday(){
  const ws=wearStats(),month=today().slice(0,7);
  const daysMonth=S.wear.filter(w=>w.id.startsWith(month)&&arr(w.entries).length).length;
  const never=S.items.filter(i=>!ws[i.id]).length;
  $('#stats').innerHTML=`<div><b>${S.items.length}</b><span>פריטים בארון</span></div><div><b>${daysMonth}</b><span>ימים מתועדים החודש</span></div><div><b>${never}</b><span>עוד לא נלבשו</span></div>`;
  const top=S.items.filter(i=>ws[i.id]).sort((a,b)=>ws[b.id].n-ws[a.id].n).slice(0,8);
  $('#topWorn').innerHTML=top.length?top.map(i=>`<button class="card" data-item="${esc(i.id)}">${tile(i,`<span class="badge">${ws[i.id].n}</span>`)}<small>${esc(i.name)}</small></button>`).join(''):'<p class="note">כשתתעדי מה לבשת, יופיע כאן מה הכי אהוב.</p>';
  const idle=S.items.filter(i=>daysSince(ws[i.id]?.last)>=30&&Date.now()-num(i.created)>3*864e5).sort((a,b)=>(ws[a.id]?.n||0)-(ws[b.id]?.n||0)).slice(0,12);
  $('#idle').innerHTML=idle.length?idle.map(i=>`<button class="card" data-anchor="${esc(i.id)}">${tile(i)}<small>${esc(i.name)}</small></button>`).join(''):'<p class="note">אין כרגע פריטים שמחכים. כל הכבוד!</p>';
  const days=[...S.wear].filter(w=>arr(w.entries).length).sort((a,b)=>b.id.localeCompare(a.id)).slice(0,60);
  $('#log').innerHTML=days.length?days.map(w=>`<div class="day"><b>${esc(heDate(w.id))}</b>${arr(w.entries).map((e,k)=>`<div class="entry"><div class="thumbs">${arr(e.itemIds).map(id=>S.items.find(i=>i.id===id)).filter(Boolean).map(i=>`<button class="card" data-item="${esc(i.id)}" style="width:58px">${tile(i)}</button>`).join('')}</div><button class="small" data-unlog="${esc(w.id)}" data-k="${k}">הסרה</button></div>`).join('')}</div>`).join(''):'<p class="note">היומן ריק. לוחצים "מה לבשתי היום?" או "לבשתי היום" על לוק.</p>';
  hydrate($('#v-today'));
}
$('#idle').addEventListener('click',e=>{const c=e.target.closest('[data-anchor]');if(!c)return;S.anchor=c.dataset.anchor;location.hash='stylist';renderAnchor()});
$('#log').addEventListener('click',async e=>{const b=e.target.closest('[data-unlog]');if(!b)return;const w=S.wear.find(x=>x.id===b.dataset.unlog);if(!w)return;const entries=arr(w.entries).filter((_,k)=>k!==+b.dataset.k);await saveWear({...w,entries})});

/* ======================= looks rendering ======================= */
const looksStore={};
function cleanLooks(r){return arr(r?.looks).map(L=>({title:str(L?.title,80),why:str(L?.why,400),tip:str(L?.tip,300),items:arr(L?.itemIds).map(id=>S.items.find(i=>i.id===String(id))).filter(Boolean),missing:L?.missing&&L.missing.name?{name:str(L.missing.name),description:str(L.missing.description,300),category:str(L.missing.category,30)}:null})).filter(L=>L.items.length)}
function looksHTML(key,looks){
  looksStore[key]=looks;
  if(!looks.length)return'<div class="box"><p>לא הצלחתי להרכיב לוקים מהארון. נסי לשנות את הבקשה, או להוסיף עוד בגדים.</p></div>';
  return looks.map((L,k)=>`<article class="look"><div class="collage">${L.extra?`<span class="tile"><img src="${esc(L.extra)}" alt=""></span>`:''}${L.items.map(i=>tile(i)).join('')}</div>
  <div class="lookbody"><h3>${esc(L.title)}</h3><p>${esc(L.why)}</p>${L.tip?`<p class="tip">${esc(L.tip)}</p>`:''}
  <p class="small muted">${esc(L.items.map(i=>i.name).join(' · '))}</p>
  ${L.missing?`<div class="missing"><b>כדי להשלים: ${esc(L.missing.name)}</b><p class="small">${esc(L.missing.description)}</p><div class="row"><button data-shop="${key}:${k}">חיפוש לקנייה</button></div><div class="prods"></div></div>`:''}
  <div class="row"><button class="primary" data-savelook="${key}:${k}">שמירה בלוקים</button><button data-worelook="${key}:${k}">לבשתי היום</button><button data-tryon="${key}:${k}">מדידה עליי</button></div></div></article>`).join('');
}
document.addEventListener('click',async e=>{
  const s=e.target.closest('[data-shop]'),v=e.target.closest('[data-savelook]'),w=e.target.closest('[data-worelook]'),t=e.target.closest('[data-tryon]');
  const get=el=>{const[k,i]=el.split(':');return looksStore[k]?.[+i]};
  if(t){const L=get(t.dataset.tryon);goTry(L.items.map(i=>i.id))}
  if(s){const L=get(s.dataset.shop);s.disabled=true;await shop(s.closest('.missing').querySelector('.prods'),L.missing);s.disabled=false}
  if(v){const L=get(v.dataset.savelook);v.disabled=true;try{await saveBoard(await lookToBoard(L));v.textContent='נשמר בלוקים';toast('הלוק נשמר בלשונית "לוקים"')}catch(err){toast(friendly(err));v.disabled=false}}
  if(w){const L=get(w.dataset.worelook);await logWear(L.items.map(i=>i.id),L.title);w.textContent='נרשם ביומן';w.disabled=true}
});

/* ======================= shopping ======================= */
// X on every result: remove irrelevant results from the view (kept removed after reload)
const PX='<span class="px" role="button" tabindex="0" aria-label="הסרת התוצאה" title="הסרה">×</span>';
function dropResult(e){const x=e.target.closest('.prod .px');if(!x)return;if(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();e.stopPropagation();
  const card=x.closest('.prod'),box=card.closest('.tfound'),list=card.parentElement;card.remove();
  if(list&&!list.querySelector('.prod'))list.innerHTML='<p class="small muted">הסרת את כל התוצאות כאן. אפשר ללחוץ "חיפוש שוב".</p>';
  keepFind(box)}
// add the X to every result card, including results saved before the X existed
const addPX=root=>{addSiteLink(root);addAmzApp(root);root.querySelectorAll?.('.prod').forEach(a=>{if(!a.querySelector(':scope > .px'))a.insertAdjacentHTML('afterbegin',PX);if(a.dataset.w&&!a.querySelector('[data-wish]'))a.querySelector('.ptxt')?.insertAdjacentHTML('beforeend',WB)});markWish(root)};
setTimeout(()=>{try{addPX(document)}catch(e){console.error(e)}},0);
try{new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){addPX(n.matches('.prod')&&n.parentElement?n.parentElement:n)}}).observe(document.body,{childList:true,subtree:true})}catch{}
document.addEventListener('click',dropResult,true);document.addEventListener('keydown',dropResult,true);
const IL_BRANDS=/\b(zara|h&m|hm\.com|h and m|mango|pull ?& ?bear|pullandbear|bershka|stradivarius|massimo dutti|massimodutti|castro|fox|terminal ?x|renuar|golf)\b|זארה|מנגו|קסטרו|פוקס|ברשקה|טרמינל/i;
/* ---- cancel a running search ---- */
const CTRL={};
function cancelable(){const id='c'+newId(),c=new AbortController();CTRL[id]=c;return{id,signal:c.signal,btn:`<button class="cancelbtn" data-cancel="${id}">✕ ביטול חיפוש</button>`,done:()=>{delete CTRL[id];document.querySelectorAll(`[data-cancel="${id}"]`).forEach(b=>b.remove())}}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cancel]');if(!b)return;e.preventDefault();CTRL[b.dataset.cancel]?.abort();b.disabled=true;b.textContent='מבטלת…'});
/* ---- Amazon: open in the Amazon app on phones (the app uses your Israeli address) ---- */
const AMZHOST=/^https:\/\/(?:www\.|smile\.|m\.)?amazon\.(?:com|co\.uk|de|fr|it|es|ca|com\.au|ae|sa)(\/.*)?$/i;
function amzAppUrl(u,title){let path;const m=String(u||'').match(AMZHOST);
  if(m)path=m[1]||'/';else if(title)path='/s?k='+encodeURIComponent(title).replace(/%20/g,'+');else return'';
  return ANDROID?`intent://www.amazon.com${path}#Intent;scheme=https;package=com.amazon.mShop.android.shopping;S.browser_fallback_url=${encodeURIComponent('https://www.amazon.com'+path)};end`:'com.amazon.mobile.shopping.web://www.amazon.com'+path}
const isAmzCard=a=>{if(AMZHOST.test(a.href)||/^https:\/\/(a\.co|amzn\.to|amzn\.eu)\//i.test(a.href))return true;try{return/amazon|אמזון/i.test(JSON.parse(a.dataset.w||'{}').store||'')}catch{return false}};
// a product link from the AI can be wrong (page not found): offer the same product through a search limited to that store's site
const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return''}};
const siteSearch=(u,title,store)=>{const h=hostOf(u);return'https://www.google.com/search?q='+encodeURIComponent(h&&!/google\./.test(h)?`site:${h} ${title||''}`:[title,store].filter(Boolean).join(' '))};
const canSite=u=>/^https:\/\//.test(u||'')&&!/google\.com\/search|amazon\./i.test(u);
function addSiteLink(root){root.querySelectorAll?.('a.prod[data-w]').forEach(a=>{if(a.querySelector('[data-site]')||a.classList.contains('amz'))return;let w;try{w=JSON.parse(a.dataset.w)}catch{return}if(!canSite(w.url))return;
  a.querySelector('.ptxt')?.insertAdjacentHTML('beforeend',`<span class="psite" role="link" data-site="${esc(siteSearch(w.url,w.title,w.store))}">הקישור לא עובד? חיפוש ב-${esc(hostOf(w.url))}</span>`)})}
document.addEventListener('click',e=>{const s=e.target.closest('[data-site]');if(!s)return;e.preventDefault();e.stopPropagation();window.open(s.dataset.site,'_blank','noopener')},true);
function addAmzApp(root){if(!MOBILE)return;root.querySelectorAll?.('a.prod').forEach(a=>{if(!a.querySelector('[data-amzapp]')&&isAmzCard(a))a.querySelector('.ptxt')?.insertAdjacentHTML('beforeend',AMZAPP)})}
function amzAppClick(e){const b=e.target.closest('.prod [data-amzapp]');if(!b)return;if(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();e.stopPropagation();
  const a=b.closest('a.prod');let title='';try{title=JSON.parse(a.dataset.w||'{}').title||''}catch{}const app=amzAppUrl(a.href,title||a.querySelector('.ptxt span')?.textContent||'');if(!app)return;
  let left=false;const onHide=()=>{left=true};document.addEventListener('visibilitychange',onHide,{once:true});
  location.href=app;
  if(!ANDROID)setTimeout(()=>{document.removeEventListener('visibilitychange',onHide);if(!left&&!document.hidden)toast('לא נפתחה אפליקציית אמזון. אם היא לא מותקנת, לחצי על המוצר עצמו כדי לפתוח אותו בדפדפן.')},1600)}
document.addEventListener('click',amzAppClick,true);document.addEventListener('keydown',amzAppClick,true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-more]');if(!b)return;const t=b.closest('.prods');if(t?._more){b.disabled=true;t._more()}else{t?.querySelectorAll('.xhide').forEach(a=>a.classList.remove('xhide'));b.remove()}});
/* ---- wishlist / shopping list ---- */
const WB='<span class="pwish" role="button" tabindex="0" data-wish>♡ לרשימת הקניות</span>';
let WL=[];
const saveWL=()=>dput('kv','wishlist',WL);
const inWL=d=>WL.find(w=>w.url&&w.url===d.url&&w.title===d.title);
function markWish(root=document){root.querySelectorAll?.('[data-wish]').forEach(b=>{const a=b.closest('.prod');let d;try{d=JSON.parse(a?.dataset.w||'')}catch{return}const on=!!inWL(d);b.classList.toggle('on',on);b.textContent=on?'♥ ברשימת הקניות':'♡ לרשימת הקניות'})}
function wishClick(e){const b=e.target.closest('.prod [data-wish]');if(!b)return;if(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();e.stopPropagation();
  const a=b.closest('.prod');let d;try{d=JSON.parse(a.dataset.w)}catch{return}
  const had=inWL(d);
  if(had){WL=WL.filter(w=>w!==had);toast('הוסר מרשימת הקניות')}
  else{const im=a.querySelector('.pimg img');const box=a.closest('.tfound');const rid=box?.dataset.rid||'';const lr=rid?T.list.find(x=>x.id===rid)?.look:(box?.id==='lookFound'?T.look?.id:'');
    WL.unshift({id:newId(),...d,image:httpsOnly(im?.getAttribute('src')||''),at:Date.now(),...(rid?{rid}:{}),...(lr?{lookRef:lr}:{})});toast(rid||lr?'נוסף לרשימת הקניות ולוק 🛍️':'נוסף לרשימת הקניות 🛍️')}
  saveWL();markWish();renderWish();refreshLookItems();if(typeof renderAlbum==='function')renderAlbum()}
document.addEventListener('click',wishClick,true);document.addEventListener('keydown',wishClick,true);
const WF={store:'',look:''};
const lookOfWish=w=>T.list.find(r=>r.id===w.rid)||(w.lookRef?T.list.find(r=>r.look===w.lookRef&&isSaved(r))||T.list.find(r=>r.look===w.lookRef):null);
const priceNum=p=>{const m=String(p||'').replace(/,/g,'').match(/\d+(\.\d+)?/);return m?+m[0]:0};
const curOf=p=>/\$|usd/i.test(p)?'$':/€|eur/i.test(p)?'€':/£|gbp/i.test(p)?'£':'₪';
function renderWish(){
  const box=$('#wishList');if(!box)return;
  const stores=[...new Set(WL.map(w=>w.store||'אחר'))];
  if(WF.store&&!stores.includes(WF.store))WF.store='';
  $('#wishStores').innerHTML=WL.length?[['','הכל',WL.length],...stores.map(s=>[s,s,WL.filter(w=>(w.store||'אחר')===s).length])].map(([v,l,n])=>`<button class="chip" data-wstore="${esc(v)}" aria-pressed="${WF.store===v}">${esc(l)} (${n})</button>`).join(''):'';
  const looks=[...new Map(WL.map(w=>lookOfWish(w)).filter(Boolean).map(r=>[r.id,r])).values()];
  if(WF.look&&!looks.some(r=>r.id===WF.look))WF.look='';
  $('#wishLooks').innerHTML=looks.length?[`<button class="chip" data-wlook="" aria-pressed="${!WF.look}">כל הלוקים</button>`,...looks.map(r=>`<button class="chip lchip" data-wlook="${esc(r.id)}" aria-pressed="${WF.look===r.id}"><img data-blob="${esc(r.img)}" alt="">${esc(r.cat||'לוק')} (${WL.filter(w=>lookOfWish(w)?.id===r.id).length})</button>`)].join(''):'';
  hydrate($('#wishLooks'));
  const list=WL.filter(w=>(!WF.store||(w.store||'אחר')===WF.store)&&(!WF.look||lookOfWish(w)?.id===WF.look));
  const tot={};list.forEach(w=>{const n=priceNum(w.price);if(n){const c=curOf(w.price);tot[c]=(tot[c]||0)+n}});
  $('#wishTotal').textContent=Object.keys(tot).length?'סה״כ: '+Object.entries(tot).map(([c,n])=>c+Math.round(n).toLocaleString('he-IL')).join(' · '):'';
  box.innerHTML=list.length?list.map(w=>`<div class="witem"><a class="wimg" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">${w.image?`<img src="${esc(w.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</a><div class="wtxt"><b>${w.region==='intl'?'<i class="reg">חו״ל</i>':'<i class="reg il">ישראל</i>'}${esc(w.title)}</b><span>${esc([w.store,w.price].filter(Boolean).join(' · '))}</span>${lookOfWish(w)?`<button class="forlook" data-topen="${esc(lookOfWish(w).id)}"><img data-blob="${esc(lookOfWish(w).img)}" alt="">ללוק: ${esc(lookOfWish(w).cat||'לוק')}</button>`:''}<div class="row">${w.url?`<a class="btn primary" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">לקנייה</a>`:''}${canSite(w.url)?`<a class="btn" href="${esc(siteSearch(w.url,w.title,w.store))}" target="_blank" rel="noopener noreferrer" title="אם הקישור מוביל לדף שלא נמצא">חיפוש באתר ${esc(hostOf(w.url))}</a>`:''}${MOBILE&&amzAppUrl(w.url,/amazon|אמזון/i.test(w.store||'')?w.title:'')?`<a class="btn" href="${esc(amzAppUrl(w.url,/amazon|אמזון/i.test(w.store||'')?w.title:''))}">באפליקציית אמזון</a>`:''}<button class="danger" data-wdel="${esc(w.id)}">מחיקה</button></div></div></div>`).join('')
    :'<p class="muted">הרשימה ריקה. בתוצאות החיפוש לקנייה לוחצים "♡ לרשימת הקניות" והפריט יופיע כאן.</p>';
  hydrate(box);
}
document.addEventListener('click',async e=>{
  const f=e.target.closest('[data-wstore]');if(f){WF.store=f.dataset.wstore;renderWish();return}
  const fl=e.target.closest('[data-wlook]');if(fl){WF.look=fl.dataset.wlook;renderWish();return}
  const d=e.target.closest('[data-wdel]');if(d){WL=WL.filter(w=>w.id!==d.dataset.wdel);saveWL();renderWish();markWish();refreshLookItems();renderAlbum();return}
  if(e.target.closest('#wishClear')&&WL.length&&confirm(WF.store?`למחוק את כל הפריטים של ${WF.store}?`:'למחוק את כל רשימת הקניות?')){WL=WF.store?WL.filter(w=>(w.store||'אחר')!==WF.store):[];saveWL();renderWish();markWish()}
});
async function shop(target,q){
  const stores=storeList();const dept=q.dept||'women';const DW={women:'women',men:'men',kids:'kids'}[dept];
  let term=(q.query||q.name).toLowerCase().startsWith(DW)?(q.query||q.name):DW+' '+(q.query||q.name);
  if(q.color&&!term.toLowerCase().includes(q.color.toLowerCase().split(' ')[0]))term=DW+' '+q.color+' '+term.slice(DW.length+1);
  const links=`<div class="links">${stores.map(s=>`<a href="${esc('https://www.google.com/search?q='+encodeURIComponent(q.name+({women:' נשים',men:' גברים',kids:' ילדים'}[dept])+(STORES[s]?` site:${STORES[s]}`:` ${s}`)))}" target="_blank" rel="noopener noreferrer">חיפוש ב${esc(s)}</a>`).join('')}<a href="${esc('https://www.google.com/search?tbm=shop&q='+encodeURIComponent(term))}" target="_blank" rel="noopener noreferrer">גוגל שופינג</a><a href="${esc('https://www.amazon.com/s?k='+encodeURIComponent(term))}" target="_blank" rel="noopener noreferrer">אמזון</a>${MOBILE?`<a href="${esc(amzAppUrl('https://www.amazon.com/s?k='+encodeURIComponent(term).replace(/%20/g,'+')))}">אמזון באפליקציה</a>`:''}<a href="${esc('https://www.asos.com/search/?q='+encodeURIComponent(term))}" target="_blank" rel="noopener noreferrer">ASOS</a><a href="${esc('https://il.shein.com/pdsearch/'+encodeURIComponent(term)+'/')}" target="_blank" rel="noopener noreferrer">שיין</a></div>`;
  const AMZURL='https://www.amazon.com/s?k='+encodeURIComponent(term).replace(/%20/g,'+');
  const wait=t=>`<p class="small">${t}</p><div class="bar"><i></i></div>`;
  const cx=cancelable();
  target.innerHTML=cx.btn+`<div class="pil"><div class="ilwait">${wait('מחפשת את ההתאמות הכי קרובות בארץ…')}</div><div class="ilres"></div></div><div class="pamz">${wait('מחפשת באמזון…')}</div><div class="pintl">${wait('מחפשת בחנויות בחו״ל…')}</div><div class="pmore"></div>`+links;
  const base=`Use Google Search to find real clothing products currently sold online that match:
"${q.name}" - ${q.description||''} (category: ${q.category||''}).${q.query?`
English search terms: ${q.query}.`:''}${q.brand?`
It may be by ${q.brand}: if you find that exact product, list it first.`:''}${q.inspo?`
The client wants the same item if it can be found, otherwise the closest similar items (same color, cut and style).`:''}${P().budget?`
Budget per item: ${P().budget}.`:''}
${q.color?`COLOR: the item is ${q.color}. Only include products in this same color (same shade family${/stripe|print|check|plaid|floral|dot/i.test(q.color)?', same pattern':''}). Skip any product in a different color, even if the cut is identical. Many products come in several colors: link to the ${q.color} version when possible. Set "color" to the product's color in Hebrew and "same_color" to true only if it matches.
`:`COLOR: keep the same color as described above; skip products in other colors. Set "color" to the product's color in Hebrew and "same_color" to true only if it matches.
`}DEPARTMENT: ${{women:"women's clothing only. Never include products from the men's department or menswear, even if similar",men:"men's clothing only. Never include women's products",kids:"children's clothing only"}[dept]}. Check the product page/title belongs to this department.
`;
  const tail=`
IN STOCK ONLY: skip any product whose page or search snippet says sold out, out of stock, unavailable, "אזל מהמלאי", "לא זמין" or "notify me when available", and skip old or archived listings. Prefer products whose result shows a current price or "add to cart". Set "stock" to "in" if the result shows it is available, "out" if sold out, "unknown" otherwise.
LANGUAGE: write "title" in Hebrew or English only. Skip results whose page is in Arabic or on an Arabic/Middle-East store (for Shein never ar.shein.com, sa./ae./kw.shein.com or /ar/ pages; use il.shein.com or www.shein.com).
Always reply with the JSON below, even if you found only close matches; never reply with plain text.
Be quick: one or two searches are enough. Only include products you actually found. For "url" copy the product page link character-for-character from a search result you actually saw. NEVER build or guess a product URL (no made-up slugs, ids or paths): such links lead to "page not found". If you did not see the exact product page URL, give the store's search or category page for it instead; if none, "". Never invent a price; if unsure of the price use "".
"why": one short Hebrew sentence on why it fits. Price with its currency (₪, $, €). "image": a direct product photo link if one appears in the results, else "".
Reply with only JSON: {"products":[{"title":"","store":"","price":"","url":"","image":"","why":"","stock":"in","color":"","same_color":true}]}`;
  const ILRULES=`ISRAELI SITES ONLY: every "url" must be on the brand's Israeli website (e.g. zara.com/il, stradivarius.com/il, bershka.com/il, pullandbear.com/il, massimodutti.com/il, shop.mango.com/il, hm.com/il, il.shein.com, the site of an Israeli chain like STORY, or a .co.il store). Never a French, US, UK or other country site: if the search shows another country's page, find the Israeli one or skip the product. Prices must be in shekels (₪) as shown on the Israeli site; if you don't have the shekel price, use "".`;
  const MULTI=[['STORY (סטורי, Israeli fashion chain)','Factory 54','Terminal X'],['Plan B (פלאן בי, Israeli fashion chain)','Ronen Chen (רונן חן, Israeli designer brand)','Renuar (רנואר, renuar.co.il)'],['Castro (קסטרו, castro.com)','Golf (גולף)','other Israeli fashion sites (Israeli websites of H&M, Mango, Stradivarius, Massimo Dutti)']];
  const favLow=stores.map(x=>x.toLowerCase());
  const isZara=st=>/זארה|zara/i.test(st);
  const otherFav=stores.filter(st=>!isZara(st));
  const favTxt=st=>STORES[st]?`${st} (${STORES[st]})`:st;
  const INTL=`international online stores (not Amazon: it is searched separately) that ship to Israel and have NO Israeli store or website, such as ASOS, Shein, Revolve, Nordstrom, Zalando or Net-a-Porter.
NEVER include brands that sell in Israel (Zara, H&M, Mango, Pull&Bear, Bershka, Stradivarius, Massimo Dutti, Castro, Fox, Terminal X, Renuar, Golf, American Eagle, Adidas, Nike): those belong to the Israel search, not abroad.`;
  const ilBox=target.querySelector('.pil');
  const mkEl=box=>{const el=document.createElement('div');el.className='ilp';box.append(el);return el};
  const parts=[
    {zara:true,region:'il',quiet:true,el:mkEl(ilBox.querySelector('.ilres')),prompt:base+`Search ONLY Zara Israel. Search Google with "site:zara.com/il ${term}" (also try the Hebrew name of the item). Zara Israel product pages look like https://www.zara.com/il/he/...-p01234567.html or https://www.zara.com/il/en/...-p01234567.html: use those links. Up to 2 products, best matches first. `+ILRULES+tail},
    {region:'il',quiet:true,el:mkEl(ilBox.querySelector('.ilres')),prompt:base+`Find the 3 products that best match the item across these Israeli online stores (search the ones most likely to have it): ${[...otherFav.map(favTxt),...MULTI.flat()].join(', ')}. Not Zara (searched separately). Up to 3 products, from different stores when possible, best matches first. `+ILRULES+tail},
    {el:target.querySelector('.pamz'),region:'intl',amazon:true,prompt:base+`Read this Amazon search results page with the URL context tool: ${AMZURL}
From the products listed ON THAT PAGE, pick up to 3 that best match the item (same type, cut, color${q.brand?', brand':''}), best match first. Use only products that appear on the page.
For each: "url" = https://www.amazon.com/dp/ASIN (the product's ASIN from the page), "title" as on the page (you may shorten it), "store" = "Amazon", "price" in $ as shown, "image" = the product image URL from the page (m.media-amazon.com) if present.
Prefer products that show international shipping / AmazonGlobal or "ships to Israel"; skip ones marked as not shipping internationally.
If the page cannot be read, return {"products":[]}.`+tail.replace('Be quick: one or two searches are enough. ','')},
    {el:target.querySelector('.pintl'),region:'intl',prompt:base+`Find the 3 products that best match the item from `+INTL+tail}];
  // stage 2 ("more results"): every favourite store and the big Israeli stores on their own, and more abroad
  const moreParts=box=>[...otherFav.map(st=>({prompt:`Search ONLY ${favTxt(st)} on its Israeli website. Up to 3 products, best matches first. `})),
    ...MULTI.map(g=>g.filter(x=>!favLow.some(f=>x.toLowerCase().includes(f)))).filter(g=>g.length).map(g=>({prompt:`Search ONLY these Israeli online stores: ${g.join(', ')}. Up to 3 products in total, best matches first. `}))]
    .map(x=>({...x,region:'il',quiet:true,el:mkEl(box),prompt:base+x.prompt+ILRULES+tail}))
    .concat([{region:'intl',quiet:true,el:mkEl(box),prompt:base+`Find up to 5 more products (up to 2 per store) from `+INTL+tail}]);
  const AR=/[\u0600-\u06FF]/;
  // "Israel" results: make sure the link really is the Israeli site and the price is in shekels
  const isILurl=u=>/^https:\/\/([^/]+\.)?[^/]+\.co\.il\b|^https:\/\/[^/]+\.il(\/|$)|^https:\/\/il\.|^https:\/\/[^/]+\/(il|he_il|il_he|il-he|he-il)([\/?#_-]|$)|terminalx\.com|castro\.com|^https:\/\/[^/]*(story|factory54|planb|plan-b|ronenchen|ronen-chen)[^/]*\/|[?&](country|lang)=(il|he)\b/i.test(u);
  const toIL=p=>{let u=p.url;if(/google\.com\/search/.test(u)||isILurl(u))return u;
    const inditex=u.match(/^(https:\/\/(?:www\.)?(?:zara|stradivarius|pullandbear|bershka|massimodutti|oysho)\.com)\/[a-z]{2}(\/(?:[a-z]{2})(?=\/))?(\/.*)?$/i);
    if(inditex)return inditex[1]+'/il'+(inditex[2]?'/he':'')+(inditex[3]||'/');
    const mango=u.match(/^(https:\/\/shop\.mango\.com)\/(?!il\/)[a-z]{2}(\/[a-z]{2})?(\/.*)?$/i);if(mango)return mango[1]+'/il/he'+(mango[3]||'/');
    const hm=u.match(/^(https:\/\/www2?\.hm\.com)\/(?!he_il)[a-z]{2}_[a-z]{2}(\/.*)?$/i);if(hm)return hm[1]+'/he_il'+(hm[2]||'/');
    return u};
  let SRC=[];
  const ilPrice=pr=>/₪|ש["״']?ח|nis|ils|שקל/i.test(pr||'')?pr:'';
  const fixUrl=(u,p)=>{u=String(u||'').trim().replace(/^(https?:\/\/)(ar|sa|ae|kw|qa|om|bh|eg|ma|jo)\.shein\.com/i,'$1il.shein.com').replace(/(shein\.com)\/ar(\/|$)/i,'$1$2');if(/^https?:\/\//i.test(u))return u.replace(/^http:/i,'https:');if(/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(u))return'https://'+u;const st=String(p.store||'').toLowerCase().replace(/[^a-z0-9א-ת]/g,'');const hit=st&&SRC.find(x=>String(x.title||'').toLowerCase().replace(/[^a-z0-9א-ת]/g,'').includes(st));if(hit)return hit.url;return'https://www.google.com/search?q='+encodeURIComponent([p.title,p.store].filter(Boolean).join(' '))};
  const card=(p,region)=>`<a class="prod" href="${esc(httpsOnly(p.url))}" target="_blank" rel="noopener noreferrer" data-page="${/google\.com\/search/.test(p.url)?'':esc(httpsOnly(p.url))}" data-w="${esc(JSON.stringify({title:str(p.title,120),store:str(p.store,40),price:str(p.price,30),url:httpsOnly(p.url),region}))}">${PX}<span class="pimg">${httpsOnly(p.image)?`<img src="${esc(httpsOnly(p.image))}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}</span><span class="ptxt"><b>${region==='intl'?'<i class="reg">חו״ל</i>':'<i class="reg il">ישראל</i>'}${esc(str(p.title,120))}</b><span>${esc([p.store,p.price].filter(Boolean).join(' · '))}</span><small>${p.color?esc('צבע: '+str(p.color,30)+' · '):''}${esc(str(p.why,200))}</small>${WB}</span></a>`;
  const ZARA=`<a class="prod amz zcard" href="${esc('https://www.zara.com/il/he/search?searchTerm='+encodeURIComponent(q.name))}" target="_blank" rel="noopener noreferrer"><span class="pimg amzlogo zlogo">ZARA</span><span class="ptxt"><b><i class="reg il">ישראל</i>כל התוצאות בזארה</b><span>${esc(q.name)}</span><small>פותח את החיפוש באתר זארה ישראל.</small></span></a>`;
  const AMZ=`<a class="prod amz" href="${esc(AMZURL)}" target="_blank" rel="noopener noreferrer"><span class="pimg amzlogo">amazon</span><span class="ptxt"><b><i class="reg">חו״ל</i>כל הדגמים באמזון</b><span>${esc(term)}</span><small>פותח את החיפוש באמזון עם המילים והצבע המדויקים. כדאי לבחור למעלה "Deliver to: Israel" כדי לראות מה נשלח לארץ.</small></span></a>`;
  const errs=[];let got=0;const seen=new Set();
  const run=(list,c,tick)=>Promise.all(list.map(async x=>{
    try{
      const o={search:true,fast:true,signal:c.signal};
      if(x.amazon)o.tools=[{url_context:{}},{google_search:{}}];
      let r;try{r=await askJSON(x.prompt,[],o)}
      catch(e){if(c.signal.aborted||/NO_KEY|API key/i.test(e.message))throw e;await new Promise(z=>setTimeout(z,1200));
        if(x.amazon&&/url_context|tool|not supported|invalid/i.test(e.message))o.tools=[{google_search:{}}];r=await askJSON(x.amazon&&o.tools.length===1?x.prompt+`
The page could not be opened: instead search Google limited to amazon.com ("site:amazon.com ${term}").`:x.prompt,[],o)}
      SRC=arr(r?.__sources);
      if(x.amazon&&r)r.products=arr(r.products).filter(p=>/amazon\.com/i.test(p?.url||'')||/amazon/i.test(p?.store||''));
      const raw=arr(r?.products).length;
      const ps=arr(r?.products).filter(p=>p&&(p.title||p.url)&&p.same_color!==false&&String(p.same_color)!=='false'&&!AR.test((p.title||'')+(p.store||''))&&!(x.region==='intl'&&(IL_BRANDS.test(p.store||'')||IL_BRANDS.test(((p.url||'').match(/^https?:\/\/([^/]+)/i)||[])[1]||'')))&&!/^out/i.test(p.stock||'')&&!/sold ?out|out of stock|אזל/i.test((p.title||'')+' '+(p.why||'')+' '+(p.price||''))).map(p=>({...p,title:p.title||p.store||'מוצר',url:fixUrl(p.url,p)})).map(p=>x.region==='il'?{...p,url:toIL(p),price:ilPrice(p.price)}:p).filter((p,i,a)=>a.slice(0,i).filter(o=>(o.store||'').trim().toLowerCase()===(p.store||'').trim().toLowerCase()).length<3).slice(0,8).filter(p=>{const k=p.url.replace(/[?#].*$/,'');if(seen.has(k))return false;seen.add(k);return true});
      const src=x.amazon||x.quiet?[]:arr(r.__sources).filter(x=>!AR.test(x.title||'')).slice(0,4);got+=ps.length;
      x.el.innerHTML=ps.length?ps.map(p=>card(p,x.region)).join(''):src.map(s=>`<a class="prod" href="${esc(httpsOnly(s.url))}" target="_blank" rel="noopener noreferrer">${PX}<span class="ptxt"><b>${esc(str(s.title,80))}</b><small>דף שנמצא בחיפוש</small></span></a>`).join('');
      got+=ps.length?0:src.length;
      if(x.zara)x.el.insertAdjacentHTML('beforeend',ZARA);
      else if(x.quiet&&!ps.length)x.el.remove();
      if(!ps.length&&!src.length&&!x.amazon&&!x.quiet)x.el.innerHTML=`<p class="small muted">${x.amazon?'באמזון':x.region==='intl'?'בחנויות בחו״ל':'בארץ'}: ${raw?`נמצאו ${raw} מוצרים אבל הם לא התאימו (צבע, מחלקה, מלאי או אתר), אז הסתרתי אותם.`:'לא נמצאו מוצרים מתאימים.'}</p>`;
      if(x.amazon)x.el.insertAdjacentHTML('beforeend',AMZ);
      prodImages(x.el);
    }catch(err){errs.push(err);if(x.zara&&!c.signal.aborted)x.el.innerHTML=ZARA;else if(x.quiet)x.el.remove();else x.el.innerHTML=c.signal.aborted?'':x.amazon?AMZ:`<p class="small muted">${x.region==='intl'?'החיפוש בחו״ל':'החיפוש בארץ'} לא הצליח: ${esc(friendly(err))}</p>`}
    tick&&tick(x);
    if(!c.signal.aborted)keepFind(target.closest('.tfound'));
  }));
  // stage 1 shows the 3 closest from Israel and the 3 closest from abroad; the rest wait behind "more"
  const cap=(boxes,n)=>{let k=0;boxes.forEach(b=>b&&b.querySelectorAll('.prod:not(.amz)').forEach(a=>{a.classList.toggle('xhide',k++>=n)}))};
  let ilDone=0;
  await run(parts,cx,x=>{if(x.region==='il'){ilDone++;if(ilDone>=2)ilBox.querySelector('.ilwait')?.remove();cap([ilBox],3)}else cap([target.querySelector('.pamz'),target.querySelector('.pintl')],3)});
  cx.done();
  const pm=target.querySelector('.pmore');
  if(!cx.signal.aborted&&pm){const hidden=target.querySelectorAll('.xhide').length;
    pm.innerHTML=`<button class="moreres" data-more>עוד תוצאות מהארץ ומחו״ל${hidden?` (${hidden} מוכנות + חיפוש בכל החנויות)`:' (חיפוש בכל החנויות)'}</button>`;
    target._more=async()=>{target.querySelectorAll('.xhide').forEach(a=>a.classList.remove('xhide'));
      const c2=cancelable();pm.innerHTML=c2.btn+`<div class="ilwait">${wait('מחפשת בכל החנויות בארץ ובעוד חנויות בחו״ל…')}</div><div class="ilres"></div>`;
      const list=moreParts(pm.querySelector('.ilres'));let n=0;
      await run(list,c2,()=>{n++;const w=pm.querySelector('.ilwait p');if(w)w.textContent=`מחפשת בכל החנויות… (${n} מתוך ${list.length} חיפושים הסתיימו)`});
      c2.done();pm.querySelector('.ilwait')?.remove();
      if(!pm.querySelector('.prod'))pm.insertAdjacentHTML('beforeend','<p class="small muted">לא נמצאו תוצאות נוספות.</p>');
      keepFind(target.closest('.tfound'))};
    keepFind(target.closest('.tfound'))}
  if(cx.signal.aborted&&!got){target.innerHTML=`<p class="small">החיפוש בוטל. אפשר ללחוץ "חיפוש שוב" או להשתמש בכפתורי החיפוש הישיר:</p>`+links;keepFind(target.closest('.tfound'));return}
  if(!got)target.insertAdjacentHTML('afterbegin',`<p class="small">${errs.length?esc(friendly(errs[0])):'לא נמצאו מוצרים מתאימים. נסי את כפתורי החיפוש הישיר למטה, או לחצי "חיפוש שוב".'}</p>`);
}
// product photos: use the image Gemini gave; otherwise read the page's preview image (og:image) through Microlink
const ogCache=new Map(),DEAD=new Set();
async function ogImage(page){
  if(ogCache.has(page))return ogCache.get(page);
  const p=fetch('https://api.microlink.io/?url='+encodeURIComponent(page)).then(r=>r.json()).then(j=>{if(j?.statusCode>=400||/\b404\b|not found|לא נמצא|הדף אינו קיים|הדף שחיפשת/i.test(j?.data?.title||''))DEAD.add(page);return httpsOnly(j?.data?.image?.url)||''}).catch(()=>'');
  ogCache.set(page,p);return p;
}
async function prodImages(root){
  for(const a of root.querySelectorAll('.prod:not(.amz)')){
    const box=a.querySelector('.pimg');if(!box)continue;
    const fill=async()=>{const page=a.dataset.page;const u=page?await ogImage(page):'';if(page&&DEAD.has(page)){let w={};try{w=JSON.parse(a.dataset.w||'{}')}catch{}a.href=siteSearch(page,w.title,w.store);a.dataset.page='';a.querySelector('.psite')?.remove();a.querySelector('.ptxt')?.insertAdjacentHTML('beforeend','<small class="muted">דף המוצר לא נמצא, הקישור מחפש אותו באתר החנות.</small>');keepFind(a.closest('.tfound'))}if(u){box.innerHTML=`<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;keepFind(a.closest('.tfound'));box.querySelector('img').onerror=()=>box.classList.add('none')}else box.classList.add('none')};
    const img=box.querySelector('img');
    if(img){img.onerror=()=>{box.innerHTML='';fill()}}else fill();
  }
}

/* ======================= stylist ======================= */
function renderAnchor(){
  const it=S.items.find(x=>x.id===S.anchor);
  $('#anchorBox').innerHTML=it?`<div class="anchor">${tile(it)}<div style="flex:1"><small class="muted">כל לוק יכלול את:</small><br><b>${esc(it.name)}</b></div><button id="clearAnchor">ביטול</button></div>`:'';
  if(it){$('#clearAnchor').onclick=()=>{S.anchor=null;renderAnchor()};hydrate($('#anchorBox'))}
}
const needItems=()=>{if(!S.items.length){toast('קודם צריך להוסיף בגדים לארון.');return false}if(!S.settings.key){toast('צריך מפתח API בהגדרות.');return false}return true};
async function showOut(btn,msg,fn,anyCloset){if(!anyCloset&&!needItems())return;btn.disabled=true;$('#out').innerHTML=busy(msg);$('#out').scrollIntoView({behavior:'smooth',block:'start'});
  try{$('#out').innerHTML=await fn();hydrate($('#out'))}catch(err){$('#out').innerHTML=`<div class="box"><p>${esc(friendly(err))}</p></div>`}btn.disabled=false}
$('#go').onclick=e=>showOut(e.currentTarget,'הסטייליסטית בוחרת בגדים מהארון…',async()=>looksHTML('ev',cleanLooks(await askJSON(looksPrompt({occ:$('#sOcc').value,season:$('#sSeason').value,notes:$('#sNotes').value.trim(),anchor:S.anchor}),[],{temperature:.8,fast:true}))));
let gaps=[];
$('#gapBtn').onclick=e=>showOut(e.currentTarget,'Gemini מנתח את הארון…',async()=>{
  const r=await askJSON(`You are a personal stylist. Analyse this wardrobe and find the 3-5 purchases that would unlock the most new outfits for this client.
${skill()}
WARDROBE (id | name | category | colors | style | seasons | occasions):
${wardrobeText()}
Write in Hebrew. summary: 2-3 sentences on the wardrobe's character and what it lacks. For each gap: name (a specific item), description (cut, color, material), category, why (which existing items it pairs with).
dept: "women" or "men", judged from the wardrobe (whose wardrobe is it).
Reply with only JSON: {"dept":"women","summary":"","gaps":[{"name":"","description":"","category":"","why":""}]}`);
  const gdept=r?.dept==='men'?'men':'women';
  gaps=arr(r?.gaps).filter(g=>g?.name).map(g=>({name:str(g.name),description:str(g.description,300),category:str(g.category,30),why:str(g.why,300),dept:gdept}));
  return`<div class="box"><h2>ניתוח הארון</h2><p>${esc(str(r?.summary,800))}</p>${gaps.map((g,k)=>`<div class="missing"><b>${esc(g.name)}</b><p class="small">${esc(g.description)}</p><p class="small muted">${esc(g.why)}</p><div class="row"><button data-gshop="${k}">חיפוש לקנייה</button></div><div class="prods"></div></div>`).join('')}</div>`});
$('#out').addEventListener('click',async e=>{const s=e.target.closest('[data-gshop]');if(!s)return;s.disabled=true;await shop(s.closest('.missing').querySelector('.prods'),gaps[+s.dataset.gshop]);s.disabled=false});
// seen it, loved it: find an item from a screenshot online (stylist tab and fitting room)
const foundStore={};
async function detectItems(blob,note,signal){
  const img=await forApi(blob,1024);
  const r=await askJSON(`The image is a screenshot from Pinterest, Instagram or a website, showing clothing the client loved and wants to buy.
${note?`The client wants only: "${note}". Return only that item.`:'Identify the main clothing items and accessories that are clearly visible (at most 5), most prominent first.'}
First decide the department from the image: "women" if the person wearing it is a woman or the item is clearly womenswear, "men" for a man or menswear, "kids" for a child. When there is no person, judge by the cut and style; if unsure, use "women".
For each item: name in Hebrew (short and specific, e.g. "מעיל צמר ארוך אפור"), description in Hebrew (color, cut, material, details), category in Hebrew, query: precise English shopping search terms (e.g. "long grey wool coat oversized double breasted"), brand: only if a logo or tag is visible, else "".
Make "query" start with the department word and include the exact color (e.g. "women long grey wool coat").
"color": the item's main color in simple English (e.g. "camel", "light blue", "black", "olive green"); for a pattern, the pattern and its colors (e.g. "white with navy stripes").
Reply with only JSON: {"dept":"women","items":[{"name":"","description":"","category":"","query":"","brand":"","color":""}]}`,[img],{temperature:.3,fast:true,signal});
  const dept=['women','men','kids'].includes(r?.dept)?r.dept:'women';
  return arr(r?.items).filter(x=>x?.name).slice(0,5).map(x=>({name:str(x.name,80),description:str(x.description,300),category:str(x.category,30),query:str(x.query,150),brand:str(x.brand,40),color:str(x.color,40),inspo:true,dept}));
}
function foundHTML(key,list,pick){
  foundStore[key]=list;
  if(!list.length)return'<p class="small">לא הצלחתי לזהות בגד בתמונה. נסי צילום שבו הבגד גדול וברור, או כתבי מה לחפש.</p>';
  if(pick)return`<p class="small muted">מצאתי ${list.length} פריטים. סמני מה לחפש ולחצי על חיפוש.</p>`
    +list.map((g,k)=>`<div class="missing"><label class="fpick"><input type="checkbox" data-fpick="${key}:${k}"${list.length===1?' checked':''}><b>${esc(g.name)}</b></label><p class="small">${esc(g.description)}</p>${g.brand?`<p class="small muted">מותג: ${esc(g.brand)}</p>`:''}<div class="row"><button class="small" data-fs="${key}:${k}">חיפוש רק את זה</button></div><div class="prods"></div></div>`).join('')
    +`<div class="row fselbar"><button class="primary" data-fsel="${key}">חיפוש הפריטים שסימנתי באינטרנט</button></div>`;
  return`<p class="small muted">${list.length>1?'מחפשת את הפריט הראשון. לחצי "חיפוש" ליד כל פריט אחר.':'מחפשת אותו עכשיו בחנויות.'}</p>`
    +list.map((g,k)=>`<div class="missing"><b>${esc(g.name)}</b><p class="small">${esc(g.description)}</p>${g.brand?`<p class="small muted">מותג: ${esc(g.brand)}</p>`:''}<div class="row"><button data-fs="${key}:${k}">חיפוש</button></div><div class="prods"></div></div>`).join('');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fsel]');if(!b)return;const key=b.dataset.fsel,root=b.closest('.tfound')||document;
  const ks=[...root.querySelectorAll(`[data-fpick^="${key}:"]:checked`)].map(x=>x.dataset.fpick);
  if(!ks.length){toast('סמני לפחות פריט אחד');return}
  ks.forEach((k,i)=>setTimeout(()=>root.querySelector(`[data-fs="${k}"]`)?.click(),i*150));
  b.closest('.fselbar').remove()});
const autoFirst=(root,key)=>setTimeout(()=>root.querySelector(`[data-fs="${key}:0"]`)?.click(),0);
document.addEventListener('click',async e=>{const s=e.target.closest('[data-fs]');if(!s)return;const[k,i]=s.dataset.fs.split(':');const q=foundStore[k]?.[+i];if(!q)return;
  s.disabled=true;s.textContent='מחפשת…';const box=s.closest('.tfound');await shop(s.closest('.missing').querySelector('.prods'),q);s.textContent='חיפוש שוב';s.disabled=false;
  if(box){const done=()=>keepFind(box);done();setTimeout(done,4000)}});
function keepFind(box){
  if(!box)return;
  const store={};box.querySelectorAll('[data-fs]').forEach(b=>{const k=b.dataset.fs.split(':')[0];if(foundStore[k])store[k]=foundStore[k]});
  const clone=box.cloneNode(true);clone.querySelectorAll('.bar').forEach(x=>x.parentElement?.remove());
  const rec={html:clone.innerHTML,store};
  if(box.id==='lookFound'){T.lookFound=rec;return}
  const rid=box.dataset.rid;if(!rid)return;T.finds[rid]=rec;dput('kv','tryfinds',T.finds);
}
// search by image: Google Lens (exact product), share to the Google app, or save the photo
let lensFile=null;
async function openLens(blob){
  if(!blob){toast('אין תמונה לחיפוש');return}
  const c=await blobCanvas(blob,1600);const b=await toBlob(c,'image/jpeg',.9);
  lensFile=new File([b],'look.jpg',{type:'image/jpeg'});
  const url=URL.createObjectURL(lensFile);
  const canShare=!!(navigator.canShare&&navigator.canShare({files:[lensFile]}));
  openSheet(`<div class="sheethead"><h2>חיפוש לפי תמונה</h2><button data-close>סגירה</button></div>
  <div class="lensprev"><img src="${esc(url)}" alt=""></div>
  <p class="small">Google Lens מחפש לפי התמונה עצמה ולא לפי תיאור, ולכן לפעמים מוצא את אותו פריט בדיוק.</p>
  <div class="lensbtns">
  ${canShare?'<button class="primary" id="lensShare">שליחה לאפליקציית Google</button><p class="small muted">בחלון שנפתח בוחרים <b>Google</b> (אם לא רואים, גוללים ימינה ← "עוד"). אפליקציית Google תחפש לפי התמונה, ואפשר לסמן באצבע רק את הבגד.</p>':''}
  <a class="btnlink" href="${esc(url)}" download="look.jpg">שמירת התמונה</a>
  <a class="btnlink" href="https://lens.google.com/" target="_blank" rel="noopener noreferrer">פתיחת Google Lens (ושם מעלים את התמונה)</a>
  </div>
  <details class="guide"${canShare?'':' open'}><summary>ככה עושים את זה ידנית</summary><ol class="steps">
  <li>שומרים את התמונה (בכפתור למעלה, או לחיצה ארוכה על התמונה ← "שמירה בתמונות").</li>
  <li>פותחים את אפליקציית Google ולוחצים על סמל המצלמה בשורת החיפוש.</li>
  <li>בוחרים את התמונה מהגלריה ומסמנים את הבגד. למטה יופיעו חנויות שמוכרות אותו.</li>
  <li>באייפון אפשר גם: לפתוח את התמונה באפליקציית "תמונות", ללחוץ לחיצה ארוכה על הבגד ולבחור "חיפוש".</li></ol></details>`);
  $('#lensShare')?.addEventListener('click',()=>navigator.share({files:[lensFile]}).catch(()=>{}));
}
document.addEventListener('click',async e=>{const l=e.target.closest('[data-tlens]');if(!l)return;const r=T.list.find(x=>x.id===l.dataset.tlens);openLens(r&&(r.look&&await dget('blobs',r.look)||await dget('blobs',r.img)))});
// in the fitting room: find the clothes of a look photo, right where you are
async function findInto(target,blob,note,btn){
  if(!S.settings.key){toast('צריך מפתח API בהגדרות.');return}
  if(btn)btn.disabled=true;
  const cx=cancelable();
  target.innerHTML=cx.btn+'<p class="small">מזהה את הבגדים בתמונה…</p><div class="bar"><i></i></div>';
  try{const key='f'+newId();const list=await detectItems(blob,note,cx.signal);target.innerHTML=`<h3 class="small">איפה קונים את זה</h3>`+foundHTML(key,list,list.length>1);keepFind(target);if(list.length===1)autoFirst(target,key)}
  catch(err){target.innerHTML=`<p class="small">${esc(friendly(err))}</p>`}
  cx.done();
  if(btn)btn.disabled=false;
}
// stylist tab box
let findBlob=null,findUrl='';
function setFind(blob){findBlob=blob;if(findUrl)URL.revokeObjectURL(findUrl);findUrl=URL.createObjectURL(blob);$('#findPrev').innerHTML=`<div class="findprev"><img src="${esc(findUrl)}" alt=""></div>`;$('#findGo').disabled=false;$('#findLens').disabled=false}
$('#findFile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)setFind(f)});
$('#findGo').onclick=e=>{if(!S.settings.key){toast('צריך מפתח API בהגדרות.');return}const cx=cancelable();showOut(e.currentTarget,'מזהה את הבגדים בתמונה…',async()=>{
  $('#out .box')?.insertAdjacentHTML('afterbegin',cx.btn);
  let list;try{list=await detectItems(findBlob,str($('#findNote').value,200),cx.signal)}finally{cx.done()}
  const key='s'+newId();
  setTimeout(()=>autoFirst($('#out'),key),0);
  return`<div class="box"><div class="row"><div class="findprev small"><img src="${esc(findUrl)}" alt=""></div><div style="flex:1"><h2>מה מצאתי בתמונה</h2></div></div>${foundHTML(key,list)}</div>`},true)};
$('#findLens').onclick=()=>openLens(findBlob);
$('#lookLens').onclick=()=>{if(!T.look){toast('בחרי תמונה של לוק');return}openLens(T.look.blob)};
$('#lookFind').onclick=async e=>{if(!T.look){toast('בחרי תמונה של לוק');return}if(!T.look.id)T.look.id=await putBlob(T.look.blob);findInto($('#lookFound'),T.look.blob,str($('#lookNote').value,200),e.currentTarget)};
// before buying
let buyBlob=null,buyUrl='';
$('#buyFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;buyBlob=f;if(buyUrl)URL.revokeObjectURL(buyUrl);buyUrl=URL.createObjectURL(f);$('#buyPrev').innerHTML=`<span class="tile" style="max-width:160px"><img src="${esc(buyUrl)}" alt=""></span>`;$('#buyGo').disabled=false});
$('#buyGo').onclick=e=>showOut(e.currentTarget,'בודקת את הבגד מול הארון שלך…',async()=>{
  const img=await forApi(buyBlob,1280);
  const r=await askJSON(`The image shows a clothing item the client is considering buying (a product photo or a store screenshot). Extra info from the client: ${$('#buyNote').value.trim()||'none'}.
${skill()}
WARDROBE (id | name | category | colors | style | seasons | occasions):
${wardrobeText()}
Identify the item, then judge it against the wardrobe: does it fill a gap, how many owned items it pairs with, and whether the client already owns something nearly identical.
verdict: "buy", "maybe" or "skip". Write all text in Hebrew.
Reply with only JSON: {"product":{"name":"","category":""},"verdict":"buy","reason":"","pairsWith":0,"similarIds":[],"outfits":[{"title":"","itemIds":[],"why":"","tip":""}]}`,[img],{temperature:.5});
  const V={buy:['v-buy','שווה לקנות'],maybe:['v-maybe','אולי'],skip:['v-skip','מיותר']}[r?.verdict]||['v-maybe','אולי'];
  const sim=arr(r?.similarIds).map(id=>S.items.find(i=>i.id===String(id))).filter(Boolean);
  const name=str(r?.product?.name||'הבגד החדש');
  const looks=arr(r?.outfits).map(L=>({title:str(L?.title,80),why:str(L?.why,400),tip:str(L?.tip,300),items:arr(L?.itemIds).map(id=>S.items.find(i=>i.id===String(id))).filter(Boolean),extra:buyUrl,extraBlob:buyBlob})).filter(L=>L.items.length);
  return`<div class="box"><div class="row"><span class="tile" style="width:110px"><img src="${esc(buyUrl)}" alt=""></span><div style="flex:1;display:grid;gap:6px"><h2>${esc(name)}</h2><span><span class="verdict ${V[0]}">${V[1]}</span></span><p class="small muted">מתאים לבערך ${num(r?.pairsWith)} פריטים בארון</p></div></div>
  <p>${esc(str(r?.reason,600))}</p>
  ${sim.length?`<div><b>דומה למה שכבר יש לך:</b><div class="strip" style="margin-top:8px">${sim.map(i=>`<button class="card" data-item="${esc(i.id)}">${tile(i)}<small>${esc(i.name)}</small></button>`).join('')}</div></div>`:''}</div>
  ${looks.length?`<h2>לוקים עם הבגד החדש</h2>`+looksHTML('buy',looks):''}`});
// profile
function fillProfile(){$('#pStyle').value=P().style||'';$('#pStores').value=P().stores||'';$('#pBudget').value=P().budget||'';$('#pRules').value=P().rules||DEFAULT_RULES;$('#dCity').value=P().city||''}
$('#pSave').onclick=async()=>{S.profile={...S.profile,style:str($('#pStyle').value,1500),stores:str($('#pStores').value,300),budget:str($('#pBudget').value,60),rules:str($('#pRules').value,4000)||DEFAULT_RULES};await dput('kv','profile',S.profile);toast('נשמר')};
$('#pReset').onclick=()=>{$('#pRules').value=DEFAULT_RULES};

/* ======================= today: weather + daily look ======================= */
const WMO={0:'שמיים בהירים',1:'בהיר ברובו',2:'מעונן חלקית',3:'מעונן',45:'ערפל',48:'ערפל',51:'טפטוף',53:'טפטוף',55:'טפטוף',61:'גשם קל',63:'גשם',65:'גשם חזק',71:'שלג',73:'שלג',75:'שלג',80:'ממטרים',81:'ממטרים',82:'ממטרים חזקים',95:'סופות רעמים',96:'סופות רעמים',99:'סופות רעמים'};
async function weather(city){
  const g=await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=he&name=${encodeURIComponent(city)}`).then(r=>r.json());
  const p=g?.results?.[0];if(!p)throw new ApiErr('לא מצאתי את העיר הזו.');
  const f=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,wind_speed_10m_max&timezone=auto&forecast_days=1`).then(r=>r.json());
  const d=f?.daily;if(!d)throw new ApiErr('מזג האוויר לא זמין כרגע.');
  return{place:p.name,hi:Math.round(d.temperature_2m_max[0]),lo:Math.round(d.temperature_2m_min[0]),rain:d.precipitation_probability_max?.[0]??0,code:d.weather_code?.[0],wind:Math.round(d.wind_speed_10m_max?.[0]??0)};
}
$('#daily').onclick=async e=>{
  const b=e.currentTarget,city=$('#dCity').value.trim();
  if(!city){toast('כתבי עיר');$('#dCity').focus();return}
  if(!needItems())return;
  if(city!==P().city){S.profile.city=city;dput('kv','profile',S.profile)}
  b.disabled=true;$('#dailyLooks').innerHTML=busy('בודקת את מזג האוויר…');
  try{
    const w=await weather(city);const desc=WMO[w.code]||'';
    $('#weather').innerHTML=`<b>${w.hi}°</b><div><strong>${esc(w.place)}</strong><br><span class="small muted">${esc(desc)} · בין ${w.lo}° ל-${w.hi}° · סיכוי לגשם ${num(w.rain)}%</span></div>`;
    $('#dailyLooks').innerHTML=busy('הסטייליסטית בוחרת לוק להיום…');
    const ws=wearStats();
    const r=await askJSON(looksPrompt({occ:$('#dOcc').value,weather:`${desc}, low ${w.lo}°C, high ${w.hi}°C, ${w.rain}% chance of rain, wind ${w.wind} km/h`,notes:`today is ${today()}. Prefer items not worn in the last few days; recently worn: ${S.items.filter(i=>daysSince(ws[i.id]?.last)<=3).map(i=>i.id).join(', ')||'none'}.`}),[],{temperature:.8,fast:true});
    $('#dailyLooks').innerHTML=looksHTML('day',cleanLooks(r));hydrate($('#dailyLooks'));
  }catch(err){$('#dailyLooks').innerHTML=`<div class="box"><p>${esc(err instanceof ApiErr&&!/NO_KEY/.test(err.message)&&/[א-ת]/.test(err.message)?err.message:friendly(err))}</p></div>`}
  b.disabled=false;
};

/* ======================= boards ======================= */
const RANK=['מעיל','ז׳קט','חולצה','טופ','סוודר','שמלה','אוברול','בגד ים','חצאית','מכנסיים','ג׳ינס','נעליים','תיק','כובע','צעיף','חגורה','תכשיט','משקפיים','אחר'];
const SLOTS=[[6,4,44],[52,5,42],[8,44,40],[54,40,38],[12,70,28],[58,70,26],[36,28,26],[70,30,22]];
async function lookToBoard(L){
  const its=[...L.items].sort((a,b)=>RANK.indexOf(a.category)-RANK.indexOf(b.category));
  const els=[];
  if(L.extraBlob){els.push({id:newId(),kind:'image',ref:await putBlob(await cutWhite(L.extraBlob))})}
  for(const it of its)els.push({id:newId(),kind:'item',ref:it.id});
  els.splice(SLOTS.length);
  els.forEach((e,i)=>Object.assign(e,{x:SLOTS[i][0],y:SLOTS[i][1],w:SLOTS[i][2],z:i+1,rot:0}));
  els.push({id:newId(),kind:'text',text:L.title,x:5,y:89,w:90,z:30,rot:0,size:6});
  return{id:newId(),title:L.title,bg:'#f4efe9',elements:els,created:Date.now(),updated:Date.now()};
}
const elBlob=e=>e.kind==='item'?S.items.find(i=>i.id===e.ref)?.cut||S.items.find(i=>i.id===e.ref)?.img:e.kind==='image'?e.ref:'';
function elHTML(e,sel){
  const st=`left:${num(e.x)}%;top:${num(e.y)}%;width:${num(e.w)}%;z-index:${num(e.z)|0};transform:rotate(${num(e.rot)}deg)`;
  const cls='el'+(sel===e.id?' sel':'');
  if(e.kind==='text')return`<div class="${cls} txt" data-el="${esc(e.id)}" style="${st};font-size:${num(e.size)||6}cqw">${esc(e.text)}</div>`;
  const b=elBlob(e);return b?`<div class="${cls}" data-el="${esc(e.id)}" style="${st}"><img data-blob="${esc(b)}" alt="" draggable="false"></div>`:'';
}
const stageHTML=(b,sel)=>arr(b.elements).map(e=>elHTML(e,sel)).join('');
function renderBoards(){
  const list=[...S.boards].sort((a,b)=>num(b.updated)-num(a.updated));
  $('#boards').innerHTML=list.length?list.map(b=>`<button class="bcard" data-b="${esc(b.id)}"><div class="stage mini" style="background:${hex(b.bg)}">${stageHTML(b)}</div>${esc(b.title||'לוק')}<small>${arr(b.elements).length} פריטים</small></button>`).join('')
   :`<div class="empty" style="grid-column:1/-1"><h3>עוד אין לוקים</h3><p class="muted">פותחים לוח חדש, או שומרים לוק שהסטייליסטית הציעה.</p></div>`;
  hydrate($('#boards'));
}
$('#boards').addEventListener('click',e=>{const c=e.target.closest('[data-b]');if(!c)return;const b=S.boards.find(x=>x.id===c.dataset.b);if(b)openBoard(structuredClone(b))});
$('#newBoard').onclick=()=>{const b={id:newId(),title:'לוק חדש',bg:'#f4efe9',elements:[],created:Date.now(),updated:Date.now()};openBoard(b);saveSoon(0)};
let cur=null,sel=null,dragging=false;
function openBoard(b){cur=b;sel=null;$('#boardList').hidden=true;$('#editor').hidden=false;$('#bTitle').value=b.title||'';$('#bBg').value=hex(b.bg);drawStage();scrollTo(0,0)}
$('#back').onclick=()=>{flushSave();cur=null;$('#editor').hidden=true;$('#boardList').hidden=false;renderBoards()};
$('#delBoard').onclick=e=>confirmBtn(e.currentTarget,async()=>{const b=cur;clearTimeout(saveT);cur=null;await ddel('boards',b.id);S.boards=S.boards.filter(x=>x.id!==b.id);$('#editor').hidden=true;$('#boardList').hidden=false;renderBoards()});
const stage=$('#stage');
function drawStage(){stage.style.background=hex(cur.bg);stage.innerHTML=stageHTML(cur,sel);hydrate(stage);showSel()}
function showSel(){const e=cur?.elements.find(x=>x.id===sel);$('#selbar').hidden=!e;const t=$('#selText');t.hidden=!(e&&e.kind==='text');if(e&&e.kind==='text'&&document.activeElement!==t)t.value=e.text;$$('#stage .el').forEach(x=>{x.classList.toggle('sel',x.dataset.el===sel);x.querySelector('.handle')?.remove();if(x.dataset.el===sel)x.insertAdjacentHTML('beforeend','<span class="handle" aria-hidden="true"></span>')});syncSize()}
let saveT,chain=Promise.resolve();
function saveSoon(ms=500){clearTimeout(saveT);saveT=setTimeout(flushSave,ms)}
function flushSave(){clearTimeout(saveT);if(!cur)return;cur.updated=Date.now();const b=structuredClone(cur);chain=chain.then(()=>saveBoard(b)).catch(e=>toast('השמירה נכשלה'))}
// gestures: drag to move, pinch (two fingers) to resize and rotate, corner handle to resize
const ptrs=new Map();let gest=null;
const selIt=()=>cur?.elements.find(x=>x.id===sel);
const selEl=()=>stage.querySelector(`[data-el="${CSS.escape(sel||'')}"]`);
function applyEl(it,el=selEl()){if(!el)return;el.style.left=it.x+'%';el.style.top=it.y+'%';el.style.width=it.w+'%';el.style.transform=`rotate(${num(it.rot)}deg)`;if(it.kind==='text')el.style.fontSize=(num(it.size)||6)+'cqw';syncSize()}
function setSize(it,w){w=Math.max(5,Math.min(150,w));const k=w/num(it.w||w);if(it.kind==='text')it.size=Math.max(1.5,num(it.size||6)*k);
  const cx=num(it.x)+num(it.w)/2;it.w=Math.round(w*10)/10;it.x=Math.round((cx-it.w/2)*10)/10}
function startGesture(mode){
  const it=selIt(),r=stage.getBoundingClientRect(),P=[...ptrs.values()];
  if(!it||!P.length){gest=null;return}
  const base={it,r,x:num(it.x),y:num(it.y),w:num(it.w),size:num(it.size||6),rot:num(it.rot),moved:false};
  if(P.length>=2){const[a,b]=P;gest={...base,mode:'pinch',d:Math.hypot(b.x-a.x,b.y-a.y)||1,ang:Math.atan2(b.y-a.y,b.x-a.x),cx:(a.x+b.x)/2,cy:(a.y+b.y)/2}}
  else gest={...base,mode,sx:P[0].x,sy:P[0].y};
  dragging=true;
}
stage.addEventListener('pointerdown',e=>{
  const h=e.target.closest('.handle'),el=e.target.closest('.el');
  if(!el&&!ptrs.size){sel=null;showSel();return}
  if(el&&!ptrs.size&&el.dataset.el!==sel){sel=el.dataset.el;showSel()}
  if(!selIt())return;
  e.preventDefault();ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});try{stage.setPointerCapture(e.pointerId)}catch{}
  startGesture(h?'resize':'move');
});
stage.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId)||!gest)return;
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const g=gest,it=g.it,W=g.r.width,H=g.r.height,P=[...ptrs.values()];g.moved=true;
  if(g.mode==='pinch'&&P.length>=2){const[a,b]=P,d=Math.hypot(b.x-a.x,b.y-a.y),ang=Math.atan2(b.y-a.y,b.x-a.x);
    it.w=g.w;it.x=g.x;it.size=g.size;setSize(it,g.w*d/g.d);
    it.rot=Math.round(g.rot+(ang-g.ang)*180/Math.PI);
    it.x=Math.round((it.x+((a.x+b.x)/2-g.cx)/W*100)*10)/10;it.y=Math.round((g.y+((a.y+b.y)/2-g.cy)/H*100)*10)/10}
  else if(g.mode==='resize'){it.w=g.w;it.x=g.x;it.size=g.size;const dx=e.clientX-g.sx,dy=e.clientY-g.sy;setSize(it,g.w+(dx+dy)/W*100*.75);it.x=g.x}
  else if(g.mode==='move'){it.x=Math.round((g.x+(e.clientX-g.sx)/W*100)*10)/10;it.y=Math.round((g.y+(e.clientY-g.sy)/H*100)*10)/10}
  applyEl(it);
});
function endPtr(e){if(!ptrs.delete(e.pointerId))return;const moved=gest?.moved;
  if(ptrs.size)startGesture('move');else{gest=null;dragging=false}
  if(moved)saveSoon()}
stage.addEventListener('pointerup',endPtr);stage.addEventListener('pointercancel',endPtr);
// mouse wheel resizes on a computer
stage.addEventListener('wheel',e=>{const it=selIt();if(!it||!e.target.closest('.el'))return;e.preventDefault();setSize(it,num(it.w)*(e.deltaY<0?1.06:1/1.06));applyEl(it);saveSoon(600)},{passive:false});
function syncSize(){const it=selIt(),s=$('#selSize');if(it&&s&&document.activeElement!==s)s.value=Math.round(num(it.w))}
$('#selSize').addEventListener('input',e=>{const it=selIt();if(!it)return;setSize(it,+e.target.value);applyEl(it);saveSoon(600)});
$('#selbar').addEventListener('click',e=>{
  const a=e.target.closest('[data-act]')?.dataset.act;const it=cur?.elements.find(x=>x.id===sel);if(!a||!it)return;
  const zs=cur.elements.map(x=>num(x.z));
  if(a==='bigger'){it.w=Math.min(100,num(it.w)*1.15);if(it.kind==='text')it.size=num(it.size||6)*1.15}
  if(a==='smaller'){it.w=Math.max(6,num(it.w)/1.15);if(it.kind==='text')it.size=Math.max(2,num(it.size||6)/1.15)}
  if(a==='rotL')it.rot=num(it.rot)-8;
  if(a==='rotR')it.rot=num(it.rot)+8;
  if(a==='front')it.z=Math.max(...zs)+1;
  if(a==='back')it.z=Math.min(...zs)-1;
  if(a==='del'){cur.elements=cur.elements.filter(x=>x!==it);sel=null}
  drawStage();saveSoon();
});
$('#selText').addEventListener('input',e=>{const it=cur?.elements.find(x=>x.id===sel);if(!it)return;it.text=str(e.target.value,200);const d=stage.querySelector(`[data-el="${CSS.escape(it.id)}"]`);if(d)d.textContent=it.text;saveSoon(800)});
$('#bTitle').addEventListener('input',e=>{if(!cur)return;cur.title=str(e.target.value,80);saveSoon(800)});
$('#bBg').addEventListener('input',e=>{if(!cur)return;cur.bg=hex(e.target.value);stage.style.background=cur.bg;saveSoon(800)});
const topZ=()=>Math.max(0,...cur.elements.map(x=>num(x.z)))+1;
$('#addText').onclick=()=>{const t={id:newId(),kind:'text',text:'הלוק שלי',x:10,y:40,w:80,z:topZ(),rot:0,size:7};cur.elements.push(t);sel=t.id;drawStage();saveSoon();$('#selText').focus()};
$('#addItem').onclick=()=>{
  if(!S.items.length){toast('הארון ריק. קודם מוסיפים בגדים.');return}
  openSheet(`<div class="sheethead"><h2>בחירת בגד</h2><button data-close>סגירה</button></div>${pickTabs()}<div class="pick">${S.items.map(i=>`<button class="card" data-pick="${esc(i.id)}">${tile(i)}<small>${esc(i.name)}</small></button>`).join('')}</div>`);
  panel.querySelector('.pick').addEventListener('click',e=>{const p=e.target.closest('[data-pick]');if(!p)return;const n={id:newId(),kind:'item',ref:p.dataset.pick,x:30,y:25,w:40,z:topZ(),rot:0};cur.elements.push(n);sel=n.id;closeSheet();drawStage();saveSoon()});
};
$('#addImg').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!cur)return;
  const c=await blobCanvas(f,1200);const id=await putBlob(await toBlob(c,'image/jpeg',.88));const w=Math.round(Math.min(50,75*c.width/c.height));const n={id:newId(),kind:'image',ref:id,x:Math.round((100-w)/2),y:8,w,z:topZ(),rot:0};cur.elements.push(n);sel=n.id;drawStage();saveSoon();
});
$('#tryBoard').onclick=()=>{const ids=cur.elements.filter(e=>e.kind==='item').map(e=>e.ref);if(!ids.length){toast('אין בגדים מהארון בלוק הזה');return}flushSave();goTry(ids)};
$('#woreBoard').onclick=async()=>{const ids=cur.elements.filter(e=>e.kind==='item').map(e=>e.ref);if(!ids.length){toast('אין בגדים מהארון בלוק הזה');return}await logWear(ids,cur.title);toast('נרשם ביומן של היום')};
// share: render the board to an image
async function boardImage(b){
  const W=1080,H=1350,c=canvasOf(W,H),x=c.getContext('2d');
  x.fillStyle=hex(b.bg);x.fillRect(0,0,W,H);
  await document.fonts?.load?.('700 40px "Frank Ruhl Libre"').catch(()=>{});
  for(const e of[...arr(b.elements)].sort((p,q)=>num(p.z)-num(q.z))){
    const L=num(e.x)/100*W,T=num(e.y)/100*H,w=num(e.w)/100*W;
    x.save();
    if(e.kind==='text'){const fs=(num(e.size)||6)/100*W;x.font=`700 ${fs}px "Frank Ruhl Libre",Georgia,serif`;x.fillStyle='#171416';x.textAlign='center';x.direction='rtl';x.textBaseline='top';
      x.translate(L+w/2,T+fs*.6);x.rotate(num(e.rot)*Math.PI/180);String(e.text).split('\n').forEach((ln,i)=>x.fillText(ln,0,-fs*.6+i*fs*1.1,w))}
    else{const id=elBlob(e);if(id){const im=await loadImg(await blobUrl(id));const h=w*im.naturalHeight/im.naturalWidth;x.translate(L+w/2,T+h/2);x.rotate(num(e.rot)*Math.PI/180);x.drawImage(im,-w/2,-h/2,w,h)}}
    x.restore();
  }
  return toBlob(c,'image/jpeg',.92);
}
$('#share').onclick=async e=>{
  const b=e.currentTarget;b.disabled=true;flushSave();
  try{const blob=await boardImage(cur);const file=new File([blob],(cur.title||'look').replace(/[\\/:*?"<>|]/g,'')+'.jpg',{type:'image/jpeg'});
    if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:cur.title,text:cur.title}).catch(()=>{})}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('התמונה ירדה למכשיר. אפשר לשלוח אותה לחברות.')}}
  catch(err){toast('לא הצלחתי ליצור את התמונה')}
  b.disabled=false;
};

/* ======================= try-on ======================= */
const T={me:'',people:[],list:[],sel:[],look:null,finds:{}};
const RATIOS=['1:1','2:3','3:2','3:4','4:3','4:5','5:4','9:16','16:9'];
const nearRatio=(w,h)=>RATIOS.reduce((b,r)=>{const[a,c]=r.split(':').map(Number);return Math.abs(Math.log(a/c)-Math.log(w/h))<Math.abs(Math.log(b[0]/b[1])-Math.log(w/h))?[a,c]:b},[3,4]).join(':');
const PICK_GROUPS=[['חלק עליון',['חולצה','טופ','סוודר']],['חלק תחתון',['חצאית','מכנסיים','ג׳ינס']],['מעיל, ג׳קט או קרדיגן',['ז׳קט','מעיל']],['שמלות ואוברולים',['שמלה','אוברול','בגד ים']],['נעליים',['נעליים']],['אקססוריז',['תיק','כובע','צעיף','חגורה','תכשיט','משקפיים']]];
const pickTabs=()=>`<div class="chips pktabs" role="group" aria-label="סוג פריט">${[['','הכול'],...PICK_GROUPS.map(g=>[g[0],g[0]]),['אחר','אחר']].filter(([g])=>!g||S.items.some(i=>groupOf(i)===g)).map(([g,l])=>`<button class="chip" data-ptab="${esc(g)}" aria-pressed="${!g}">${esc(l)}</button>`).join('')}</div>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-ptab]');if(!b)return;const root=b.closest('.panel')||document;root.querySelectorAll('[data-ptab]').forEach(c=>c.setAttribute('aria-pressed',c===b));root.querySelectorAll('.pick .card').forEach(c=>{const it=S.items.find(i=>i.id===(c.dataset.pick||c.querySelector('input')?.value));c.hidden=!!b.dataset.ptab&&(!it||groupOf(it)!==b.dataset.ptab)})});
function groupOf(it){const c=it.category||'',t=[it.name,it.visual,...arr(it.styles)].join(' ');if(/קרדיגן|cardigan|blazer|בלייזר/i.test(t)&&!['שמלה','אוברול'].includes(c))return'מעיל, ג׳קט או קרדיגן';return(PICK_GROUPS.find(g=>g[1].includes(c))||['אחר'])[0]}
function goTry(ids){T.sel=[...new Set(ids)].filter(id=>S.items.some(i=>i.id===id));location.hash='tryon';openMode('closet');$('#tryNote').value='';renderTry();setTimeout(()=>{$('#mode-closet').scrollIntoView({behavior:'smooth',block:'start'});if(T.me&&S.settings.key&&T.sel.length)runTry(T.sel,'');else if(!T.me)toast('קודם מוסיפים ובוחרים דמות, ואז לוחצים על הלבשה')},250)}
function renderTry(){
  const cur=T.people.find(x=>x.img===T.me);
  $('#people').innerHTML=T.people.map(x=>`<button class="person" data-person="${esc(x.img)}" aria-pressed="${x.img===T.me}"><span class="arch"><img data-blob="${esc(x.img)}" alt=""></span><small>${esc(x.name)}</small></button>`).join('')
    +`<label class="person add"><span class="arch"><b>+</b></span><small>הוספת דמות</small><input id="meFile" type="file" accept="image/*" class="hidefile"></label>`;
  $('#meBox').innerHTML=cur?`<div class="row center mebar"><b>מודדים על: ${esc(cur.name)}</b><button data-prename>שינוי שם</button><button class="danger" data-pdel>מחיקה</button></div>`
    :'<p class="muted small">עוד אין דמויות. מוסיפים תמונה של כל הגוף.</p>';
  T.sel=T.sel.filter(id=>S.items.some(i=>i.id===id));
  $('#trySel').innerHTML=T.sel.length?T.sel.map(id=>{const it=S.items.find(i=>i.id===id);return`<span class="card">${tile(it)}<small>${esc(it.name)}</small><button class="x" data-unsel="${esc(id)}" aria-label="הסרה">×</button></span>`}).join(''):'<p class="muted small">לא נבחרו בגדים.</p>';
  renderAlbum();
  $('#lookBox').innerHTML=T.look?`<img src="${T.look.url}" alt="תמונת הלוק">`:'';
  for(const f of Object.values(T.finds))Object.assign(foundStore,f.store||{});
  if(T.lookFound){Object.assign(foundStore,T.lookFound.store);if(!$('#lookFound').childElementCount)$('#lookFound').innerHTML=T.lookFound.html}
  hydrate($('#v-tryon'));
}
async function loadPeople(){
  T.people=arr(await dget('kv','people')).filter(x=>x&&x.img);
  T.me=await dget('kv','me')||'';
  if(T.me&&!T.people.some(x=>x.img===T.me)){T.people.unshift({img:T.me,name:'אני'});await dput('kv','people',T.people)}
  if(!T.me&&T.people[0])T.me=T.people[0].img;
}
const savePeople=()=>dput('kv','people',T.people);
async function choosePerson(img){T.me=img;await dput('kv','me',img);renderTry()}
$('#v-tryon').addEventListener('change',async e=>{
  if(e.target.id!=='meFile')return;
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const name=str(prompt('איך לקרוא לדמות הזו?',T.people.length?'דמות '+(T.people.length+1):'אני')||'',40)||('דמות '+(T.people.length+1));
  const c=await blobCanvas(f,2000);const id=await putBlob(await toBlob(c,'image/jpeg',.9));
  T.people.push({img:id,name});await savePeople();await choosePerson(id);toast('הדמות נוספה ונבחרה');
});
$('#v-tryon').addEventListener('click',async e=>{
  const pb=e.target.closest('[data-person]');if(pb){choosePerson(pb.dataset.person);return}
  const cur=T.people.find(x=>x.img===T.me);if(!cur)return;
  if(e.target.closest('[data-prename]')){const n=str(prompt('שם חדש לדמות',cur.name)||'',40);if(n){cur.name=n;await savePeople();renderTry()}}
  if(e.target.closest('[data-pdel]')){if(!confirm(`למחוק את הדמות "${cur.name}"? המדידות שכבר נעשו נשארות.`))return;
    T.people=T.people.filter(x=>x!==cur);await savePeople();if(!T.list.some(r=>r.me===cur.img))ddel('blobs',cur.img);
    await choosePerson(T.people[0]?.img||'')}
});
$('#tryPick').onclick=()=>{
  if(!S.items.length){toast('הארון ריק. קודם מוסיפים בגדים.');return}
  openSheet(`<div class="sheethead"><h2>מה למדוד?</h2><button data-close>סגירה</button></div>
  ${pickTabs()}
  <div class="pick">${S.items.map(i=>`<label class="card" data-g="${esc(groupOf(i))}">${tile(i)}<input type="checkbox" value="${esc(i.id)}"${T.sel.includes(i.id)?' checked':''}><small>${esc(i.name)}</small></label>`).join('')}</div>
  <div class="row" style="margin-top:14px"><button class="primary" id="pickSave">אישור</button></div>`);
  $('#pickSave').onclick=()=>{T.sel=$$('.pick input:checked').map(x=>x.value);closeSheet();renderTry()};
};
$('#trySel').addEventListener('click',e=>{const b=e.target.closest('[data-unsel]');if(b){T.sel=T.sel.filter(x=>x!==b.dataset.unsel);renderTry()}});
const KEEP_ME=`MOST IMPORTANT: the result must clearly be the same real person as in image 1.
- Face: keep exactly the same face from image 1: facial features, face shape, eyes, nose, lips, eyebrows, skin texture, makeup, expression and age. Do not beautify, retouch, slim or change the face in any way.
- Body: keep exactly the same body shape, proportions, height, weight, shoulders, waist, hips, bust, arms and legs as in image 1. Do not make the body thinner, curvier, taller or different. The clothes adapt to the body, never the body to the clothes.
- Also keep the same hair, skin tone, hands, pose, background, framing and lighting as in image 1.`;
function tryPrompt(items,note){
  return`You are a virtual fitting room. Image 1 is a photo of a real person. Images 2 to ${items.length+1} are clothing items, in this order:
${items.map((it,k)=>`${k+2}. ${it.name}${it.category?` (${it.category})`:''}${it.visual?` - ${it.visual}`:''}`).join('\n')}
Create one photorealistic photo of the SAME person from image 1 wearing exactly these clothing items.
${KEEP_ME}
- Replace only the clothes that these items cover; keep the person's other clothes as they are, unless they would clash with how the new items are worn.
- Copy each garment exactly: same color, pattern, fabric, texture, length, cut and details. Fit it naturally to the body, with realistic folds and shadows.
- Do not add text, logos, watermarks or extra people.${note?`\nUser note: ${note}`:''}`;
}
async function runTry(ids,note){
  if(!S.settings.key){toast('צריך מפתח API בהגדרות.');return}
  if(!T.me){toast('קודם מוסיפים ובוחרים דמות.');return}
  const items=ids.map(id=>S.items.find(i=>i.id===id)).filter(Boolean);
  if(!items.length){toast('בחרי לפחות בגד אחד');return}
  if(items.length>6){toast('עד 6 בגדים במדידה אחת');return}
  const st=$('#tryStatus'),go=$('#tryGo');go.disabled=true;st.innerHTML=busy('Gemini מלביש אותך… זה לוקח כחצי דקה.');
  try{
    const meB=await dget('blobs',T.me);const me=await forApi(meB,1536);
    const imgs=[me];for(const it of items)imgs.push(await forApi(await dget('blobs',it.img),1024));
    const out=await genImage(tryPrompt(items,note),imgs,nearRatio(me.canvas.width,me.canvas.height));
    const r={id:newId(),img:await putBlob(out),me:T.me,itemIds:items.map(i=>i.id),note,at:Date.now(),saved:false};
    T.list.unshift(r);await dput('kv','tryons',T.list);st.innerHTML='';renderTry();toast('המדידה מוכנה');
    if(location.hash==='#tryon'&&sheet.hidden)openLook(r.id,true);else $('#tryRes').scrollIntoView({behavior:'smooth'});
  }catch(err){st.innerHTML=`<div class="box"><p>${esc(friendly(err))}</p></div>`}
  go.disabled=false;
}
// look from an inspiration photo (Pinterest, Instagram…)
function setLook(blob,id=''){if(T.look)URL.revokeObjectURL(T.look.url);T.look={blob,id,url:URL.createObjectURL(blob)};openMode('look');renderTry()}
function openMode(m,toggle){['closet','look'].forEach(k=>{const on=k===m&&!(toggle&&!$('#mode-'+k).hidden);$('#mode-'+k).hidden=!on;document.querySelector(`[data-mode="${k}"]`).setAttribute('aria-expanded',on)})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b)openMode(b.dataset.mode,true)});
$('#lookFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const c=await blobCanvas(f,1600);setLook(await toBlob(c,'image/jpeg',.9))});
function lookPrompt(note){
  return`You are a virtual fitting room. Image 1 is a photo of a real person. Image 2 is an inspiration photo of an outfit (for example from Pinterest), worn by someone else.
First identify the outfit in image 2${note?' (only the pieces the user asks for below)':' (the clothing, shoes and accessories that are visible)'}. Then create one photorealistic photo of the SAME person from image 1 wearing that outfit.
${KEEP_ME}
- Take ONLY the clothes from image 2. Never use the face, body, proportions, pose or background of the person in image 2.
- Copy each garment exactly: same color, pattern, fabric, texture, length, cut, fit and styling (tucked, layered, rolled sleeves and so on). Fit it naturally to the person's body, with realistic folds and shadows.
- Replace only the clothes that the outfit covers; keep the person's other clothes as they are, unless they would clash with the outfit.
- Do not add text, logos, watermarks or extra people.${note?`\nUser note on which pieces to take: ${note}`:''}`;
}
async function runLook(){
  if(!S.settings.key){toast('צריך מפתח API בהגדרות.');return}
  if(!T.me){toast('קודם מוסיפים ובוחרים דמות.');return}
  if(!T.look){toast('בחרי תמונה של לוק');return}
  const note=str($('#lookNote').value,300),st=$('#lookStatus'),go=$('#lookGo');go.disabled=true;st.innerHTML=busy('Gemini מזהה את הבגדים ומלביש אותך… זה לוקח כחצי דקה.');
  try{
    const me=await forApi(await dget('blobs',T.me),1536),lk=await forApi(T.look.blob,1536);
    const out=await genImage(lookPrompt(note),[me,lk],nearRatio(me.canvas.width,me.canvas.height));
    if(!T.look.id)T.look.id=await putBlob(T.look.blob);
    const r={id:newId(),img:await putBlob(out),me:T.me,look:T.look.id,itemIds:[],note,at:Date.now(),saved:false};
    T.list.unshift(r);await dput('kv','tryons',T.list);st.innerHTML='';renderTry();toast('המדידה מוכנה');
    if(location.hash==='#tryon'&&sheet.hidden)openLook(r.id,true);else $('#tryRes').scrollIntoView({behavior:'smooth'});
  }catch(err){st.innerHTML=`<div class="box"><p>${esc(friendly(err))}</p></div>`}
  go.disabled=false;
}
$('#lookGo').onclick=runLook;
$('#tryGo').onclick=()=>runTry(T.sel,str($('#tryNote').value,300));
document.addEventListener('click',async e=>{
  if(!e.target.closest('#tryRes,.lookpage'))return;
  const tf=e.target.closest('[data-tfind]');
  if(tf){const r=T.list.find(x=>x.id===tf.dataset.tfind);const b=r&&(r.look&&await dget('blobs',r.look)||await dget('blobs',r.img));if(!b){toast('תמונת הלוק כבר לא שמורה');return}findInto(tf.closest('.tryitem,.lookpage').querySelector('.tfound'),b,r.note||'',tf);return}
  const d=e.target.closest('[data-tdel]'),sh=e.target.closest('[data-tshare]'),ag=e.target.closest('[data-tagain]');
  if(d){const r=T.list.find(x=>x.id===d.dataset.tdel);if(!r||!confirm('למחוק את המדידה?'))return;T.list=T.list.filter(x=>x!==r);await dput('kv','tryons',T.list);if(T.finds[r.id]){delete T.finds[r.id];dput('kv','tryfinds',T.finds)}ddel('blobs',r.img);if(r.look&&!T.list.some(x=>x.look===r.look)&&T.look?.id!==r.look)ddel('blobs',r.look);if(e.target.closest('.lookpage'))closeSheet();renderTry()}
  if(ag){if(e.target.closest('.lookpage')){closeSheet();location.hash='tryon'}const r=T.list.find(x=>x.id===ag.dataset.tagain);if(r&&r.me&&T.people.some(x=>x.img===r.me)&&r.me!==T.me)await choosePerson(r.me);if(r&&r.look){const b=await dget('blobs',r.look);if(b){setLook(b,r.look);$('#lookNote').value=r.note||'';runLook()}return}if(r){T.sel=arr(r.itemIds).filter(id=>S.items.some(i=>i.id===id));openMode('closet');$('#tryNote').value=r.note||'';renderTry();runTry(T.sel,r.note||'')}}
  if(sh){const r=T.list.find(x=>x.id===sh.dataset.tshare);if(!r)return;const b=await dget('blobs',r.img);const file=new File([b],'try-on.'+(/png/.test(b.type)?'png':'jpg'),{type:b.type||'image/png'});
    if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file]}).catch(()=>{});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('התמונה ירדה למכשיר')}}
});

/* ======================= looks album ======================= */
const CATS0=['יומיום','עבודה','ערב ואירועים','חופשה','דייט'];
const LSEASONS=[['קיץ','☀️'],['חורף','❄️'],['אביב','🌸'],['סתיו','🍂'],['כל השנה','🔄']];
const AF={cat:'',season:'',q:''};
let LCATS=[];
const allCats=()=>[...new Set([...CATS0,...LCATS,...T.list.map(r=>r.cat).filter(Boolean)])];
const isSaved=r=>r.saved!==false;
const seasonIcons=r=>arr(r.seasons).map(x=>LSEASONS.find(s=>s[0]===x)?.[1]||'').join('');
const lookItems=r=>WL.filter(w=>w.rid===r.id||(r.look&&w.lookRef===r.look));
function sumText(list){const tot={};list.forEach(w=>{const n=priceNum(w.price);if(n){const c=curOf(w.price);tot[c]=(tot[c]||0)+n}});return Object.entries(tot).map(([c,n])=>c+Math.round(n).toLocaleString('he-IL')).join(' · ')}
const lookLabel=r=>{const who=T.people.find(x=>x.img===r.me)?.name||'';return(who?who+' · ':'')+(r.look?'לוק מתמונה'+(r.note?': '+r.note:''):arr(r.itemIds).map(id=>S.items.find(i=>i.id===id)?.name).filter(Boolean).join(' · '))};
function renderAlbum(){
  const recent=T.list.filter(r=>!isSaved(r)).slice(0,6),saved=T.list.filter(isSaved);
  const cats=allCats();
  if(AF.cat&&AF.cat!=='-'&&!cats.includes(AF.cat))AF.cat='';
  const qq=AF.q.trim().replace(/^#/,'').toLowerCase();
  const shown=saved.filter(r=>(!qq||[...arr(r.tags),r.info||'',r.note||'',r.cat||''].join(' ').toLowerCase().includes(qq))&&(!AF.cat||(AF.cat==='-'?!r.cat:r.cat===AF.cat))&&(!AF.season||arr(r.seasons).includes(AF.season)||arr(r.seasons).includes('כל השנה')));
  const cnt=c=>saved.filter(r=>c==='-'?!r.cat:r.cat===c).length;
  $('#tryRes').innerHTML=
    (recent.length?`<h3 class="albumh">מדידות אחרונות <small class="muted">(שמרי את מה שאהבת לאלבום)</small></h3><div class="recent">${recent.map(r=>`<article class="rcard"><button class="rimg" data-topen="${esc(r.id)}" aria-label="פתיחת המדידה"><img data-blob="${esc(r.img)}" alt=""></button><button class="primary" data-tsave="${esc(r.id)}">שמירה לאלבום</button><button class="danger small" data-tdel="${esc(r.id)}">מחיקה</button></article>`).join('')}</div>`:'')
    +`<h3 class="albumh">הלוקים שלי <small class="muted">(${saved.length})</small></h3>`
    +(saved.length?`<div class="chips" role="group" aria-label="קטגוריה">${[['','הכל',saved.length],...cats.filter(c=>cnt(c)).map(c=>[c,c,cnt(c)]),...(cnt('-')?[['-','ללא קטגוריה',cnt('-')]]:[])].map(([v,l,n])=>`<button class="chip" data-acat="${esc(v)}" aria-pressed="${AF.cat===v}">${esc(l)} (${n})</button>`).join('')}</div>
      <div class="chips" role="group" aria-label="עונה">${[['','כל העונות'],...LSEASONS.filter(s=>s[0]!=='כל השנה').map(s=>[s[0],s[1]+' '+s[0]])].map(([v,l])=>`<button class="chip" data-aseason="${esc(v)}" aria-pressed="${AF.season===v}">${esc(l)}</button>`).join('')}</div>
      <input class="asearch" data-asearch placeholder="חיפוש לפי תגית או מידע" value="${esc(AF.q)}" enterkeyhint="search">${allTags().length?`<div class="chips">${allTags().slice(0,15).map(t=>`<button class="chip" data-atag="${esc(t)}" aria-pressed="${qq===t.toLowerCase()}">#${esc(t)}</button>`).join('')}</div>`:''}
      <div class="lgrid">${shown.map(r=>{const it=lookItems(r);return`<button class="lthumb" data-topen="${esc(r.id)}"><img data-blob="${esc(r.img)}" alt=""><span class="ltag">${esc(r.cat||'ללא קטגוריה')} ${seasonIcons(r)}</span>${arr(r.tags).length?`<span class="ltags">${arr(r.tags).slice(0,3).map(t=>'#'+esc(t)).join(' ')}</span>`:''}${it.length?`<span class="lsum">🛍️ ${it.length}${sumText(it)?' · '+esc(sumText(it)):''}</span>`:''}</button>`}).join('')||'<p class="muted small">אין לוקים בסינון הזה.</p>'}</div>`
      :'<p class="muted small">עוד אין לוקים שמורים. אחרי מדידה לוחצים "שמירה לאלבום".</p>');
  hydrate($('#tryRes'));
}
function chipsCat(r){return allCats().map(c=>`<button class="chip" data-lcat="${esc(c)}" aria-pressed="${r.cat===c}">${esc(c)}</button>`).join('')+`<button class="chip" data-lcatnew>+ קטגוריה חדשה</button>`}
function chipsSeason(r){return LSEASONS.map(([n,i])=>`<button class="chip" data-lseason="${esc(n)}" aria-pressed="${arr(r.seasons).includes(n)}">${i} ${esc(n)}</button>`).join('')}
let openRid='';
const allTags=()=>[...new Set(T.list.flatMap(r=>arr(r.tags)))];
function tagsHTML(r){const mine=arr(r.tags),others=allTags().filter(t=>!mine.includes(t)).slice(0,12);
  return mine.map(t=>`<button class="chip" data-ltag="${esc(t)}" aria-pressed="true">#${esc(t)} ✕</button>`).join('')+others.map(t=>`<button class="chip sug" data-ltag="${esc(t)}" aria-pressed="false">+ #${esc(t)}</button>`).join('')||'<span class="muted small">עוד אין תגיות.</span>'}
function lookItemsHTML(r){const it=lookItems(r);
  return it.length?`<div class="wishlist">${it.map(w=>`<div class="witem"><a class="wimg" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">${w.image?`<img src="${esc(w.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</a><div class="wtxt"><b>${esc(w.title)}</b><span>${esc([w.store,w.price].filter(Boolean).join(' · '))}</span><div class="row">${w.url?`<a class="btn primary" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer">לקנייה</a>`:''}${canSite(w.url)?`<a class="btn" href="${esc(siteSearch(w.url,w.title,w.store))}" target="_blank" rel="noopener noreferrer" title="אם הקישור מוביל לדף שלא נמצא">חיפוש באתר ${esc(hostOf(w.url))}</a>`:''}${MOBILE&&amzAppUrl(w.url,/amazon|אמזון/i.test(w.store||'')?w.title:'')?`<a class="btn" href="${esc(amzAppUrl(w.url,/amazon|אמזון/i.test(w.store||'')?w.title:''))}">באפליקציית אמזון</a>`:''}<button class="danger" data-wdel="${esc(w.id)}">הסרה</button></div></div></div>`).join('')}</div>${sumText(it)?`<p><b>סה״כ ללוק: ${esc(sumText(it))}</b></p>`:''}`
    :`<p class="muted small">${r.look?'עוד לא שמרת פריטים ללוק הזה. בחיפוש למטה לוחצים "♡ לרשימת הקניות" ליד פריט, והוא יופיע כאן.':'עוד לא שמרת פריטים ללוק הזה.'}</p>`}
async function openLook(rid,fresh){
  const r=T.list.find(x=>x.id===rid);if(!r)return;openRid=rid;
  const ref=r.look?`<figure><img data-blob="${esc(r.look)}" alt=""><figcaption>הרפרנס</figcaption></figure>`:(arr(r.itemIds).length?`<figure class="lpitems">${arr(r.itemIds).map(id=>S.items.find(i=>i.id===id)).filter(Boolean).map(it=>tile(it)).join('')}<figcaption>מהארון</figcaption></figure>`:'');
  openSheet(`<div class="sheethead"><h2>${fresh?'המדידה מוכנה ✨':esc(r.cat||'לוק')}</h2><button data-close>סגירה</button></div>
  <div class="lookpage" data-rid="${esc(r.id)}">
   <div class="lpimgs"><figure class="main"><img data-blob="${esc(r.img)}" alt=""><figcaption>${esc(lookLabel(r))}</figcaption></figure>${ref}</div>
   <h3 class="small">קטגוריה</h3><div class="chips wrapchips" data-lc>${chipsCat(r)}</div>
   <h3 class="small">עונות</h3><div class="chips wrapchips">${chipsSeason(r)}</div>
   <h3 class="small">תגיות</h3><div class="chips wrapchips" data-ltags>${tagsHTML(r)}</div>
   <div class="row tagadd"><input data-ltaginput placeholder="תגית חדשה, למשל: שמלה שחורה" enterkeyhint="done" maxlength="30"><button data-ltagadd>הוספה</button></div>
   <h3 class="small">מידע</h3><textarea data-linfo rows="3" maxlength="600" placeholder="למשל: לחתונה של נועה, עם העקבים השחורים והתיק הקטן">${esc(r.info||'')}</textarea>
   <div class="savebar"><button class="primary wide" data-tsaveconfirm="${esc(r.id)}">${isSaved(r)?'שמירה':'שמירה לאלבום'}</button></div>
   <h3>הפריטים שלי ללוק הזה</h3><div data-litems>${lookItemsHTML(r)}</div>
   <h3>חיפוש הפריטים באינטרנט</h3><p class="small muted">מזהה את הבגדים ${r.look?'בתמונת הרפרנס':'בלוק'}, ואת בוחרת אילו לחפש.</p><div class="row"><button class="primary" data-tfind="${esc(r.id)}">${T.finds[r.id]?'בחירת פריטים מחדש':'בחירת פריטים לחיפוש'}</button><button data-tlens="${esc(r.id)}">חיפוש לפי תמונה</button></div><div class="tfound" data-rid="${esc(r.id)}">${T.finds[r.id]?.html||''}</div>
   <div class="row lpactions"><button data-tshare="${esc(r.id)}">שיתוף</button><button data-tagain="${esc(r.id)}">מדידה שוב</button><button class="danger" data-tdel="${esc(r.id)}">מחיקה</button></div>
  </div>`);
}
const refreshLookItems=()=>{const b=document.querySelector('#panel [data-litems]');const r=T.list.find(x=>x.id===openRid);if(b&&r)b.innerHTML=lookItemsHTML(r)};
const saveTry=()=>dput('kv','tryons',T.list);
function addTag(lp,r){const inp=lp.querySelector('[data-ltaginput]');const parts=inp.value.split(/[,،#\n]/).map(x=>str(x.trim(),30)).filter(Boolean);if(!parts.length)return;
  r.tags=[...new Set([...arr(r.tags),...parts])];inp.value='';lp.querySelector('[data-ltags]').innerHTML=tagsHTML(r);saveTry();renderAlbum()}
document.addEventListener('keydown',e=>{const i=e.target.closest?.('[data-ltaginput]');if(!i||e.key!=='Enter')return;e.preventDefault();const lp=i.closest('.lookpage');const r=lp&&T.list.find(x=>x.id===lp.dataset.rid);if(r)addTag(lp,r)});
// info is kept even if the sheet is closed without pressing Save
document.addEventListener('change',e=>{const ta=e.target.closest?.('[data-linfo]');if(!ta)return;const lp=ta.closest('.lookpage');const r=lp&&T.list.find(x=>x.id===lp.dataset.rid);if(r){r.info=str(ta.value.trim(),600);saveTry()}});
document.addEventListener('click',async e=>{
  const t=e.target;
  const ac=t.closest('[data-acat]');if(ac){AF.cat=ac.dataset.acat;renderAlbum();return}
  const as=t.closest('[data-aseason]');if(as){AF.season=as.dataset.aseason;renderAlbum();return}
  const at=t.closest('[data-atag]');if(at){AF.q=AF.q.replace(/^#/,'').toLowerCase()===at.dataset.atag.toLowerCase()?'':at.dataset.atag;renderAlbum();return}
  const op=t.closest('[data-topen]');if(op){openLook(op.dataset.topen);return}
  const sv=t.closest('[data-tsave]');if(sv){openLook(sv.dataset.tsave);return}
  const lp=t.closest('.lookpage');const r=lp&&T.list.find(x=>x.id===lp.dataset.rid);if(!r)return;
  const lc=t.closest('[data-lcat]');if(lc){r.cat=r.cat===lc.dataset.lcat?'':lc.dataset.lcat;lp.querySelectorAll('[data-lcat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lcat===r.cat));await saveTry();renderAlbum();renderWish();return}
  if(t.closest('[data-lcatnew]')){const n=str((prompt('שם הקטגוריה החדשה:')||'').trim(),30);if(!n)return;if(!allCats().includes(n)){LCATS.push(n);dput('kv','lookcats',LCATS)}r.cat=n;await saveTry();lp.querySelector('[data-lc]').innerHTML=chipsCat(r);renderAlbum();renderWish();return}
  const ls=t.closest('[data-lseason]');if(ls){const n=ls.dataset.lseason;r.seasons=arr(r.seasons).includes(n)?arr(r.seasons).filter(x=>x!==n):[...arr(r.seasons),n];ls.setAttribute('aria-pressed',r.seasons.includes(n));await saveTry();renderAlbum();renderWish();return}
  const ta=t.closest('[data-ltag]');if(ta){const n=ta.dataset.ltag;r.tags=arr(r.tags).includes(n)?arr(r.tags).filter(x=>x!==n):[...arr(r.tags),n];lp.querySelector('[data-ltags]').innerHTML=tagsHTML(r);await saveTry();renderAlbum();return}
  if(t.closest('[data-ltagadd]')){addTag(lp,r);return}
  const sc=t.closest('[data-tsaveconfirm]');if(sc){const pend=lp.querySelector('[data-ltaginput]').value.trim();if(pend)addTag(lp,r);
    r.info=str(lp.querySelector('[data-linfo]').value.trim(),600);const was=isSaved(r);r.saved=true;await saveTry();renderAlbum();renderWish();closeSheet();
    toast(was?'נשמר':r.cat?`נשמר באלבום: ${r.cat}`:'נשמר באלבום');return}
});
document.addEventListener('input',e=>{const i=e.target.closest?.('[data-asearch]');if(!i)return;AF.q=i.value;clearTimeout(i._t);i._t=setTimeout(()=>{const pos=i.selectionStart;renderAlbum();const n=document.querySelector('[data-asearch]');n.focus();n.setSelectionRange(pos,pos)},350)});
/* ======================= settings ======================= */
$('#keyPaste').onclick=async()=>{try{const t=(await navigator.clipboard.readText()).trim();if(!t){toast('הלוח ריק. קודם מעתיקים את המפתח.');return}$('#key').value=t;if(!/^AIza/.test(t))toast('זה לא נראה כמו מפתח (מפתח מתחיל ב-AIza). בדקי שהעתקת את הנכון.');else $('#keySave').click()}catch{$('#key').focus();toast('לחיצה ארוכה בשדה ואז "הדבק"')}};
$('#key').addEventListener('input',e=>{e.target.value=e.target.value.trim()});
$('#keyShow').onclick=()=>{const k=$('#key');k.type=k.type==='password'?'text':'password'};
async function loadModels(){
  const list=await listModels();modelList=list;
  const img=list.filter(m=>/image/i.test(m.id)&&!/imagen|veo/i.test(m.id)),txt=list.filter(m=>/^gemini/.test(m.id)&&!/image|tts|audio|live|embedding|veo|imagen/i.test(m.id));
  if(S.settings.modelsV!==2){S.settings.mImage='';S.settings.mText='';S.settings.modelsV=2}
  if(!S.settings.mImage||!img.some(m=>m.id===S.settings.mImage))S.settings.mImage=pickModel(img,IMG_PREF)||'gemini-2.5-flash-image';
  if(!S.settings.mText||!txt.some(m=>m.id===S.settings.mText))S.settings.mText=pickModel(txt,TXT_PREF)||'gemini-flash-latest';
  refreshModelSelects(img,txt);
  await saveSettings();
}
function refreshModelSelects(img=modelList.filter(m=>/image/i.test(m.id)&&!/imagen|veo/i.test(m.id)),txt=modelList.filter(m=>/^gemini/.test(m.id)&&!/image|tts|audio|live|embedding|veo|imagen/i.test(m.id))){
  $('#mImage').innerHTML=img.map(m=>`<option value="${esc(m.id)}"${m.id===S.settings.mImage?' selected':''}>${esc(m.label)} (${esc(m.id)})</option>`).join('')||`<option>${esc(S.settings.mImage)}</option>`;
  $('#mText').innerHTML=txt.map(m=>`<option value="${esc(m.id)}"${m.id===S.settings.mText?' selected':''}>${esc(m.label)} (${esc(m.id)})</option>`).join('')||`<option>${esc(S.settings.mText)}</option>`;
}
$('#keySave').onclick=async e=>{
  const k=$('#key').value.trim(),b=e.currentTarget;
  if(!k){$('#keyMsg').textContent='הדביקי את המפתח.';return}
  b.disabled=true;$('#keyMsg').textContent='בודקת את המפתח…';
  S.settings.key=k;
  try{await loadModels();$('#keyMsg').textContent='המפתח עובד. אפשר להתחיל!';$('#keyMsg').className='small st ok';banner('')}
  catch(err){$('#keyMsg').textContent=friendly(err);$('#keyMsg').className='small st err'}
  await saveSettings();b.disabled=false;
};
$('#mImage').addEventListener('change',e=>{S.settings.mImage=e.target.value;saveSettings()});
$('#mText').addEventListener('change',e=>{S.settings.mText=e.target.value;saveSettings()});
function renderUsage(){const n=S.settings.images|0;$('#usage').innerHTML=`<div><b>${n}</b><span>תמונות שנוצרו</span></div><div><b>$${(n*.04).toFixed(2)}</b><span>עלות משוערת</span></div><div><b>${S.settings.textCalls|0}</b><span>בקשות טקסט</span></div>`}
// backup
$('#backup').onclick=async()=>{
  $('#bkMsg').textContent='מכינה גיבוי…';
  const blobs={};for(const k of await dkeys('blobs')){const b=await dget('blobs',k);blobs[k]={type:b.type,data:await b64Of(b)}}
  const data={app:'my-closet',v:1,at:new Date().toISOString(),items:S.items,boards:S.boards,wear:S.wear,profile:S.profile,me:T.me,people:T.people,tryons:T.list,wishlist:WL,lookcats:LCATS,blobs};
  const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
  const name=`closet-backup-${today()}.json`,file=new File([blob],name,{type:'application/json'});
  if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file]}).catch(()=>{});
  else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove()}
  $('#bkMsg').textContent=`הגיבוי מוכן (${(blob.size/1e6).toFixed(1)}MB).`;
};
$('#restore').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const d=JSON.parse(await f.text());if(d.app!=='my-closet')throw 0;
    for(const[k,v]of Object.entries(d.blobs||{}))await dput('blobs',k,b64Blob(v.data,v.type));
    for(const i of arr(d.items))await dput('items',i.id,i);
    for(const b of arr(d.boards))await dput('boards',b.id,b);
    for(const w of arr(d.wear))await dput('wear',w.id,w);
    if(d.profile)await dput('kv','profile',d.profile);
    if(d.me)await dput('kv','me',d.me);
    if(Array.isArray(d.people))await dput('kv','people',d.people);
    if(Array.isArray(d.tryons))await dput('kv','tryons',d.tryons);
    if(Array.isArray(d.wishlist))await dput('kv','wishlist',d.wishlist);
    if(Array.isArray(d.lookcats))await dput('kv','lookcats',d.lookcats);
    await load();$('#bkMsg').textContent='השחזור הושלם.';}
  catch{$('#bkMsg').textContent='הקובץ הזה לא גיבוי של הארון.'}
});

/* ======================= account ======================= */
function renderAccount(){
  const u=CLOUD.user(),box=$('#acct');
  // open Google AI Studio with the same Google account that is signed in here
  $$('a[href^="https://aistudio.google.com/"]').forEach(l=>{const url=new URL(l.href);if(u?.email)url.searchParams.set('authuser',u.email);else url.searchParams.delete('authuser');l.href=url.toString()});if(!box)return;
  if(!CLOUD.enabled){box.hidden=true;return}
  box.hidden=false;
  $('#acctBody').innerHTML=u&&CLOUD.uid?`<div class="who">${u.photoURL?`<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">`:''}<div><b>${esc(u.displayName||'')}</b><span class="small muted">${esc(u.email||'')}</span></div></div>
    <p class="small">הארון שלך נשמר בחשבון ומסתנכרן בין המכשירים שלך.${CLOUD.pending()?` ${CLOUD.pending()} שינויים מחכים לחיבור לאינטרנט.`:''}</p>
    <p class="small">מפתח ה-Gemini לא נשמר בחשבון, רק במכשיר. בכל מכשיר חדש מדביקים אותו שוב.</p>
    <div class="row"><button id="syncNow">סנכרון עכשיו</button><button class="danger" id="logout">התנתקות</button></div>`
  :`<p class="small">כרגע הארון נשמר רק במכשיר הזה. כשמתחברים עם Google, הארון נשמר בחשבון שלך ואפשר לפתוח אותו מכל מכשיר.</p>
    <div class="row"><button class="primary gbtn" data-login>התחברות עם Google</button></div>`;
}
async function doLogin(b){
  if(b)b.disabled=true;
  try{const u=await CLOUD.signIn();if(u){localStorage.removeItem('closet-guest');location.reload()}}
  catch(e){const c=e?.code||'';toast(/popup-closed|cancelled/.test(c)?'ההתחברות בוטלה':/unauthorized-domain/.test(c)?'הדומיין לא מאושר ב-Firebase (Authorized domains).':'ההתחברות נכשלה: '+(c||e?.message||e));if(b)b.disabled=false}
}
document.addEventListener('click',async e=>{
  const l=e.target.closest('[data-login]');if(l){doLogin(l);return}
  if(e.target.closest('[data-guest]')){localStorage.setItem('closet-guest','1');closeSheet();return}
  if(e.target.closest('#logout')){if(!confirm('להתנתק? הארון נשאר שמור בחשבון.'))return;const uid=await CLOUD.signOut();
    if(!CLOUD.pending())await new Promise(r=>{const q=indexedDB.deleteDatabase('my-closet-'+uid);q.onsuccess=q.onerror=q.onblocked=()=>r()});
    localStorage.setItem('closet-guest','1');location.hash='';location.reload()}
  if(e.target.closest('#syncNow')){const b=e.target.closest('#syncNow');b.disabled=true;try{await syncDown(true);toast('מסונכרן')}catch(err){toast('אין חיבור. ננסה שוב אחר כך.')}b.disabled=false}
});
function welcome(){
  openSheet(`<div class="sheethead"><h2>ברוכה הבאה לארון שלי</h2><button data-close data-guest>סגירה</button></div>
  <p>מתחברים עם חשבון Google, והארון שלך נשמר בחשבון: הבגדים, הלוקים והיומן, מכל מכשיר.</p>
  <div class="row"><button class="primary gbtn" data-login>התחברות עם Google</button></div>
  <p class="small muted">מהחשבון נשמרים רק השם, האימייל ותמונת הפרופיל.</p>
  <div class="row"><button data-guest>המשך בלי חשבון (נשמר רק במכשיר)</button></div>`);
}
async function copyGuest(){
  const g=await idbNamed('my-closet');
  const all=st=>new Promise((res,rej)=>{const t=g.transaction(st,'readonly'),o=t.objectStore(st),ks=o.getAllKeys(),vs=o.getAll();t.oncomplete=()=>res(ks.result.map((k,i)=>[k,vs.result[i]]));t.onerror=()=>rej(t.error)});
  for(const st of STORES_DB)for(const[k,v]of await all(st))await rput(st,k,v);
  g.close();
}
async function guestHasItems(){try{const g=await idbNamed('my-closet');const n=await new Promise(r=>{const q=g.transaction('items','readonly').objectStore('items').count();q.onsuccess=()=>r(q.result);q.onerror=()=>r(0)});g.close();return n}catch{return 0}}
let lastSync=0;
async function syncDown(force){
  if(!CLOUD.uid)return;
  if(!force&&Date.now()-lastSync<60000)return;lastSync=Date.now();
  await CLOUD.flush().catch(()=>{});
  const ok=await CLOUD.pull(RAW,(n,t)=>{if(t>3)banner(`מורידה תמונות מהחשבון… ${n}/${t}`)});
  if(ok){await readAll();bannerOff();CLOUD.flush().catch(()=>{})}
}
async function startCloud(){
  if(!CLOUD.enabled)return;
  CLOUD.init().then(renderAccount).catch(()=>{});
  if(!CLOUD.uid){if(!localStorage.getItem('closet-guest'))welcome();return}
  try{
    await CLOUD.init();
    const u=CLOUD.user();
    if(!u||u.uid!==CLOUD.uid){localStorage.removeItem('closet-uid');location.reload();return}
    if(CLOUD.isNew()){
      CLOUD.clearNew();
      const n=await guestHasItems();
      if(n&&confirm(`יש במכשיר הזה ארון עם ${n} פריטים. להעביר אותו לחשבון שלך?`)){banner('מעבירה את הארון לחשבון…');await copyGuest();await readAll();await CLOUD.uploadAll(RAW);bannerOff();toast('הארון הועבר לחשבון');return}
    }
    banner('מסנכרנת עם החשבון…');await syncDown(true);bannerOff();
  }catch(err){bannerOff();toast('אין חיבור לחשבון כרגע. עובדים מהמכשיר, והשינויים יישלחו אחר כך.')}
  renderAccount();
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncDown().catch(()=>{});else CLOUD.flush().catch(()=>{})});
addEventListener('online',()=>CLOUD.flush().catch(()=>{}));

/* ======================= recover lost photos ======================= */
async function orphanIds(){
  const used=JSON.stringify([await dall('items'),await dall('boards'),await dall('wear'),await dall('kv')]);
  const ids=(await dkeys('blobs')).map(String).filter(id=>!used.includes(id));
  return ids.sort().reverse();
}
const idTime=id=>{const t=parseInt(String(id).slice(0,8),36);return t>1.5e12&&t<4e12?t:0};
async function openRecover(){
  openSheet(`<div class="sheethead"><h2>שחזור תמונות</h2><button data-close aria-label="סגירה">✕</button></div><p class="small" id="recMsg">מחפשת…</p><div id="recBody"></div>`);
  let ids=await orphanIds();
  if(CLOUD.uid){$('#recMsg').textContent='מחפשת גם בחשבון…';try{await CLOUD.pullAllBlobs(RAW);ids=await orphanIds()}catch{}}
  drawRecover(ids);
}
function drawRecover(ids){
  if(!$('#recMsg'))return;
  if(!ids.length){$('#recMsg').textContent='לא נמצאו תמונות שאינן מחוברות. כל התמונות שבמכשיר ובחשבון כבר מופיעות בארון או באלבום.';$('#recBody').innerHTML='';return}
  $('#recMsg').innerHTML=`נמצאו <b>${ids.length}</b> תמונות. סמני את מה שרוצים להחזיר ובחרי לאן: מדידות לאלבום, בגדים לארון. פריט יכול להופיע פעמיים (עם רקע ובלי).`;
  $('#recBody').innerHTML=`<div class="row"><button class="small" data-recall>סימון הכול</button><button class="small" data-recnone>ניקוי סימון</button></div>
   <div class="recgrid">${ids.map(id=>`<label class="reccard"><input type="checkbox" value="${esc(id)}"><img data-blob="${esc(id)}" alt=""><small>${idTime(id)?esc(new Date(idTime(id)).toLocaleDateString('he-IL')):''}</small></label>`).join('')}</div>
   <div class="savebar row"><button class="primary" data-recto="album">לאלבום הלוקים</button><button class="primary" data-recto="closet">לארון</button></div>`;
  hydrate($('#recBody'));
}
$('#recover').onclick=openRecover;
document.addEventListener('click',async e=>{
  if(e.target.closest('[data-recall]'))return $$('.reccard input').forEach(x=>x.checked=true);
  if(e.target.closest('[data-recnone]'))return $$('.reccard input').forEach(x=>x.checked=false);
  const b=e.target.closest('[data-recto]');if(!b)return;
  const ids=$$('.reccard input:checked').map(x=>x.value);if(!ids.length){toast('לא סומנו תמונות');return}
  b.disabled=true;
  if(b.dataset.recto==='album'){
    for(const id of ids)T.list.push({id:newId(),img:id,me:'',itemIds:[],note:'',at:idTime(id)||Date.now(),saved:true,cat:'',seasons:[],tags:[],info:''});
    T.list.sort((a,c)=>num(c.at)-num(a.at));await dput('kv','tryons',T.list);renderTry();toast(`${ids.length} לוקים הוחזרו לאלבום`);
  }else{
    const made=[];
    for(const id of ids){const it={...normalize({name:'פריט משוחזר'}),id:newId(),created:idTime(id)||Date.now(),asIs:true,untagged:true,img:id,cut:id};await saveItem(it);made.push(it)}
    toast(`${ids.length} פריטים הוחזרו לארון`);
    if(S.settings.key)(async()=>{for(const it of made){try{await autoTag(it,null,'')}catch{}}})();
  }
  drawRecover(await orphanIds());
});

/* ======================= start ======================= */
async function readAll(){
  [S.items,S.boards,S.wear]=await Promise.all([dall('items'),dall('boards'),dall('wear')]);
  S.items.sort((a,b)=>num(b.created)-num(a.created));
  S.profile={...PROFILE0,...(await dget('kv','profile')||{})};
  S.settings={...S.settings,...(await dget('kv','settings')||{})};
  await loadPeople();T.list=arr(await dget('kv','tryons'));T.finds=await dget('kv','tryfinds')||{};
  WL=arr(await dget('kv','wishlist'));LCATS=arr(await dget('kv','lookcats'));
  fillProfile();renderCloset();renderToday();renderBoards();renderUsage();renderTry();renderWish();markWish();
}
async function load(){
  [S.items,S.boards,S.wear]=await Promise.all([dall('items'),dall('boards'),dall('wear')]);
  S.items.sort((a,b)=>num(b.created)-num(a.created));
  S.profile={...PROFILE0,...(await dget('kv','profile')||{})};
  S.settings={...S.settings,...(await dget('kv','settings')||{})};
  $('#key').value=S.settings.key||'';
  $('#keyGuide').open=!S.settings.key;
  if(S.settings.mImage)$('#mImage').innerHTML=`<option>${esc(S.settings.mImage)}</option>`;
  if(S.settings.mText)$('#mText').innerHTML=`<option>${esc(S.settings.mText)}</option>`;
  await loadPeople();T.list=arr(await dget('kv','tryons'));T.finds=await dget('kv','tryfinds')||{};
  WL=arr(await dget('kv','wishlist'));LCATS=arr(await dget('kv','lookcats'));
  fillProfile();renderCloset();renderToday();renderBoards();renderUsage();renderTry();renderWish();markWish();
  if(!S.settings.key){banner(KEYMSG);if(!location.hash)location.hash='settings'}
  else loadModels().catch(()=>{});
}
route();
load().then(startCloud).catch(err=>banner('לא הצלחתי לפתוח את האחסון בדפדפן: '+esc(err?.message||err)));
navigator.storage?.persist?.().catch(()=>{});
}
