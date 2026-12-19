'use strict';
/* Start-up: read storage, render, connect the account. */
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
