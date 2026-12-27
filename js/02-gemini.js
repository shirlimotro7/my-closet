'use strict';
/* Gemini API calls, image helpers and prompts. */
/* ======================= Gemini ======================= */
class ApiErr extends Error{}
const isAbort=e=>e?.name==='AbortError'||/CANCELLED|aborted/i.test(e?.message||'');
function friendlyCode(e){const m=String(e?.message||e||'');return(m.match(/NO_CREDITS|NO_KEY|BUSY|AI_FAILED|SERVER_KEY|SERVER_BILLING|TOO_FAST|TEXT_LIMIT|SIGN_IN|CANCELLED|SAFETY|blocked|quota|billing/i)||['other'])[0]}
function friendly(e){if(!/CANCELLED/.test(String(arguments[0]?.message||'')))track('problem',{kind:friendlyCode(arguments[0])});const m=String(e?.message||e);
  if(isAbort(e))return'החיפוש בוטל.';
  if(/API key not valid|API_KEY_INVALID/i.test(m))return'המפתח לא תקין. בדקי אותו בהגדרות.';
  if(/limit: ?0\b/i.test(m))return'המודל הזה לא כלול במסלול החינמי של החשבון שלך. צריך להפעיל חיוב (Set up billing) ב-Google AI Studio. ('+m.slice(0,90)+')';
  if(/quota|RESOURCE_EXHAUSTED|429/i.test(m))return'Google חסמה זמנית: הגעת למגבלת הבקשות של המסלול החינמי, או שצריך להפעיל חיוב ב-Google AI Studio. נסי שוב בעוד דקה. ('+m.slice(0,90)+')';
  if(/billing/i.test(m))return'Google מבקשת חיוב פעיל (Billing) בפרויקט של המפתח כדי ליצור תמונות. בודקים ב-aistudio.google.com ← API keys שליד הפרויקט כתוב Paid ולא Free. (הודעת Google: '+m.slice(0,160)+')';
  if(/SAFETY|blocked/i.test(m))return'הבקשה הזו נחסמה. נסי תמונה אחרת.';
  if(/Load failed|Failed to fetch|NetworkError|network connection/i.test(m))return'החיבור ל-Google נקטע באמצע (Load failed). זה קורה כשהאינטרנט חלש, או כשיוצאים מהאתר או נועלים את המסך בזמן שהוא עובד. נסי שוב ותישארי במסך עד שזה מסתיים.';
  if(/NO_KEY/.test(m))return CLOUD.uid?'כדי להמשיך ליצור עם AI, אפשר לחבר מפתח Gemini אישי בהגדרות (יש שם מדריך קצר).':'🎁 מתחברים עם Google ומקבלים 20 תמונות AI בחינם. ההתחברות נמצאת בהגדרות.';
  if(/NO_CREDITS/.test(m))return'נגמרו התמונות החינמיות שלך 💜 אפשר להמשיך עם מפתח Gemini אישי: הגדרות ← מפתח API.';
  if(/\bBUSY\b/.test(m))return'יש עומס כרגע. נסי שוב בעוד דקה.';
  if(/SERVER_KEY/.test(m))return'יש תקלה זמנית בשירות התמונות החינמיות (מפתח השרת). אנחנו כבר מטפלות בזה 💜';
  if(/SERVER_BILLING/.test(m))return'יש תקלה זמנית בשירות התמונות החינמיות (חיוב בשרת). אנחנו כבר מטפלות בזה 💜';
  if(/AI_FAILED/.test(m))return'לא הצלחנו להכין את זה הפעם. נסי שוב.';
  if(/TOO_FAST/.test(m))return'רגע, עוד מעבדת את התמונה הקודמת. נסי שוב בעוד כמה שניות.';
  if(/TEXT_LIMIT/.test(m))return'הגעת למגבלה היומית של בקשות AI חינמיות. אפשר לנסות שוב מחר, או להכניס מפתח Gemini אישי בהגדרות.';
  if(/SIGN_IN|unauthenticated/i.test(m))return'צריך להתחבר עם Google כדי להשתמש בתמונות החינמיות.';
  return'משהו השתבש: '+m.slice(0,140)}
// free mode: the request goes to the app's server, which uses the owner's key and counts credits
async function gemFree(model,body,kind){
  const{__retried,__signal,__en,...send}=body;
  if(__signal?.aborted)throw new ApiErr('CANCELLED');
  let r;
  try{r=await CLOUD.ai({kind,model,body:send})}
  catch(e){const d=e?.details;if(d&&typeof d.left==='number')setFree(d);
    if(__signal?.aborted)throw new ApiErr('CANCELLED');
    throw new ApiErr(String(e?.message||e).replace(/^FirebaseError:\s*/,''))}
  if(__signal?.aborted)throw new ApiErr('CANCELLED');
  if(r?.credits)setFree(r.credits);
  const j=r?.res||{},c=j.candidates?.[0];
  if(!c)throw new ApiErr(j.promptFeedback?.blockReason?'blocked '+j.promptFeedback.blockReason:'empty');
  return c;
}
function setFree(c){
  Object.assign(FREE,{granted:c.granted|0,used:c.used|0,left:c.left|0});
  try{localStorage.setItem(FREEK(),JSON.stringify(FREE))}catch{}
  if(typeof renderFree==='function')renderFree();
  bannerOff();
}
// in English the prompts ask for English, while list values (categories etc.) stay as the app stores them
function inLang(body){
  if(LANG==='he'||body.__en)return body;const LN=LANG==='hi'?'Hindi (Devanagari script)':'English';
  const c=arr(body.contents).map(m=>({...m,parts:arr(m.parts).map(p=>p.text?{...p,text:p.text.replace(/\bHebrew\b/g,LN).replace(/ that ship to Israel/g,' that ship internationally').replace(/"ships to Israel"/g,'"ships internationally"')+'\nLANGUAGE: write every free-text field (names, titles, descriptions, reasons, tips, summaries) in '+LN+'. Any value that must come from a list given above (category, styles, seasons, occasions) is copied exactly as written in that list, even when it is in Hebrew.'}:p)}));
  return{...body,contents:c,__en:1};
}
async function gem(model,body,kind='text',tries=0){
  if(kind==='text')body=inLang(body);
  if(!S.settings.key){if(useFree())return gemFree(model,body,kind);throw new ApiErr('NO_KEY')}
  try{return await gemOnce(model,body)}catch(e){
    if(isAbort(e)||body.__signal?.aborted)throw new ApiErr('CANCELLED');
    if(/Load failed|Failed to fetch|NetworkError|network connection was lost/i.test(e.message)&&!body.__retried){body.__retried=1;await new Promise(r=>setTimeout(r,1500));try{return await gemOnce(model,body)}finally{delete body.__retried}}
    if(tries>3||!(/no longer available|not found|not supported|deprecated|retired/i.test(e.message)||(kind==='text'&&/limit: ?0\b/i.test(e.message))))throw e;
    retired.add(model);
    const sug=e.message.match(/models\/([\w.-]+)/g)?.map(x=>x.slice(7)).find(x=>x!==model&&!retired.has(x));
    if(!modelList.length)modelList=await listModels().catch(()=>[]);
    const next=sug||(kind==='image'?imgPick(modelList,retired):pickModel(modelList,TXT_PREF,m=>/^gemini/.test(m.id)&&!/image|tts|audio|live|embedding|veo|imagen/i.test(m.id),retired));
    if(!next)throw e;
    if(kind==='image')S.settings.mImage=next;else S.settings.mText=next;
    saveSettings();refreshModelSelects();
    return gem(next,body,kind,tries+1);
  }
}
async function gemOnce(model,body){
  const{__retried,__signal,__en,...send}=body;const r=await fetch(`${API}/models/${model}:generateContent`,{method:'POST',signal:__signal,headers:{'Content-Type':'application/json','x-goog-api-key':S.settings.key},body:JSON.stringify(send)});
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
  out.__urls=arr(c.urlContextMetadata?.urlMetadata||c.url_context_metadata?.url_metadata).map(m=>({url:m.retrievedUrl||m.retrieved_url||'',ok:/SUCCESS/.test(m.urlRetrievalStatus||m.url_retrieval_status||'')}));
  if(opt.search)out.__sources=arr(c.groundingMetadata?.groundingChunks).map(g=>g.web).filter(w=>w?.uri).map(w=>({url:w.uri,title:w.title||w.uri}));
  return out;
}
async function genImage(prompt,images,aspect='3:4'){
  const body={contents:[{role:'user',parts:[...images.map(i=>imgPart(i.b64,i.mime)),{text:prompt}]}],generationConfig:{responseModalities:['IMAGE','TEXT'],imageConfig:{aspectRatio:aspect}}};
  let c;try{c=await gem(S.settings.mImage||'gemini-2.5-flash-image',body,'image')}
  catch(e){if(/imageConfig|aspect/i.test(e.message)){delete body.generationConfig.imageConfig;c=await gem(S.settings.mImage||'gemini-2.5-flash-image',body,'image')}else throw e}
  const p=arr(c.content?.parts).find(x=>x.inlineData||x.inline_data);
  if(!p)throw new ApiErr(textOf(c)?('לא הצלחנו להכין תמונה: '+textOf(c).slice(0,120)):'לא הצלחנו להכין תמונה. נסי שוב.');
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
// image model by the chosen tier: "eco" = the cheapest image model (lite, else 2.5), "quality" = the newest flash image model
const IMG_ECO=[/^gemini-([\d.]+)-flash-lite-image$/,/^gemini-([\d.]+)-flash-lite-image/,/^gemini-(2\.5)-flash-image$/,/^gemini-(2\.5)-flash-image/];
const isImgModel=m=>/image/i.test(m.id)&&!/imagen|veo/i.test(m.id);
const imgPick=(list,skip)=>pickModel(list,S.settings.imgTier==='eco'?[...IMG_ECO,...IMG_PREF]:IMG_PREF,isImgModel,skip);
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
const wardrobeText=()=>S.items.slice(0,300).map(i=>[i.id,i.name,i.category,arr(i.colors).map(c=>c.name).join('/'),i.pattern||'',arr(i.style).join('/'),arr(i.seasons).join('/'),arr(i.occasions).join('/')].join(' | ')).join('\n');
const skill=()=>`STYLIST SKILL (follow these rules):\n${P().rules||DEFAULT_RULES}\n\nCLIENT STYLE PROFILE: ${P().style||'(not given)'}${typeof bodyText==='function'?bodyText():''}${typeof tasteText==='function'?tasteText():''}

QUALITY BAR (always, above variety and above any other rule): every outfit must look good, the kind a professional stylist would show in a magazine.
- At most ONE patterned piece per outfit (stripes, checks, florals, dots, animal print, graphics). Everything else in the outfit is solid. Never pair stripes with stripes, or one print with another.
- Colors must be harmonious: neutrals plus at most one accent color, or tones of one color family. Never put two loud colors that clash next to each other (for example red with pink or orange, or a red-and-white piece with a black-and-grey patterned piece).
- If the pattern column is empty, judge the pattern from the item's name.
- If there are not enough good combinations for the request, repeat good pieces instead of inventing an odd outfit.
In any text written for the client, call her items by their names and never write item ids.`;
/* variety: the device remembers the last 30 looks it showed. A look shown in the last 4 requests (12 looks)
   is not shown again; after that a good combination may come back. How often an item appears in those 30
   looks tells the stylist which pieces to rest, and the wardrobe comes in a new order each time. */
const SUGG_KEY='lookli-sugg',SUGG_KEEP=30,SUGG_BLOCK=12;
function suggMem(){let recent=[];try{const m=JSON.parse(localStorage.getItem(SUGG_KEY)||'{}');if(Array.isArray(m.recent))recent=m.recent.filter(Array.isArray)}catch{}
  const n={};recent.forEach(r=>r.forEach(id=>n[id]=(n[id]||0)+1));return{n,recent,block:recent.slice(0,SUGG_BLOCK)}}
function rememberLooks(looks){const m=suggMem();
  for(const L of looks){const ids=arr(L.items).map(i=>i.id);if(ids.length)m.recent.unshift(ids)}
  try{localStorage.setItem(SUGG_KEY,JSON.stringify({recent:m.recent.slice(0,SUGG_KEEP)}))}catch{}}
function looksWardrobe(){const m=suggMem(),list=S.items.slice(0,300).map(i=>[i,Math.random()]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
  return list.map(i=>[i.id,i.name,i.category,arr(i.colors).map(c=>c.name).join('/'),i.pattern||'',arr(i.style).join('/'),arr(i.seasons).join('/'),arr(i.occasions).join('/'),m.n[i.id]||0].join(' | ')).join('\n')}
function varietyText(){const m=suggMem();
  return`VARIETY (important): the "suggested" column says how many of the client's recent looks already used each item. Build at least two of the outfits around items used rarely (0-1 times) when they suit the request, mix categories and colors across the outfits, and do not use the same main piece (top, dress or outer layer) in more than one outfit. A great combination may return later, but not now.${m.block.length?`\nRECENTLY SHOWN OUTFITS (do not repeat these combinations now; change at least two pieces): ${m.block.map(r=>'['+r.join(',')+']').join(' ')}`:''}`}
// out of the options the stylist made, show the ones least like what was already shown (and not alike each other)
function pickFresh(looks,k=3){
  const m=suggMem(),ids=L=>arr(L.items).map(i=>i.id);
  const sim=(a,b)=>{const B=new Set(b);const same=new Set(a.filter(x=>B.has(x))).size;return same/Math.max(1,new Set([...a,...b]).size)};
  const scored=looks.map((L,i)=>({L,i,old:Math.max(0,...m.block.map(r=>sim(ids(L),r))),use:ids(L).reduce((t,id)=>t+(m.n[id]||0),0)/Math.max(1,ids(L).length)}))
    .sort((a,b)=>a.old-b.old||a.use-b.use||a.i-b.i);
  const out=[];
  // first: new combinations, not alike each other; then fill up if the closet is too small for that
  for(const s of scored)if(out.length<k&&s.old<.99&&!out.some(o=>sim(ids(o),ids(s.L))>=.6))out.push(s.L);
  for(const s of scored)if(out.length<k&&!out.includes(s.L))out.push(s.L);
  return out}
function looksPrompt({occ,season,notes,weather,anchor,count=3}){
  const a=S.items.find(x=>x.id===anchor);
  return`You are a personal stylist who works only with the client's own wardrobe.
${skill()}
REQUEST: occasion: ${occ||'any'}; season: ${season||'any'}; ${weather?`today's weather: ${weather}; `:''}notes: ${notes||'none'}
${a?`Every outfit MUST include item ${a.id} (${a.name}).`:''}
WARDROBE (id | name | category | colors | pattern | style | seasons | occasions | suggested):
${looksWardrobe()}
${varietyText()}

Create ${count} distinct outfits using ONLY ids from the wardrobe list. If the wardrobe cannot make a complete outfit, use what exists and describe the most important missing piece in "missing".
"missing" is one purchasable piece that would clearly complete or elevate that outfit, or null.
Write all text in Hebrew, warm and concise. why: 1-2 sentences. tip: one concrete styling tip.
Reply with only JSON: {"looks":[{"title":"","itemIds":[""],"why":"","tip":"","missing":{"name":"","description":"","category":""}}]}`}
const storeList=()=>String(P().stores||'').split(/[,،\n]/).map(s=>s.trim()).filter(Boolean);
