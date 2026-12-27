'use strict';
/* Stylist tab, find-from-screenshot and today's look. */
/* ======================= stylist ======================= */
function renderAnchor(){
  const it=S.items.find(x=>x.id===S.anchor);
  $('#anchorBox').innerHTML=it?`<div class="anchor">${tile(it)}<div style="flex:1"><small class="muted">כל לוק יכלול את:</small><br><b>${esc(it.name)}</b></div><button id="clearAnchor">ביטול</button></div>`:'';
  if(it){$('#clearAnchor').onclick=()=>{S.anchor=null;renderAnchor()};hydrate($('#anchorBox'))}
}
const needItems=()=>{if(!S.items.length){toast('קודם צריך להוסיף בגדים לארון.');return false}if(!hasAI()){toast(friendly(new ApiErr('NO_KEY')));return false}return true};
async function showOut(btn,msg,fn,anyCloset){if(!anyCloset&&!needItems())return;btn.disabled=true;$('#out').innerHTML=busy(msg);$('#out').scrollIntoView({behavior:'smooth',block:'start'});
  try{$('#out').innerHTML=await fn();hydrate($('#out'))}catch(err){$('#out').innerHTML=`<div class="box"><p>${esc(friendly(err))}</p></div>`}btn.disabled=false}
$('#go').onclick=e=>showOut(e.currentTarget,'הסטייליסטית בוחרת בגדים מהארון…',async()=>looksHTML('ev',pickFresh(cleanLooks(await askJSON(looksPrompt({occ:$('#sOcc').value,season:$('#sSeason').value,notes:$('#sNotes').value.trim(),anchor:S.anchor,count:5}),[],{temperature:.8,fast:true})))));
let gaps=[];
$('#gapBtn').onclick=e=>showOut(e.currentTarget,'האתר מנתח את הארון…',async()=>{
  const r=await askJSON(`You are a personal stylist. Analyse this wardrobe and find the 3-5 purchases that would unlock the most new outfits for this client.
${skill()}
WARDROBE (id | name | category | colors | pattern | style | seasons | occasions):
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
  if(!hasAI()){toast(friendly(new ApiErr('NO_KEY')));return}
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
$('#findGo').onclick=e=>{if(!hasAI()){toast(friendly(new ApiErr('NO_KEY')));return}const cx=cancelable();showOut(e.currentTarget,'מזהה את הבגדים בתמונה…',async()=>{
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
WARDROBE (id | name | category | colors | pattern | style | seasons | occasions):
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
function fillProfile(){$('#pStyle').value=P().style||'';$('#pStores').value=P().stores||'';$('#pBudget').value=P().budget||'';$('#pRules').value=P().rules||DEFAULT_RULES;$('#dCity').value=P().city||tzCity();renderTrip();if(typeof renderBody==='function')renderBody();if(typeof renderTaste==='function')renderTaste()}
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
    const r=await askJSON(looksPrompt({occ:$('#dOcc').value,weather:`${desc}, low ${w.lo}°C, high ${w.hi}°C, ${w.rain}% chance of rain, wind ${w.wind} km/h`,notes:`today is ${today()}. Prefer items not worn in the last few days; recently worn: ${S.items.filter(i=>daysSince(ws[i.id]?.last)<=3).map(i=>i.id).join(', ')||'none'}.`,count:5}),[],{temperature:.8,fast:true});
    $('#dailyLooks').innerHTML='<div class="resbar"><button type="button" class="resx" data-resx="#dailyLooks">✕ סגירה</button></div>'+looksHTML('day',pickFresh(cleanLooks(r)));hydrate($('#dailyLooks'));
  }catch(err){$('#dailyLooks').innerHTML=`<div class="box"><p>${esc(err instanceof ApiErr&&!/NO_KEY/.test(err.message)&&/[א-ת]/.test(err.message)?err.message:friendly(err))}</p></div>`}
  b.disabled=false;
};

/* ======================= trip: a look for every day of a holiday ======================= */
const ARW=LANG!=='he'?' → ':' ← ';
const WD=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return today(d)};
const wIcon=c=>c==null?'🌤️':c<=1?'☀️':c<=3?'⛅':c<=48?'🌫️':c<=67||(c>=80&&c<=82)?'🌧️':c<=77||(c>=85&&c<=86)?'❄️':'⛈️';
const tripRows=()=>{const t=arr(P().trip);return t.length?t:[{city:'',from:'',to:''}]};
const tripLine=t=>{const ok=arr(t).filter(s=>s.city&&s.from);if(!ok.length)return'';const d=s=>s?(LANG!=='he'?`${+s.slice(5,7)}/${+s.slice(8)}`:`${+s.slice(8)}.${+s.slice(5,7)}`):'';return'✈️ '+ok.map(s=>s.city).join(ARW)+` · ${d(ok[0].from)}–${d(ok.at(-1).to||ok.at(-1).from)}`};
const tripSoon=()=>arr(P().trip).some(s=>s.city&&(s.to||s.from)>=today());
const tripHint=()=>{const line=tripLine(P().trip);$('#tripHint').textContent=tripSoon()&&line?line:'לוק לכל יום, לפי מזג האוויר בכל עיר'};
function renderTrip(){
  const soon=tripSoon();tripHint();
  if(soon&&!renderTrip.done)$('#foldTrip').open=true;renderTrip.done=true;
  $('#tripStops').innerHTML=tripRows().map((s,k)=>`<div class="tripstop">
  <label>עיר<input data-tf="city" value="${esc(s.city)}" placeholder="${k?'מדריד':'מלאגה'}" maxlength="60"></label>
  <label>מתאריך<input type="date" data-tf="from" value="${esc(s.from)}"></label>
  <label>עד<input type="date" data-tf="to" value="${esc(s.to)}"></label>
  ${k?`<button type="button" class="tripx" data-tx="${k}" aria-label="הסרת העיר">×</button>`:''}</div>`).join('');
}
const readTrip=()=>$$('#tripStops .tripstop').map(r=>{const v=f=>r.querySelector(`[data-tf=${f}]`).value.trim();return{city:str(v('city'),60),from:v('from'),to:v('to')}});
const saveTrip=()=>{S.profile.trip=readTrip();dput('kv','profile',S.profile);tripHint()};
$('#tripStops').addEventListener('change',saveTrip);
$('#tripStops').addEventListener('click',e=>{const x=e.target.closest('[data-tx]');if(!x)return;const t=readTrip();t.splice(+x.dataset.tx,1);S.profile.trip=t;dput('kv','profile',S.profile);renderTrip()});
$('#tripAdd').onclick=()=>{const t=readTrip(),last=t.at(-1);t.push({city:'',from:last?.to||'',to:''});S.profile.trip=t;dput('kv','profile',S.profile);renderTrip();$$('#tripStops [data-tf=city]').at(-1).focus()};
async function geo(city){
  const g=await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=he&name=${encodeURIComponent(city)}`).then(r=>r.json());
  const p=g?.results?.[0];if(!p)throw new ApiErr(`לא מצאתי את העיר "${city}". נסי לכתוב אותה אחרת, למשל באנגלית.`);return p;
}
// the forecast reaches about 16 days ahead; later days get last year's weather on the same dates
async function tripWeather(p,from,to){
  const out={},lim=addDays(today(),15),D='temperature_2m_max,temperature_2m_min,weather_code';
  const at=`latitude=${p.latitude}&longitude=${p.longitude}&timezone=auto`;
  const keep=(d,shift,typical)=>arr(d?.time).forEach((t,i)=>{const hi=d.temperature_2m_max?.[i],lo=d.temperature_2m_min?.[i];if(hi==null||lo==null)return;
    out[shift?t.replace(/^\d{4}/,y=>+y+1):t]={hi:Math.round(hi),lo:Math.round(lo),code:d.weather_code?.[i],rain:d.precipitation_probability_max?.[i],mm:d.precipitation_sum?.[i],typical}});
  if(from<=lim){const f=await fetch(`https://api.open-meteo.com/v1/forecast?${at}&daily=${D},precipitation_probability_max&start_date=${from}&end_date=${to<lim?to:lim}`).then(r=>r.json()).catch(()=>null);keep(f?.daily,false,false)}
  if(to>lim){const a=from>lim?from:addDays(lim,1),ly=s=>s.replace(/^\d{4}/,y=>y-1);
    const f=await fetch(`https://archive-api.open-meteo.com/v1/archive?${at}&daily=${D},precipitation_sum&start_date=${ly(a)}&end_date=${ly(to)}`).then(r=>r.json()).catch(()=>null);keep(f?.daily,true,true)}
  return out;
}
const wText=w=>w?`${WMO[w.code]||''}, ${w.lo}-${w.hi}°C${w.rain!=null?`, ${w.rain}% chance of rain`:w.mm!=null?`, ${w.mm>1?'rain likely':'mostly dry'}`:''}${w.typical?' (typical for the season, from last year)':''}`:'unknown';
let tripLooks=[];
$('#tripGo').onclick=async e=>{
  const stops=readTrip().filter(s=>s.city||s.from||s.to);
  if(!stops.length){toast('כתבי לאן את טסה ומתי');$('#tripStops [data-tf=city]')?.focus();return}
  for(const s of stops){if(!s.city){toast('חסרה עיר באחת השורות');return}if(!s.from){toast(`חסר תאריך ל${s.city}`);return}if(!s.to)s.to=s.from;if(s.to<s.from){toast(`בעיר ${s.city} תאריך הסיום לפני ההתחלה`);return}}
  if(stops.some(s=>s.to<today())){toast('אחד התאריכים כבר עבר');return}
  if(!needItems())return;
  saveTrip();
  const b=e.currentTarget;b.disabled=true;const out=$('#tripOut');
  out.innerHTML=busy('בודקת את מזג האוויר בכל עיר…');
  try{
    const days={};
    for(const s of stops){
      const p=await geo(s.city),from=s.from<today()?today():s.from,w=await tripWeather(p,from,s.to);
      for(let d=from;d<=s.to;d=addDays(d,1)){const x=days[d]||(days[d]={date:d,places:[]});x.places.push(p.name||s.city);x.w=w[d]||x.w}
    }
    const list=Object.values(days).sort((a,b)=>a.date<b.date?-1:1);
    if(list.length>21)throw new ApiErr('אפשר לתכנן עד 21 ימים בכל פעם.');
    out.innerHTML=busy(`הסטייליסטית מתאימה לוק לכל אחד מ-${list.length} הימים…`);
    const plan=list.map((d,k)=>`${k+1} | ${d.date} | ${WD[new Date(d.date+'T12:00:00').getDay()]} | ${d.places.join(' -> ')}${d.places.length>1?' (travel day)':''} | ${wText(d.w)}`).join('\n');
    const r=await askJSON(`You are a personal stylist planning outfits for the client's trip, working only with the client's own wardrobe.
${skill()}
TRIP PLAN (day | date | weekday | place | weather):
${plan}
Client's notes about the trip: ${str($('#tripNotes').value.trim(),300)||'none'}
WARDROBE (id | name | category | colors | pattern | style | seasons | occasions):
${wardrobeText()}

Plan exactly one outfit for each day (${list.length} days), using ONLY ids from the wardrobe list. Dress for that day's weather and place.
Pack light: re-use versatile pieces (bottoms, outerwear, shoes, bags) across days so the whole trip fits in a small suitcase, but do not repeat the exact same outfit on consecutive days. Travel days should be comfortable.
If an important piece for this trip is missing from the wardrobe (for example a rain jacket for rainy days, or swimwear for the beach), describe it in "missing" on the first day that needs it; otherwise null.
summary: 2 sentences about the trip's weather and the packing approach. Write all text in Hebrew, warm and concise. title: short. why: one sentence tied to that day's weather. tip: one short tip or "".
Reply with only JSON: {"summary":"","days":[{"day":1,"title":"","itemIds":[""],"why":"","tip":"","missing":null}]}`,[],{temperature:.7});
    const got=arr(r?.days);
    tripLooks=list.map((d,k)=>({...d,look:cleanLooks({looks:[got.find(x=>+x?.day===k+1)||got[k]]})[0]||null}));
    const pack=[...new Set(tripLooks.flatMap(t=>t.look?t.look.items:[]))];
    const thumbs=L=>L?`<span class="tthumbs">${L.items.slice(0,4).map(i=>tile(i)).join('')}</span>`:'';
    out.innerHTML=`<div class="resbar"><span class="small muted">${esc(tripLine(stops))}</span><span class="row"><button type="button" class="resx" id="tripAll">פתיחת כל הימים</button><button type="button" class="resx" id="tripEdit">✎ עריכה</button><button type="button" class="resx" id="tripClose">✕ סגירה</button></span></div>
    <div class="tripsum"><p>${esc(str(r?.summary,500))}</p>
    ${pack.length?`<details class="packlist"><summary>🧺 רשימת אריזה · ${pack.length} פריטים</summary><div class="strip">${pack.map(i=>`<button class="card" data-item="${esc(i.id)}">${tile(i)}<small>${esc(i.name)}</small></button>`).join('')}</div><button id="tripCopy" type="button">העתקת רשימת האריזה</button></details>`:''}</div>`
    +tripLooks.map((t,k)=>{const w=t.w,dd=new Date(t.date+'T12:00:00');
      return`<details class="tripday"${k?'':' open'}><summary><span class="tdh"><b>יום ${WD[dd.getDay()]} · ${dd.getDate()}.${dd.getMonth()+1} · ${esc(t.places.join(ARW))}</b>
      <span class="small muted">${w?`${wIcon(w.code)} ${esc(WMO[w.code]||'')} · <bdi dir="ltr">${w.lo}°–${w.hi}°</bdi>${w.rain!=null?` · סיכוי לגשם ${num(w.rain)}%`:''}${w.typical?' · לפי השנה שעברה':''}`:'אין נתוני מזג אוויר'}</span></span>${thumbs(t.look)}</summary>
      ${t.look?looksHTML('trip'+k,[t.look]):'<p class="small">לא הצלחתי להרכיב לוק ליום הזה.</p>'}</details>`}).join('');
    $('#tripForm').hidden=true;
    hydrate(out);
  }catch(err){out.innerHTML=`<p class="small">${esc(err instanceof ApiErr&&/[א-ת]/.test(err.message)&&!/NO_KEY/.test(err.message)?err.message:friendly(err))}</p>`}
  b.disabled=false;
};
$('#tripOut').addEventListener('click',e=>{
  if(e.target.closest('#tripClose')){$('#tripOut').innerHTML='';$('#tripForm').hidden=false;$('#foldTrip').scrollIntoView({behavior:'smooth',block:'start'});return}
  if(e.target.closest('#tripEdit')){$('#tripForm').hidden=!$('#tripForm').hidden;return}
  const all=e.target.closest('#tripAll');if(all){const ds=$$('#tripOut .tripday'),open=!ds.every(d=>d.open);ds.forEach(d=>d.open=open);all.textContent=open?'צמצום כל הימים':'פתיחת כל הימים';return}
  if(!e.target.closest('#tripCopy'))return;
  const items=[...new Set(tripLooks.flatMap(t=>t.look?t.look.items:[]))];
  const text='🧳 רשימת אריזה\n'+items.map(i=>'☐ '+i.name).join('\n');
  navigator.clipboard?.writeText(text).then(()=>toast('הרשימה הועתקה'),()=>toast('לא הצלחתי להעתיק'))});
document.addEventListener('click',e=>{const x=e.target.closest('[data-resx]');if(!x)return;const el=$(x.dataset.resx);if(el)el.innerHTML=''});
