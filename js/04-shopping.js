'use strict';
/* Look cards, shopping list and online product search. */
/* ======================= looks rendering ======================= */
const looksStore={};
// a look with two patterned pieces (stripes with stripes, a print with another print) is never shown, if there is any other option
const PLAIN=/^\s*$|חלק|אחיד|solid|plain|none|ללא/i,PAT_NAME=/פסים|משבצ|פרחונ|נקוד|מנומר|הדפס|דוגמ|striped|stripes|check|plaid|floral|dots|print|leopard|zebra/i;
const patterned=i=>!PLAIN.test(i.pattern||'')||PAT_NAME.test(i.name||'');
function clashFree(looks){const ok=looks.filter(L=>L.items.filter(patterned).length<2);return ok.length?ok:looks}
function cleanLooksRaw(r){return arr(r?.looks).map(L=>({title:str(L?.title,80),why:str(L?.why,400),tip:str(L?.tip,300),items:arr(L?.itemIds).map(id=>S.items.find(i=>i.id===String(id))).filter(Boolean),missing:L?.missing&&L.missing.name?{name:str(L.missing.name),description:str(L.missing.description,300),category:str(L.missing.category,30)}:null})).filter(L=>L.items.length)}
function cleanLooks(r){return clashFree(cleanLooksRaw(r))}
function looksHTML(key,looks){
  looksStore[key]=looks;if(looks.length)rememberLooks(looks);
  if(looks.length&&!localStorage.getItem('lookli-first-look')){localStorage.setItem('lookli-first-look','1');track('first_look',{items:S.items.length,from:key.replace(/\d+$/,'')});setTimeout(renderFirst,0)}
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
  if(m)path=(m[1]||'/').replace(/[#;\s]/g,encodeURIComponent);else if(title)path='/s?k='+encodeURIComponent(title).replace(/%20/g,'+');else return'';
  return ANDROID?`intent://www.amazon.com${path}#Intent;scheme=https;package=com.amazon.mShop.android.shopping;S.browser_fallback_url=${encodeURIComponent('https://www.amazon.com'+path)};end`:'com.amazon.mobile.shopping.web://www.amazon.com'+path}
const isAmzCard=a=>{if(AMZHOST.test(a.href)||/^https:\/\/(a\.co|amzn\.to|amzn\.eu)\//i.test(a.href))return true;try{return/amazon|אמזון/i.test(JSON.parse(a.dataset.w||'{}').store||'')}catch{return false}};
// a product link from the AI can be wrong (page not found): offer the same product through a search limited to that store's site
const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return''}};
const siteSearch=(u,title,store)=>{const h=hostOf(u);return'https://www.google.com/search?q='+encodeURIComponent(h&&!/google\./.test(h)?`site:${h} ${title||''}`:[title,store].filter(Boolean).join(' '))};
const canSite=u=>/^https:\/\//.test(u||'')&&!/google\.com\/search|amazon\./i.test(u);
const storeSearch=(u,title,store)=>/zara\.com/i.test(u)||/zara|זארה/i.test(store||'')?'https://www.zara.com/il/he/search?searchTerm='+encodeURIComponent(title||''):siteSearch(u,title,store);
const normU=u=>String(u||'').replace(/[?#].*$/,'').replace(/\/$/,'');
// Gemini opens the links (url_context tool) and reports which are not live product pages
async function badLinks(urls,signal){
  const bad=new Set(),good=new Set();
  for(let i=0;i<urls.length;i+=20){const part=urls.slice(i,i+20);
    let r;try{r=await askJSON(`Open each of these URLs and say whether it is a live product page that sells the item (not "page not found", 404, an error, a home page, an empty search or a removed / sold-out product).
${part.map((u,k)=>(k+1)+'. '+u).join('\n')}
Reply with only JSON: {"pages":[{"url":"","ok":true}]}`,[],{tools:[{url_context:{}}],fast:true,signal})}catch{continue}
    for(const m of arr(r?.__urls))if(!m.ok&&m.url)bad.add(normU(m.url));
    for(const g of arr(r?.pages))if(g&&g.ok===false&&g.url)bad.add(normU(g.url));
    // confirmed live: the page was opened and judged a product page
    const opened=new Set(arr(r?.__urls).filter(m=>m.ok).map(m=>normU(m.url)));
    for(const g of arr(r?.pages))if(g&&g.ok===true&&g.url&&(opened.has(normU(g.url))||!arr(r?.__urls).length))good.add(normU(g.url));}
  bad.good=good;return bad;
}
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
$('#wishCheck').onclick=async e=>{const b=e.currentTarget;if(!hasAI()){toast(friendly(new ApiErr('NO_KEY')));return}
  const list=WL.filter(w=>canSite(w.url));if(!list.length){toast('אין קישורים לבדוק');return}
  b.disabled=true;const t0=b.textContent;b.textContent='בודקת…';
  try{const bad=await badLinks(list.map(w=>w.url));let n=0;
    for(const w of list)if(bad.has(normU(w.url))){w.url=storeSearch(w.url,w.title,w.store);n++}
    if(n){await dput('kv','wishlist',WL);renderWish()}
    toast(n?`${n} קישורים לא עבדו והוחלפו בחיפוש באתר החנות`:'כל הקישורים עובדים')}
  finally{b.disabled=false;b.textContent=t0}};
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
  box.innerHTML=list.length?list.map(w=>`<div class="witem"><a class="wimg" aria-label="${esc(w.title)}" href="${esc(httpsOnly(w.url)||'#')}" target="_blank" rel="noopener noreferrer">${w.image?`<img src="${esc(httpsOnly(w.image))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</a><div class="wtxt"><b>${w.region==='intl'?'<i class="reg">חו״ל</i>':'<i class="reg il">ישראל</i>'}${esc(w.title)}</b><span>${esc([w.store,w.price].filter(Boolean).join(' · '))}</span>${lookOfWish(w)?`<button class="forlook" data-topen="${esc(lookOfWish(w).id)}"><img data-blob="${esc(lookOfWish(w).img)}" alt="">ללוק: ${esc(lookOfWish(w).cat||'לוק')}</button>`:''}<div class="row">${w.url?`<a class="btn primary" href="${esc(httpsOnly(w.url)||'#')}" target="_blank" rel="noopener noreferrer">לקנייה</a>`:''}${canSite(w.url)?`<a class="btn" href="${esc(siteSearch(w.url,w.title,w.store))}" target="_blank" rel="noopener noreferrer" title="אם הקישור מוביל לדף שלא נמצא">חיפוש באתר ${esc(hostOf(w.url))}</a>`:''}${MOBILE&&amzAppUrl(w.url,/amazon|אמזון/i.test(w.store||'')?w.title:'')?`<a class="btn" href="${esc(amzAppUrl(w.url,/amazon|אמזון/i.test(w.store||'')?w.title:''))}">באפליקציית אמזון</a>`:''}<button class="danger" data-wdel="${esc(w.id)}">מחיקה</button></div></div></div>`).join('')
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
  const INTL=LANG!=='he'?`popular online stores (not Amazon: it is searched separately), such as Zara, H&M, Mango, ASOS, Shein, Nordstrom, Zalando, Revolve or Net-a-Porter. Prefer each store's international or US site.`:`international online stores (not Amazon: it is searched separately) that ship to Israel and have NO Israeli store or website, such as ASOS, Shein, Revolve, Nordstrom, Zalando or Net-a-Porter.
NEVER include brands that sell in Israel (Zara, H&M, Mango, Pull&Bear, Bershka, Stradivarius, Massimo Dutti, Castro, Fox, Terminal X, Renuar, Golf, American Eagle, Adidas, Nike): those belong to the Israel search, not abroad.`;
  const ilBox=target.querySelector('.pil');
  const mkEl=box=>{const el=document.createElement('div');el.className='ilp';box.append(el);return el};
  const parts=[
    {zara:true,region:'il',quiet:true,el:mkEl(ilBox.querySelector('.ilres')),prompt:base+`Search ONLY Zara Israel. Search Google with "site:zara.com/il ${term}" (also try the Hebrew name of the item). Zara Israel product pages look like https://www.zara.com/il/he/...-p01234567.html or https://www.zara.com/il/en/...-p01234567.html: use those links. Only the ONE best match. `+ILRULES+tail},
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
  const card=(p,region)=>`<a class="prod${/zara\.com\/il\/[a-z]{2}\/(?!search)/i.test(p.url||'')?' zpend':''}" href="${esc(httpsOnly(p.url))}" target="_blank" rel="noopener noreferrer" data-page="${/google\.com\/search/.test(p.url)?'':esc(httpsOnly(p.url))}" data-w="${esc(JSON.stringify({title:str(p.title,120),store:str(p.store,40),price:str(p.price,30),url:httpsOnly(p.url),region}))}">${PX}<span class="pimg">${httpsOnly(p.image)?`<img src="${esc(httpsOnly(p.image))}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}</span><span class="ptxt"><b>${region==='intl'?'<i class="reg">חו״ל</i>':'<i class="reg il">ישראל</i>'}${esc(str(p.title,120))}</b><span>${esc([p.store,p.price].filter(Boolean).join(' · '))}</span><small>${p.color?esc('צבע: '+str(p.color,30)+' · '):''}${esc(str(p.why,200))}</small>${WB}</span></a>`;
  const ZARA=`<a class="prod amz zcard" href="${esc('https://www.zara.com/il/he/search?searchTerm='+encodeURIComponent(q.name))}" target="_blank" rel="noopener noreferrer"><span class="pimg amzlogo zlogo">ZARA</span><span class="ptxt"><b><i class="reg il">ישראל</i>כל התוצאות בזארה</b><span>${esc(q.name)}</span><small>פותח את החיפוש באתר זארה ישראל.</small></span></a>`;
  const AMZ=`<a class="prod amz" href="${esc(AMZURL)}" target="_blank" rel="noopener noreferrer"><span class="pimg amzlogo">amazon</span><span class="ptxt"><b><i class="reg">חו״ל</i>כל הדגמים באמזון</b><span>${esc(term)}</span><small>פותח את החיפוש באמזון עם המילים והצבע המדויקים. כדאי לבחור למעלה "Deliver to: Israel" כדי לראות מה נשלח לארץ.</small></span></a>`;
  // Gemini opens every product link (url_context); a link that is not a live product page becomes a search on that store's site
  // one Zara result only: a confirmed Zara product replaces the "all results at Zara" card
  const oneZara=()=>{const hasProd=[...target.querySelectorAll('a.prod[data-w]:not(.zpend)')].some(a=>/zara\.com/i.test(a.getAttribute('href')||''));if(hasProd)target.querySelectorAll('.zcard').forEach(z=>z.remove())};
  const verifyLinks=async(el,signal)=>{
    const cards=[...el.querySelectorAll('a.prod[data-w]:not(.amz)')].filter(a=>{try{return canSite(JSON.parse(a.dataset.w).url)}catch{return false}});
    if(!cards.length)return;
    const bad=await badLinks(cards.map(a=>JSON.parse(a.dataset.w).url),signal);
    if(signal?.aborted)return;
    for(const a of cards){let w;try{w=JSON.parse(a.dataset.w)}catch{continue}
      // Zara product pages can't be trusted unless the check really opened them: otherwise only the Zara search card stays
      if(a.classList.contains('zpend')){if(bad.good.has(normU(w.url)))a.classList.remove('zpend');else a.remove();continue}
      if(!bad.has(normU(w.url)))continue;
      const nu=storeSearch(w.url,w.title,w.store);w.url=nu;a.dataset.w=JSON.stringify(w);a.href=nu;a.dataset.page='';
      a.querySelector('.psite')?.remove();
      if(!a.querySelector('.pfixed'))a.querySelector('.ptxt')?.insertAdjacentHTML('beforeend','<small class="pfixed muted">דף המוצר לא נמצא, הקישור פותח חיפוש שלו באתר החנות.</small>');}
    oneZara();keepFind(el.closest('.tfound'));
  };
  const errs=[];let got=0;const seen=new Set(),perStore={};
  const storeKey=p=>/zara|זארה/i.test((p.store||'')+' '+(p.url||''))?'zara':String(p.store||'').trim().toLowerCase();
  const capStore=p=>{const k=storeKey(p),n=perStore[k]||0,max=k==='zara'?1:3;if(n>=max)return false;perStore[k]=n+1;return true};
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
      const ps=arr(r?.products).filter(p=>p&&(p.title||p.url)&&p.same_color!==false&&String(p.same_color)!=='false'&&!AR.test((p.title||'')+(p.store||''))&&!(x.region==='intl'&&(IL_BRANDS.test(p.store||'')||IL_BRANDS.test(((p.url||'').match(/^https?:\/\/([^/]+)/i)||[])[1]||'')))&&!/^out/i.test(p.stock||'')&&!/sold ?out|out of stock|אזל/i.test((p.title||'')+' '+(p.why||'')+' '+(p.price||''))).map(p=>({...p,title:p.title||p.store||'מוצר',url:fixUrl(p.url,p)})).map(p=>x.region==='il'?{...p,url:toIL(p),price:ilPrice(p.price)}:p).filter((p,i,a)=>a.slice(0,i).filter(o=>(o.store||'').trim().toLowerCase()===(p.store||'').trim().toLowerCase()).length<3).slice(0,8).filter(p=>{const k=p.url.replace(/[?#].*$/,'');if(seen.has(k))return false;seen.add(k);return true}).filter(capStore);
      const src=x.amazon||x.quiet?[]:arr(r.__sources).filter(x=>!AR.test(x.title||'')).slice(0,4);got+=ps.length;
      x.el.innerHTML=ps.length?ps.map(p=>card(p,x.region)).join(''):src.map(s=>`<a class="prod" href="${esc(httpsOnly(s.url))}" target="_blank" rel="noopener noreferrer">${PX}<span class="ptxt"><b>${esc(str(s.title,80))}</b><small>דף שנמצא בחיפוש</small></span></a>`).join('');
      got+=ps.length?0:src.length;
      if(x.zara){x.el.insertAdjacentHTML('beforeend',ZARA);oneZara()}
      else if(x.quiet&&!ps.length)x.el.remove();
      if(!ps.length&&!src.length&&!x.amazon&&!x.quiet)x.el.innerHTML=`<p class="small muted">${x.amazon?'באמזון':x.region==='intl'?'בחנויות בחו״ל':'בארץ'}: ${raw?`נמצאו ${raw} מוצרים אבל הם לא התאימו (צבע, מחלקה, מלאי או אתר), אז הסתרתי אותם.`:'לא נמצאו מוצרים מתאימים.'}</p>`;
      if(x.amazon)x.el.insertAdjacentHTML('beforeend',AMZ);
      prodImages(x.el);if(!x.amazon)verifyLinks(x.el,c.signal);
    }catch(err){errs.push(err);if(x.zara&&!c.signal.aborted)x.el.innerHTML=ZARA;else if(x.quiet)x.el.remove();else x.el.innerHTML=c.signal.aborted?'':x.amazon?AMZ:`<p class="small muted">${x.region==='intl'?'החיפוש בחו״ל':'החיפוש בארץ'} לא הצליח: ${esc(friendly(err))}</p>`}
    tick&&tick(x);
    if(!c.signal.aborted)keepFind(target.closest('.tfound'));
  }));
  // stage 1 shows the 3 closest from Israel and the 3 closest from abroad; the rest wait behind "more"
  const cap=(boxes,n)=>{let k=0;boxes.forEach(b=>b&&b.querySelectorAll('.prod:not(.amz)').forEach(a=>{a.classList.toggle('xhide',k++>=n)}))};
  let ilDone=0;
  // outside Israel there is no Israeli search: only Amazon and stores worldwide
  if(LANG!=='he'){ilBox.remove();parts.splice(0,parts.length,...parts.filter(x=>x.region!=='il'))}
  await run(parts,cx,x=>{if(x.region==='il'){ilDone++;if(ilDone>=2)ilBox.querySelector('.ilwait')?.remove();cap([ilBox],3)}else cap([target.querySelector('.pamz'),target.querySelector('.pintl')],3)});
  cx.done();
  const pm=target.querySelector('.pmore');
  if(!cx.signal.aborted&&pm){const hidden=target.querySelectorAll('.xhide').length;
    pm.innerHTML=`<button class="moreres" data-more>עוד תוצאות מהארץ ומחו״ל${hidden?` (${hidden} מוכנות + חיפוש בכל החנויות)`:' (חיפוש בכל החנויות)'}</button>`;
    target._more=async()=>{target.querySelectorAll('.xhide').forEach(a=>a.classList.remove('xhide'));
      const c2=cancelable();pm.innerHTML=c2.btn+`<div class="ilwait">${wait(LANG!=='he'?'Searching more stores…':'מחפשת בכל החנויות בארץ ובעוד חנויות בחו״ל…')}</div><div class="ilres"></div>`;
      const list=moreParts(pm.querySelector('.ilres')).filter(x=>LANG==='he'||x.region!=='il');let n=0;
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
