'use strict';
/* Start-up: read storage, render, connect the account. */
/* ======================= start ======================= */
async function readAll(){
  [S.items,S.boards,S.wear]=await Promise.all([dall('items'),dall('boards'),dall('wear')]);
  S.items.sort((a,b)=>num(b.created)-num(a.created));
  S.profile={...PROFILE0,...(await dget('kv','profile')||{})};
  S.settings={...S.settings,...(await dget('kv','settings')||{})};
  await loadPeople();T.list=arr(await dget('kv','tryons'));T.finds=await dget('kv','tryfinds')||{};
  WL=cleanWL(await dget('kv','wishlist'));LCATS=arr(await dget('kv','lookcats'));
  fillProfile();renderCloset();renderToday();renderBoards();renderUsage();renderTry();renderWish();markWish();
  // a key that arrived from the account
  if(S.settings.key&&$('#key').value!==S.settings.key){$('#key').value=S.settings.key;$('#keyGuide').open=false;loadModels().catch(()=>{})}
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
  showTier();
  await loadPeople();T.list=arr(await dget('kv','tryons'));T.finds=await dget('kv','tryfinds')||{};
  WL=cleanWL(await dget('kv','wishlist'));LCATS=arr(await dget('kv','lookcats'));
  fillProfile();renderCloset();renderToday();renderBoards();renderUsage();renderTry();renderWish();markWish();
  if(!S.settings.key){banner(KEYMSG);if(!location.hash)location.hash='settings'}
  else loadModels().catch(()=>{});
}
/* ---------- come back to the same place after visiting a store (iOS may reload the app) ---------- */
const UIK='closet-ui';
function saveUI(){
  try{
    const look=!sheet.hidden&&panel.querySelector('.lookpage')?openRid:'';
    const out=$('#out');let outState=null;
    if(location.hash==='#stylist'&&out.querySelector('.prod,[data-fsel],[data-fs]')){
      const keys={};out.querySelectorAll('[data-fs],[data-fsel]').forEach(b=>{const k=(b.dataset.fs||b.dataset.fsel).split(':')[0];if(foundStore[k])keys[k]=foundStore[k]});
      outState={html:out.innerHTML,keys};
    }
    const sc=document.scrollingElement||document.documentElement;
    localStorage.setItem(UIK,JSON.stringify({at:Date.now(),hash:location.hash,look,out:outState,y:sc.scrollTop,py:panel.scrollTop||sheet.scrollTop||0}));
  }catch{}
}
addEventListener('pagehide',saveUI);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveUI()});
document.addEventListener('click',e=>{if(e.target.closest('a[target=_blank],a.prod'))saveUI()},true);
function restoreUI(){
  let u;try{u=JSON.parse(localStorage.getItem(UIK)||'null')}catch{}
  if(!u||Date.now()-u.at>45*60000)return;
  localStorage.removeItem(UIK);
  // an address that names another page wins (e.g. a link straight to the fitting room)
  if(location.hash&&location.hash!==u.hash)return;
  if(u.hash&&u.hash!==location.hash){location.hash=u.hash.slice(1);route()}
  if(u.out&&u.hash==='#stylist'){Object.assign(foundStore,u.out.keys||{});$('#out').innerHTML=safeHTML(u.out.html);$('#out').querySelectorAll('.findprev img').forEach(i=>i.closest('.findprev').remove());$('#out').querySelectorAll('.cancelbtn').forEach(b=>b.remove());hydrate($('#out'))}
  if(u.look&&T.list.some(r=>r.id===u.look))openLook(u.look);
  setTimeout(()=>{(document.scrollingElement||document.documentElement).scrollTop=u.y||0;if(u.look){panel.scrollTop=u.py||0;sheet.scrollTop=u.py||0}},120);
}
route();
load().then(()=>{restoreUI();return startCloud()}).catch(err=>banner('לא הצלחתי לפתוח את האחסון בדפדפן: '+esc(err?.message||err)));
navigator.storage?.persist?.().catch(()=>{});
