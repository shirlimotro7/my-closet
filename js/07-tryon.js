'use strict';
/* Virtual try-on: people, closet / reference modes, runs. */
/* ======================= try-on ======================= */
const T={me:'',people:[],list:[],sel:[],look:null,finds:{}};
const RATIOS=['1:1','2:3','3:2','3:4','4:3','4:5','5:4','9:16','16:9'];
const nearRatio=(w,h)=>RATIOS.reduce((b,r)=>{const[a,c]=r.split(':').map(Number);return Math.abs(Math.log(a/c)-Math.log(w/h))<Math.abs(Math.log(b[0]/b[1])-Math.log(w/h))?[a,c]:b},[3,4]).join(':');
const PICK_GROUPS=[['חלק עליון',['חולצה','טופ','סוודר']],['חלק תחתון',['חצאית','מכנסיים','ג׳ינס']],['מעיל, ג׳קט או קרדיגן',['ז׳קט','מעיל']],['שמלות ואוברולים',['שמלה','אוברול','בגד ים']],['נעליים',['נעליים']],['אקססוריז',['תיק','כובע','צעיף','חגורה','תכשיט','משקפיים']]];
const pickTabs=()=>`<div class="chips pktabs" role="group" aria-label="סוג פריט">${[['','הכול'],...PICK_GROUPS.map(g=>[g[0],g[0]]),['אחר','אחר']].filter(([g])=>!g||S.items.some(i=>groupOf(i)===g)).map(([g,l])=>`<button class="chip" data-ptab="${esc(g)}" aria-pressed="${!g}">${esc(l)}</button>`).join('')}</div>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-ptab]');if(!b)return;const root=b.closest('.panel')||document;root.querySelectorAll('[data-ptab]').forEach(c=>c.setAttribute('aria-pressed',c===b));root.querySelectorAll('.pick .card').forEach(c=>{const it=S.items.find(i=>i.id===(c.dataset.pick||c.querySelector('input')?.value));c.hidden=!!b.dataset.ptab&&(!it||groupOf(it)!==b.dataset.ptab)})});
// a picker sheet: the save button stays in view and says how many items are picked
function pickCount(btn,label,always=false){const root=$('#panel'),b=root.querySelector(btn);if(!b)return;
  const upd=()=>{const n=root.querySelectorAll('.pick input:checked').length;b.textContent=label(n);if(!always)b.disabled=!n};
  root.querySelectorAll('.pick input').forEach(x=>x.addEventListener('change',upd));upd()}
function groupOf(it){const c=it.category||'',t=[it.name,it.visual,...arr(it.styles)].join(' ');if(/קרדיגן|cardigan|blazer|בלייזר/i.test(t)&&!['שמלה','אוברול'].includes(c))return'מעיל, ג׳קט או קרדיגן';return(PICK_GROUPS.find(g=>g[1].includes(c))||['אחר'])[0]}
function goTry(ids){T.sel=[...new Set(ids)].filter(id=>S.items.some(i=>i.id===id));location.hash='tryon';openMode('closet');$('#tryNote').value='';renderTry();setTimeout(()=>{$('#mode-closet').scrollIntoView({behavior:'smooth',block:'start'});if(T.me&&hasAI()&&T.sel.length){const p=T.people.find(x=>x.img===T.me);if(p&&T.people.length>1)toast(`מודדים על: ${p.name}`);runTry(T.sel,'')}else if(!T.me)toast('קודם מוסיפים ובוחרים דמות, ואז לוחצים על הלבשה')},250)}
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
  if(T.lookFound){Object.assign(foundStore,T.lookFound.store);if(!$('#lookFound').childElementCount)$('#lookFound').innerHTML=safeHTML(T.lookFound.html)}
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
  <div class="savebar"><button class="primary" id="pickSave">אישור</button></div>`);
  pickCount('#pickSave',n=>n?`אישור (${n})`:'אישור',true);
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
- Images 2 to ${items.length+1} are used ONLY for the garments. Some of them may show a model, a mannequin or another person wearing the item: ignore that person completely and never take their face, hair, skin, body or pose.
- Replace only the clothes that these items cover; keep the person's other clothes as they are, unless they would clash with how the new items are worn.
- Copy each garment exactly: same color, pattern, fabric, texture, length, cut and details. Fit it naturally to the body, with realistic folds and shadows.
- Do not add text, logos, watermarks or extra people.${note?`\nUser note: ${note}`:''}
Before you answer, check: the face and body are those of the person in image 1, not of anyone in the clothing images and not a new person.`;
}
async function runTry(ids,note){
  if(!hasAI()){toast(friendly(new ApiErr('NO_KEY')));return}
  if(!T.me){toast('קודם מוסיפים ובוחרים דמות.');return}
  const items=ids.map(id=>S.items.find(i=>i.id===id)).filter(Boolean);
  if(!items.length){toast('בחרי לפחות בגד אחד');return}
  if(items.length>6){toast('עד 6 בגדים במדידה אחת');return}
  const st=$('#tryStatus'),go=$('#tryGo');go.disabled=true;st.innerHTML=busy('האתר מלביש אותך… זה לוקח כחצי דקה.');
  try{
    const meB=await dget('blobs',T.me);const me=await forApi(meB,1536);
    const imgs=[me];for(const it of items)imgs.push(await forApi(await dget('blobs',it.img),1024));
    const out=await genImage(tryPrompt(items,note),imgs,nearRatio(me.canvas.width,me.canvas.height));
    const r={id:newId(),img:await putBlob(out),me:T.me,itemIds:items.map(i=>i.id),note,at:Date.now(),saved:false};
    T.list.unshift(r);await dput('kv','tryons',T.list);st.innerHTML='';renderTry();toast('המדידה מוכנה');track('try_on',{source:'closet'});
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
  if(!hasAI()){toast(friendly(new ApiErr('NO_KEY')));return}
  if(!T.me){toast('קודם מוסיפים ובוחרים דמות.');return}
  if(!T.look){toast('בחרי תמונה של לוק');return}
  const note=str($('#lookNote').value,300),st=$('#lookStatus'),go=$('#lookGo');go.disabled=true;st.innerHTML=busy('האתר מזהה את הבגדים ומלביש אותך… זה לוקח כחצי דקה.');
  try{
    const me=await forApi(await dget('blobs',T.me),1536),lk=await forApi(T.look.blob,1536);
    const out=await genImage(lookPrompt(note),[me,lk],nearRatio(me.canvas.width,me.canvas.height));
    if(!T.look.id)T.look.id=await putBlob(T.look.blob);
    const r={id:newId(),img:await putBlob(out),me:T.me,look:T.look.id,itemIds:[],note,at:Date.now(),saved:false};
    T.list.unshift(r);await dput('kv','tryons',T.list);st.innerHTML='';renderTry();toast('המדידה מוכנה');track('try_on',{source:'look'});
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
