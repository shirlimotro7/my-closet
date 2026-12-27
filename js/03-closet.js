'use strict';
/* Routing, closet grid, adding items, item sheet and wear log. */
/* ======================= tiles ======================= */
const tile=(it,extra='')=>`<span class="tile">${extra}<img data-blob="${esc(it.img)}" alt="${esc(it.name)}"></span>`;
function wearStats(){const m={};for(const w of S.wear)for(const e of arr(w.entries))for(const id of arr(e.itemIds)){const o=m[id]||={n:0,last:''};o.n++;if(w.id>o.last)o.last=w.id}return m}

/* ======================= routing ======================= */
const VIEWS=['home','closet','add','today','stylist','boards','tryon','shop','settings'];
function route(){const h=location.hash.slice(1);let v=VIEWS.includes(h)?h:'closet';track('view_tab',{tab:v});
  VIEWS.forEach(x=>$('#v-'+x).hidden=x!==v);document.body.classList.toggle('onhome',v==='home');
  $$('#tabs a,.gear').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+(v==='add'?'closet':v)?'page':'false'));
  if(v==='boards'&&!cur)renderBoards();
  scrollTo(0,0)}
addEventListener('hashchange',route);
// first visit (no account, never peeked as a guest): the home page tells what Lookli is
if(!location.hash&&!localStorage.getItem('closet-guest')&&!localStorage.getItem('closet-uid')&&!localStorage.getItem('closet-ui'))history.replaceState(null,'','#home');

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
  renderFirst();
  const all=S.items,f=S.f,ws=wearStats();
  const present=CATS.filter(c=>all.some(i=>i.category===c));
  $('#cats').innerHTML=[['','הכול'],...present.map(c=>[c,c])].map(([v,l])=>`<button class="chip" data-cat="${esc(v)}" aria-pressed="${f.cat===v}">${esc(l)}</button>`).join('');
  const q=f.q.toLowerCase();
  let list=all.filter(i=>(!f.cat||i.category===f.cat)&&(!f.season||arr(i.seasons).includes(f.season))&&(!f.occ||arr(i.occasions).includes(f.occ))&&(!q||[i.name,i.category,i.pattern,i.material,i.description,i.notes,...arr(i.style),...arr(i.colors).map(c=>c.name)].join(' ').toLowerCase().includes(q)));
  const n=i=>ws[i.id]?.n||0;
  list=[...list].sort(f.sort==='least'?(a,b)=>n(a)-n(b)||num(a.created)-num(b.created):f.sort==='most'?(a,b)=>n(b)-n(a):(a,b)=>num(b.created)-num(a.created));
  $('#count').textContent=all.length?`${all.length} פריטים`+(list.length!==all.length?` · מוצגים ${list.length}`:''):'';
  if(!all.length){$('#grid').innerHTML=`<div class="empty" style="grid-column:1/-1"><h3>הארון עוד ריק</h3><p class="muted">מעלים תמונה שלך לבושה, כותבים מה לחלץ, ומקבלים צילום קטלוג.</p><a class="btn primary" href="#add">הוספת בגד ראשון</a>${hasAI()?'<div class="emptyswipe"><p><b>אין עדיין בגדים? בינתיים אפשר לשחק 🔥</b></p><p class="small muted">טינדר לבגדים על ארון לדוגמה: עושים סוויפ ללוקים, והסטייליסטית לומדת את הטעם שלך ואומרת מה כדאי לקנות.</p><button class="primary" data-emptyswipe>לשחק בטינדר לבגדים</button></div>':''}<p class="small"><a class="demolink" href="#home" data-demo>או לראות קודם איך הסטייליסטית עובדת, על ארון לדוגמה</a></p></div>`;return}
  $('#grid').innerHTML=list.length?list.map(i=>`<button class="card" data-item="${esc(i.id)}">${tile(i)}<b>${esc(i.name)}</b><small>${esc(i.category)}${n(i)?` · נלבש ${n(i)} פעמים`:''}</small><span class="dots">${arr(i.colors).map(c=>`<i style="background:${hex(c.hex)}"></i>`).join('')}</span></button>`).join(''):'<p class="muted">אין פריטים שמתאימים לסינון.</p>';
  hydrate($('#grid'));
}

/* ======================= add & process ======================= */
function takeFiles(files){
  const list=[...files].filter(f=>/^image\//.test(f.type)||/\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
  if(!list.length)return;
  let first=null;
  for(const f of list){
    const c=document.createElement('div');c.className='pcard';const u=URL.createObjectURL(f);
    c.innerHTML=`<img alt=""><div class="f"><label>רק בגד מסוים? (לא חובה)<input class="want" placeholder="ריק = כל הבגדים בתמונה"></label>
      <div class="row"><button class="primary go1">זיהוי הבגדים בתמונה</button><button class="go2">הוספה כמו שהיא</button></div>
      <p class="note">"הוספה כמו שהיא" שומרת את התמונה בדיוק כמו שהיא, בלי עיבוד. <button class="rm small" style="min-height:32px;padding:0 10px">הסרה</button></p></div>`;
    c.querySelector('img').src=u;
    const done=()=>{URL.revokeObjectURL(u);c.remove();$('#allBar').hidden=$('#pending').children.length<2};
    c.run=(a=false)=>{if(!a&&!hasAI()){toast(friendly(new ApiErr('NO_KEY')));return}const w=c.querySelector('.want').value;done();processFile(f,a,w)};
    c.querySelector('.go1').onclick=()=>c.run(false);c.querySelector('.go2').onclick=()=>c.run(true);c.querySelector('.rm').onclick=done;
    c.querySelector('.want').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();c.run()}});
    $('#pending').append(c);first=first||c;
  }
  $('#allBar').hidden=$('#pending').children.length<2;
  // the button that starts the detection is right in view, and focused
  requestAnimationFrame(()=>{first?.scrollIntoView({behavior:'smooth',block:'center'});first?.querySelector('.go1')?.focus({preventScroll:true})});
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
    // catalog photos made: she taps the ones that go into the closet (a tapped photo gets a colored frame)
    pick:made=>new Promise(res=>{const f=el.querySelector('.found');el.querySelector('.bar')?.remove();
      const urls=made.map(m=>URL.createObjectURL(m.blob));
      f.innerHTML=`<div class="pickbox"><p class="picktitle"><b>${made.length===1?'זה הבגד שמצאתי. לחצי עליו כדי לבחור אותו:':'אלה הבגדים שמצאתי. לחצי על מה שתרצי להעלות לארון:'}</b></p>
        <div class="pickgrid">${made.map((m,k)=>`<button type="button" class="pickitem" aria-pressed="false" data-k="${k}"><img src="${urls[k]}" alt="${esc(m.it.name)}"><span class="pickv" aria-hidden="true">✓</span><small>${esc(m.it.name)}</small></button>`).join('')}</div>
        <div class="row"><button class="primary" data-pickgo disabled>העלאה לארון (0)</button><button data-pickall>בחירת הכול</button><button data-pickno>ביטול</button></div></div>`;
      const go=f.querySelector('[data-pickgo]'),its=[...f.querySelectorAll('.pickitem')];
      const upd=()=>{const n=its.filter(b=>b.getAttribute('aria-pressed')==='true').length;go.textContent=`העלאה לארון (${n})`;go.disabled=!n};
      its.forEach(b=>b.onclick=()=>{b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true');upd()});
      f.querySelector('[data-pickall]').onclick=()=>{its.forEach(b=>b.setAttribute('aria-pressed','true'));upd()};
      const end=sel=>{urls.forEach(u=>URL.revokeObjectURL(u));f.innerHTML='';res(sel)};
      go.onclick=()=>end(its.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>made[+b.dataset.k]));
      f.querySelector('[data-pickno]').onclick=()=>end([]);
      f.closest('.job').scrollIntoView({behavior:'smooth',block:'start'})}),
    add:it=>{const w=document.createElement('div');w.innerHTML=tile(it);const t=w.firstChild;t.dataset.item=it.id;t.style.cursor='pointer';el.querySelector('.found').append(t);hydrate(t)}}
}
async function processFile(file,asIs=false,want=''){
  const job=addJob();want=str(want.trim(),200);
  let step='קריאת התמונה';
  try{
    const src=await forApi(file,1536);job.thumb(src.canvas);
    if(asIs)return await saveAsIs(file,src,job,null,want);
    step='זיהוי הבגדים';
    job.status(want?`האתר מחפש בתמונה: ${want}…`:'האתר מזהה את הבגדים…');
    const res=await askJSON(detectPrompt(want),[src]);
    let list=arr(res?.items);
    if(res?.productPhoto===true)return await saveAsIs(file,src,job,list[0]);
    if(!list.length){job.status(want?`לא מצאתי בתמונה: ${want}`:'לא זוהו בגדים בתמונה.','err');return}
    const srcId=await putBlob(await toBlob(src.canvas,'image/jpeg',.85));
    let done=0,fail=null;const made=[];
    job.status(`יוצרת ${list.length===1?'צילום קטלוג':list.length+' צילומי קטלוג'}… (בערך חצי דקה לפריט)`);
    for(const raw of list){
      const it={...normalize(raw),id:newId(),created:Date.now(),src:srcId};
      try{const b=await genImage(catalogPrompt(it),[src]);
        if(want){it.img=await putBlob(b);it.cut=await putBlob(await cutWhite(b));await saveItem(it);job.add(it);track('add_item',{method:'photo'})}
        else made.push({it,blob:b});
        done++;job.status(`נוצרו ${done} מתוך ${list.length}…`)}
      catch(e){fail=e;if(e instanceof ApiErr&&/NO_KEY|key|quota|429|billing/i.test(e.message))break}
    }
    if(want){job.status(fail?`נוצרו ${done} מתוך ${list.length}. ${friendly(fail)}`:`הושלם: ${done} פריטים נוספו לארון.`,fail?'err':'ok');return}
    if(!made.length){job.status(fail?friendly(fail):'לא זוהו בגדים בתמונה.','err');return}
    job.status(fail?`נוצרו ${done} מתוך ${list.length}. ${friendly(fail)}`:'');
    const chosen=await job.pick(made);
    if(!chosen.length){job.status('לא נבחרו בגדים, ושום דבר לא נוסף לארון.','ok');return}
    for(const {it,blob} of chosen){it.img=await putBlob(blob);it.cut=await putBlob(await cutWhite(blob));await saveItem(it);job.add(it);track('add_item',{method:'photo'})}
    job.status(chosen.length===1?'הושלם: פריט אחד נוסף לארון.':`הושלם: ${chosen.length} פריטים נוספו לארון.`,'ok');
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
  await saveItem(it);job.add(it);track('add_item',{method:'ready'});
  if(tags){job.status('נשמרה כמו שהיא, עם תגיות.','ok');return}
  if(!hasAI()){job.status('נשמרה בארון כמו שהיא.','ok');return}
  job.status('נשמרה בארון. האתר מוסיף תגיות…');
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
  $('#eTag').onclick=async e=>{if(!hasAI()){$('#eNote').textContent=friendly(new ApiErr('NO_KEY'));return}const b=e.currentTarget;b.disabled=true;$('#eNote').textContent='האתר מוסיף תגיות…';
    try{const n=await autoTag(it,null,it.untagged?'':it.name);toast('התגיות נוספו');closeSheet();openItem(n.id)}catch(err){$('#eNote').textContent=friendly(err);b.disabled=false}};
  $('#eWore').onclick=async()=>{await logWear([it.id],it.name);toast('נרשם ביומן של היום');closeSheet()};
  $('#eStyle').onclick=()=>{S.anchor=it.id;closeSheet();location.hash='stylist';renderAnchor()};
  if($('#eRegen'))$('#eRegen').onclick=async e=>{const b=e.currentTarget;b.disabled=true;$('#eNote').textContent='האתר מכין את הצילום מחדש… (בערך חצי דקה)';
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
  <div class="savebar"><button class="primary" id="logSave" disabled>בחרי מה לבשת</button></div>`);
  pickCount('#logSave',n=>n?`שמירה ביומן (${n})`:'בחרי מה לבשת');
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
