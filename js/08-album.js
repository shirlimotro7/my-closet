'use strict';
/* Looks album and the look page. */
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
  return it.length?`<div class="wishlist">${it.map(w=>`<div class="witem"><a class="wimg" aria-label="${esc(w.title)}" href="${esc(httpsOnly(w.url)||'#')}" target="_blank" rel="noopener noreferrer">${w.image?`<img src="${esc(httpsOnly(w.image))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</a><div class="wtxt"><b>${esc(w.title)}</b><span>${esc([w.store,w.price].filter(Boolean).join(' · '))}</span><div class="row">${w.url?`<a class="btn primary" href="${esc(httpsOnly(w.url)||'#')}" target="_blank" rel="noopener noreferrer">לקנייה</a>`:''}${canSite(w.url)?`<a class="btn" href="${esc(siteSearch(w.url,w.title,w.store))}" target="_blank" rel="noopener noreferrer" title="אם הקישור מוביל לדף שלא נמצא">חיפוש באתר ${esc(hostOf(w.url))}</a>`:''}${MOBILE&&amzAppUrl(w.url,/amazon|אמזון/i.test(w.store||'')?w.title:'')?`<a class="btn" href="${esc(amzAppUrl(w.url,/amazon|אמזון/i.test(w.store||'')?w.title:''))}">באפליקציית אמזון</a>`:''}<button class="danger" data-wdel="${esc(w.id)}">הסרה</button></div></div></div>`).join('')}</div>${sumText(it)?`<p><b>סה״כ ללוק: ${esc(sumText(it))}</b></p>`:''}`
    :`<p class="muted small">${r.look?'עוד לא שמרת פריטים ללוק הזה. בחיפוש למטה לוחצים "♡ לרשימת הקניות" ליד פריט, והוא יופיע כאן.':'עוד לא שמרת פריטים ללוק הזה.'}</p>`}
async function openLook(rid,fresh){
  const r=T.list.find(x=>x.id===rid);if(!r)return;openRid=rid;
  const ref=r.look?`<figure><img data-blob="${esc(r.look)}" alt=""><figcaption>הרפרנס</figcaption></figure>`:(arr(r.itemIds).length?`<figure class="lpitems">${arr(r.itemIds).map(id=>S.items.find(i=>i.id===id)).filter(Boolean).map(it=>tile(it)).join('')}<figcaption>מהארון</figcaption></figure>`:'');
  openSheet(`<div class="sheethead"><h2>${fresh?'המדידה מוכנה ✨':esc(r.cat||'לוק')}</h2><button data-close>סגירה</button></div>
  <div class="lookpage" data-rid="${esc(r.id)}">
   <div class="lpimgs"><figure class="main"><img data-blob="${esc(r.img)}" alt=""><figcaption>${esc(lookLabel(r))}</figcaption></figure>${ref}</div>
   <div class="lpfind"><h3>🔍 מציאת הפריטים ברשת</h3><p class="small muted">מזהה את הבגדים ${r.look?'בתמונת הרפרנס':'בלוק'}, ואת בוחרת אילו לחפש.</p><div class="row"><button class="primary" data-tfind="${esc(r.id)}">${T.finds[r.id]?'בחירת פריטים מחדש':'מציאת הפריטים ברשת'}</button><button data-tlens="${esc(r.id)}">חיפוש לפי תמונה</button></div><div class="tfound" data-rid="${esc(r.id)}">${T.finds[r.id]&&safeHTML(T.finds[r.id].html)||''}</div></div>
   <h3 class="small">קטגוריה</h3><div class="chips wrapchips" data-lc>${chipsCat(r)}</div>
   <h3 class="small">עונות</h3><div class="chips wrapchips">${chipsSeason(r)}</div>
   <h3 class="small">תגיות</h3><div class="chips wrapchips" data-ltags>${tagsHTML(r)}</div>
   <div class="row tagadd"><input data-ltaginput placeholder="תגית חדשה, למשל: שמלה שחורה" enterkeyhint="done" maxlength="30"><button data-ltagadd>הוספה</button></div>
   <h3 class="small">מידע</h3><textarea data-linfo rows="3" maxlength="600" placeholder="למשל: לחתונה של נועה, עם העקבים השחורים והתיק הקטן">${esc(r.info||'')}</textarea>
   <div class="savebar"><button class="primary wide" data-tsaveconfirm="${esc(r.id)}">${isSaved(r)?'שמירה':'שמירה לאלבום'}</button></div>
   <h3>הפריטים שלי ללוק הזה</h3><div data-litems>${lookItemsHTML(r)}</div>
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
