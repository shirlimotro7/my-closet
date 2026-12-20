'use strict';
/* Stylist tab, find-from-screenshot and today's look. */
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
  if(pick)return`<p class="small muted">${list.length>1?`מצאתי ${list.length} פריטים. סמני מה לחפש ולחצי על חיפוש.`:'מצאתי פריט אחד. לחצי על חיפוש כדי למצוא אותו בחנויות.'}</p>`
    +list.map((g,k)=>`<div class="missing"><label class="fpick"><input type="checkbox" data-fpick="${key}:${k}"${list.length===1?' checked':''}><b>${esc(g.name)}</b></label><p class="small">${esc(g.description)}</p>${g.brand?`<p class="small muted">מותג: ${esc(g.brand)}</p>`:''}<div class="row"><button class="small" data-fs="${key}:${k}">חיפוש רק את זה</button></div><div class="prods"></div></div>`).join('')
    +`<div class="row fselbar"><button class="primary" data-fsel="${key}">חיפוש הפריטים שסימנתי באינטרנט</button></div>`;
  return`<p class="small muted">${list.length>1?'מחפשת את הפריט הראשון. לחצי "חיפוש" ליד כל פריט אחר.':'מחפשת אותו עכשיו בחנויות.'}</p>`
    +list.map((g,k)=>`<div class="missing"><b>${esc(g.name)}</b><p class="small">${esc(g.description)}</p>${g.brand?`<p class="small muted">מותג: ${esc(g.brand)}</p>`:''}<div class="row"><button data-fs="${key}:${k}">חיפוש</button></div><div class="prods"></div></div>`).join('');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fsel]');if(!b)return;const key=b.dataset.fsel,root=b.closest('.tfound,.box')||document;
  const ks=[...root.querySelectorAll(`[data-fpick^="${key}:"]:checked`)].map(x=>x.dataset.fpick)
    .filter(k=>!root.querySelector(`[data-fs="${k}"]`)?.closest('.missing')?.querySelector('.prods .prod'));
  if(!ks.length){toast('סמני פריט שעוד לא חיפשת');return}
  // the bar stays, so more items can be picked and searched later
  ks.forEach((k,i)=>setTimeout(()=>root.querySelector(`[data-fs="${k}"]`)?.click(),i*150))});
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
  try{const key='f'+newId();const list=await detectItems(blob,note,cx.signal);target.innerHTML=`<h3 class="small">איפה קונים את זה</h3>`+foundHTML(key,list,true);keepFind(target)}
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
  return`<div class="box"><div class="row"><div class="findprev small"><img src="${esc(findUrl)}" alt=""></div><div style="flex:1"><h2>מה מצאתי בתמונה</h2></div></div>${foundHTML(key,list,true)}</div>`},true)};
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
