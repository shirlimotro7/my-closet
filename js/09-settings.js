'use strict';
/* Settings, account and sync, recovering lost photos. */
/* ======================= settings ======================= */
$('#keyPaste').onclick=async()=>{try{const t=(await navigator.clipboard.readText()).trim();if(!t){toast('הלוח ריק. קודם מעתיקים את המפתח.');return}$('#key').value=t;if(!/^AIza/.test(t))toast('זה לא נראה כמו מפתח (מפתח מתחיל ב-AIza). בדקי שהעתקת את הנכון.');else $('#keySave').click()}catch{$('#key').focus();toast('לחיצה ארוכה בשדה ואז "הדבק"')}};
$('#key').addEventListener('input',e=>{e.target.value=e.target.value.trim()});
$('#keyShow').onclick=()=>{const k=$('#key');k.type=k.type==='password'?'text':'password'};
async function loadModels(){
  const list=await listModels();modelList=list;
  const img=list.filter(m=>/image/i.test(m.id)&&!/imagen|veo/i.test(m.id)),txt=list.filter(m=>/^gemini/.test(m.id)&&!/image|tts|audio|live|embedding|veo|imagen/i.test(m.id));
  if(S.settings.modelsV!==2){S.settings.mImage='';S.settings.mText='';S.settings.modelsV=2}
  if(!S.settings.mImage||!img.some(m=>m.id===S.settings.mImage))S.settings.mImage=imgPick(img)||'gemini-2.5-flash-image';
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
/* economical / quality picture model */
function showTier(){const t=S.settings.imgTier==='eco'?'eco':'quality';document.querySelectorAll('[data-tier]').forEach(b=>{const on=b.dataset.tier===t;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tier]');if(!b)return;
  S.settings.imgTier=b.dataset.tier;
  const img=modelList.filter(isImgModel);
  S.settings.mImage=img.length?imgPick(img):'';
  if(img.length)refreshModelSelects();
  saveSettings();showTier();
  toast(b.dataset.tier==='eco'?'מעכשיו: מהיר.':'מעכשיו: איכותי. המודל החדש והמדויק ביותר.');
});
$('#mText').addEventListener('change',e=>{S.settings.mText=e.target.value;saveSettings()});
function renderUsage(){const n=S.settings.images|0;$('#usage').innerHTML=`<div><b>${n}</b><span>תמונות שנוצרו</span></div><div><b>${S.settings.textCalls|0}</b><span>בקשות טקסט</span></div>`}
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
    // a backup file can come from anyone: keep only photos and plain ids
    const okId=x=>typeof x==='string'&&/^[\w-]{1,64}$/.test(x),okImg=t=>/^image\/(jpeg|png|webp|gif)$/.test(t||'')?t:'image/jpeg';
    for(const[k,v]of Object.entries(d.blobs||{}))if(okId(k)&&typeof v?.data==='string')await dput('blobs',k,b64Blob(v.data,okImg(v.type)));
    for(const i of arr(d.items))if(okId(i?.id))await dput('items',i.id,{...i,colors:arr(i.colors).map(c=>({name:str(c?.name,20),hex:hex(c?.hex)}))});
    for(const b of arr(d.boards))if(okId(b?.id))await dput('boards',b.id,b);
    for(const w of arr(d.wear))if(okId(w?.id))await dput('wear',w.id,w);
    if(d.profile)await dput('kv','profile',d.profile);
    if(d.me)await dput('kv','me',d.me);
    if(Array.isArray(d.people))await dput('kv','people',d.people);
    if(Array.isArray(d.tryons))await dput('kv','tryons',d.tryons);
    if(Array.isArray(d.wishlist))await dput('kv','wishlist',cleanWL(d.wishlist));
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
    <p class="small">מפתח ה-Gemini נשמר בחשבון שלך, כך שבכל מכשיר שתתחברי ממנו הוא יופיע לבד. רק את יכולה לגשת אליו.</p>
    <div class="row"><button id="syncNow">סנכרון עכשיו</button><button class="danger" id="logout">התנתקות</button></div>`
  :`<p class="small">כרגע הארון נשמר רק במכשיר הזה. כשמתחברים עם Google, הארון נשמר בחשבון שלך ואפשר לפתוח אותו מכל מכשיר.</p>
    <div class="row"><button class="primary gbtn" data-login>התחברות עם Google</button></div>`;
}
// Google blocks sign-in inside the built-in browsers of Facebook, Instagram, WhatsApp, TikTok…: explain how to open the site in a real browser
const INAPP=(()=>{const u=navigator.userAgent||'';const m=u.match(/FBAN|FBAV|FB_IAB|FBIOS|Instagram|WhatsApp|TikTok|musical_ly|BytedanceWebview|Snapchat|Line\/|LinkedInApp|Twitter|Pinterest/i);return m?m[0].replace(/FBAN|FBAV|FB_IAB|FBIOS/i,'Facebook').replace(/musical_ly|BytedanceWebview/i,'TikTok').replace(/\/$/,''):''})();
const IOS=/iPhone|iPad|iPod/i.test(navigator.userAgent||'');
function inappSheet(){
  const url=location.origin+location.pathname;
  const android=!IOS?`<a class="btn primary" href="intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end">פתיחה בכרום</a>`:'';
  openSheet(`<div class="sheethead"><h2>פותחים בדפדפן ומתחברים</h2><button data-close>סגירה</button></div>
    <p>האתר נפתח בתוך ${esc(INAPP)}, ו-Google לא מאפשרת להתחבר מתוך דפדפן כזה. זה לוקח 5 שניות:</p>
    <ol class="steps"><li>לוחצים על <b>⋯</b> ${IOS?'(או על סמל השיתוף) ':''}בפינת המסך</li><li>בוחרים <b>${IOS?'פתיחה בספארי':'פתיחה בדפדפן'}</b></li><li>מתחברים עם Google</li></ol>
    <div class="row">${android}<button class="${android?'':'primary'}" data-copylink="${esc(url)}">העתקת הקישור</button></div>
    <p class="small muted">אפשר גם להעתיק את הקישור ולהדביק אותו ב${IOS?'ספארי':'כרום'}.</p>`);
  track('inapp_login',{app:INAPP});
}
if(INAPP){const h=document.querySelector('#v-home .hero .cta');h&&h.insertAdjacentHTML('afterend','<p class="inappbar">💡 כדי להתחבר, פתחי את האתר בדפדפן: לוחצים על ⋯ ובוחרים "פתיחה בדפדפן". <a href="#" data-inapphelp>איך?</a></p>');
  document.addEventListener('click',e=>{if(e.target.closest('[data-inapphelp]')){e.preventDefault();inappSheet()}});track('inapp_visit',{app:INAPP})}
document.addEventListener('click',async e=>{const c=e.target.closest('[data-copylink]');if(!c)return;
  try{await navigator.clipboard.writeText(c.dataset.copylink);toast('הקישור הועתק')}catch(err){prompt('העתיקי את הקישור:',c.dataset.copylink)}});
async function doLogin(b){
  if(INAPP){inappSheet();return}
  if(b)b.disabled=true;
  try{const u=await CLOUD.signIn();if(u){localStorage.removeItem('closet-guest');location.href='welcome.html'}}
  catch(e){const c=e?.code||'';if(c==='tap-again'){if(b)b.disabled=false;toast('עוד רגע… לחצי שוב על ההתחברות');track('login_retry');return}track('login_fail',{code:String(c||e?.message||'unknown').slice(0,60)});if(/disallowed|web-storage|operation-not-supported|internal-error/.test(c)){if(b)b.disabled=false;inappSheet();return}toast(/popup-closed|cancelled/.test(c)?'ההתחברות בוטלה':/unauthorized-domain/.test(c)?'הדומיין לא מאושר ב-Firebase (Authorized domains).':'ההתחברות נכשלה: '+(c||e?.message||e));if(b)b.disabled=false}
}
document.addEventListener('click',async e=>{
  const l=e.target.closest('[data-login]');if(l){doLogin(l);return}
  if(e.target.closest('[data-guest]')){localStorage.setItem('closet-guest','1');closeSheet();bannerOff();return}
  if(e.target.closest('#logout')){if(!confirm('להתנתק? הארון נשאר שמור בחשבון.'))return;const uid=await CLOUD.signOut();
    if(!CLOUD.pending())await new Promise(r=>{const q=indexedDB.deleteDatabase('my-closet-'+uid);q.onsuccess=q.onerror=q.onblocked=()=>r()});
    localStorage.setItem('closet-guest','1');location.hash='';location.reload()}
  if(e.target.closest('#syncNow')){const b=e.target.closest('#syncNow');b.disabled=true;try{await syncDown(true);toast('מסונכרן')}catch(err){toast('אין חיבור. ננסה שוב אחר כך.')}b.disabled=false}
});
function welcome(){
  openSheet(`<div class="sheethead"><h2>ברוכה הבאה ללוקלי</h2><button data-close data-guest>סגירה</button></div>
  <p class="giftline">🎁 <b>מתנת הצטרפות: 20 תמונות AI בחינם</b>. מדידות וירטואליות וצילומי קטלוג, בלי כרטיס אשראי.</p>
  <p>מתחברים עם חשבון Google, והארון שלך נשמר בחשבון: הבגדים, הלוקים והיומן, מכל מכשיר.</p>
  <div class="row"><button class="primary gbtn" data-login>התחברות עם Google</button></div>
  <p class="small muted">מהחשבון נשמרים רק השם, האימייל ותמונת הפרופיל. בהמשך השימוש את מאשרת את <a href="legal/terms.html">תנאי השימוש</a> ואת <a href="legal/privacy.html">מדיניות הפרטיות</a>.</p>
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
  const ok=await CLOUD.pull(RAW);
  if(!ok)return;
  // show the closet now: pictures on screen are fetched as they are shown, the rest in the background
  await readAll();bannerOff();CLOUD.flush().catch(()=>{});
  CLOUD.pullBlobs(RAW,(n,t)=>{if(t>12&&n<t)banner(`מורידה תמונות מהחשבון ברקע… ${n}/${t}`);else bannerOff()}).then(()=>bannerOff()).catch(()=>bannerOff());
}
/* free pictures from the app (first 100 accounts) */
function renderFree(){
  const b=$('#freeBox');if(!b)return;
  if(!CLOUD.uid){b.hidden=false;b.innerHTML='<p><b>🎁 20 תמונות AI בחינם</b></p><p class="small">כל משתמשת חדשה מקבלת 20 תמונות בחינם: מדידות וירטואליות וצילומי קטלוג. רק מתחברים עם Google למעלה, בלי כרטיס אשראי.</p>';return}
  if(!FREE.granted){b.hidden=true;return}
  b.hidden=false;
  const pct=Math.round(100*FREE.left/FREE.granted);
  b.innerHTML=`<p><b>🎁 התמונות החינמיות שלך</b></p>
    <div class="freebar" role="progressbar" aria-valuemin="0" aria-valuemax="${FREE.granted}" aria-valuenow="${FREE.left}" aria-label="תמונות חינם שנשארו"><i style="width:${pct}%"></i></div>
    <p class="small">נשארו <b>${FREE.left}</b> מתוך ${FREE.granted}. ${S.settings.key?'כרגע את משתמשת במפתח האישי שלך, והתמונות החינמיות נשמרות לך.':FREE.left?'אחרי שייגמרו, אפשר להמשיך עם מפתח Gemini אישי.':'נגמרו 💜 אפשר להמשיך עם מפתח Gemini אישי.'}</p>`;
}
async function loadFree(){
  if(!CLOUD.uid||S.settings.key)return;
  try{const c=await CLOUD.credits();if(c)setFree(c)}catch{}
  renderFree();
}
async function startCloud(){
  if(!CLOUD.enabled)return;
  CLOUD.init().then(renderAccount).catch(()=>{});
  if(!CLOUD.uid){
    // remembered by Google sign-in on this site: go straight in, without asking again
    const u=await CLOUD.adopt().catch(()=>null);
    if(u){localStorage.removeItem('closet-guest');location.reload();return}
    return
  }
  try{
    await CLOUD.init();
    const u=CLOUD.user();
    if(!u||u.uid!==CLOUD.uid){localStorage.removeItem('closet-uid');location.reload();return}
    if(CLOUD.isNew()){
      CLOUD.clearNew();
      const n=await guestHasItems();
      if(n&&confirm(`יש במכשיר הזה ארון עם ${n} פריטים. להעביר אותו לחשבון שלך?`)){banner('מעבירה את הארון לחשבון…');await copyGuest();await readAll();await CLOUD.uploadAll(RAW);bannerOff();toast('הארון הועבר לחשבון');loadFree();return}
    }
    banner('מסנכרנת עם החשבון…');await syncDown(true);bannerOff();loadFree();
  }catch(err){bannerOff();toast('אין חיבור לחשבון כרגע. עובדים מהמכשיר, והשינויים יישלחו אחר כך.')}
  renderAccount();
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncDown().catch(()=>{});else CLOUD.flush().catch(()=>{})});
addEventListener('online',()=>CLOUD.flush().catch(()=>{}));

/* ======================= delete account and data ======================= */
$('#deleteAll').onclick=async e=>{
  const b=e.currentTarget,signed=!!CLOUD.uid;
  if(!confirm(signed?'למחוק לצמיתות את החשבון ואת כל המידע (בגדים, לוקים, מדידות ותמונות) מהמכשיר ומהענן?':'למחוק לצמיתות את כל המידע מהמכשיר הזה?'))return;
  if(!['מחיקה',tr('מחיקה')].map(w=>w.toLowerCase()).includes((prompt('כדי לאשר, כתבי: מחיקה')||'').trim().toLowerCase())){toast('המחיקה בוטלה');return}
  b.disabled=true;$('#deleteNote').textContent='מוחקת…';
  try{
    if(signed)await CLOUD.deleteAccount();
    const name=CLOUD.dbName?.()||'my-closet';
    try{(await dbp)?.close()}catch{}
    await new Promise(r=>{const q=indexedDB.deleteDatabase(name);q.onsuccess=q.onerror=q.onblocked=()=>r()});
    Object.keys(localStorage).filter(k=>k.startsWith('closet-')&&k!=='closet-a11y').forEach(k=>localStorage.removeItem(k));
    alert('כל המידע נמחק.');location.href=location.pathname;
  }catch(err){b.disabled=false;$('#deleteNote').textContent='המחיקה לא הושלמה: '+friendly(err)+' נסי שוב, או התחברי מחדש ונסי שוב.'}
};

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
    if(hasAI())(async()=>{for(const it of made){try{await autoTag(it,null,'')}catch{}}})();
  }
  drawRecover(await orphanIds());
});

{const c=document.getElementById('noStats');if(c){c.checked=localStorage.getItem('lookli-noanalytics')==='1';
  c.addEventListener('change',()=>{if(c.checked){track('stats_off');localStorage.setItem('lookli-noanalytics','1')}else localStorage.removeItem('lookli-noanalytics');toast(c.checked?'השימוש שלך במכשיר הזה לא ייספר':'השימוש ייספר שוב, באופן אנונימי')})}}
