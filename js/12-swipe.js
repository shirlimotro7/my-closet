'use strict';
/* Swipe your style: looks made from the closet, some with one new piece she does not own.
   Right = love, left = not for me. Every round the stylist learns her taste (a style DNA) and
   recommends what to buy, weighing the closet, the taste and how many outfits a piece unlocks.
   The taste is kept in the profile, and every stylist request takes it into account. */
const SW={deck:[],i:0,round:[],sample:false};
// item ids that slip into the stylist's text: "(id)" goes away, a bare id becomes the item's name
function noIds(t){const all=[...S.items,...(typeof SAMPLE!=='undefined'?SAMPLE:[])];
  return String(t||'').replace(/\s*[(\[]\s*([a-z0-9]{8,})\s*[)\]]/gi,(m,id)=>all.some(i=>i.id===id)||/\d/.test(id)?'':m)
    .replace(/\b[a-z0-9]{8,}\b/gi,id=>{const i=all.find(x=>x.id===id);return i?i.name:id}).replace(/\s+([.,])/g,'$1')}
// a closet that is still (almost) empty plays on a sample closet: catalog photos the app made (demo/)
const SAMPLE=[['smpshirt','shirt','חולצה מכופתרת לבנה','חולצה','לבן'],['smptop','top','חולצת ריב חומה','חולצה','חום'],['smpjeans','jeans','ג׳ינס כחול ישר','מכנסיים','כחול'],['smpskirt','skirt','חצאית מעטפת מג׳ינס','חצאית','כחול כהה'],
  ['smpdress','dress','שמלת נקודות חומה','שמלה','חום'],['smpcoat','coat','מעיל צמר אפור','מעיל','אפור'],['smpboots','boots','מגפוני קרוקו חומים','נעליים','חום'],['smpsandals','sandals','סנדלים שחורים','נעליים','שחור'],['smpmom','jeans2','ג׳ינס מום כחול כהה','מכנסיים','כחול כהה'],['smplight','jeans3','ג׳ינס ישר בהיר','מכנסיים','תכלת']]
  .map(([id,f,name,category,color])=>({id,name,category,src:`demo/${f}.jpg`,color}));
const swItems=()=>SW.sample?SAMPLE:S.items;
const swWardrobe=()=>SW.sample?SAMPLE.map(i=>[i.id,i.name,i.category,i.color,i.id==='smpdress'?'נקודות':'חלק','','',''].join(' | ')).join('\n'):wardrobeText();
const swTile=i=>i.src?`<span class="tile"><img src="${esc(i.src)}" alt="${esc(i.name)}"></span>`:tile(i);
const tasteOf=()=>P().taste||{likes:[],dislikes:[]};
// new pieces she swiped left on are never recommended again (unless she later loved a look with the same piece)
const normName=s=>String(s||'').toLowerCase().replace(/[\s"'׳״.,\-–()]+/g,' ').trim();
function rejected(){const t=P().taste;if(!t)return[];const liked=new Set(arr(t.likes).map(x=>normName(x.n)).filter(Boolean));
  return[...new Set(arr(t.dislikes).map(x=>normName(x.n)).filter(n=>n&&!liked.has(n)))]}
const isRejected=name=>{const n=normName(name);return!!n&&rejected().some(r=>r===n||(r.length>5&&(n.includes(r)||r.includes(n))))};
const rejectText=()=>{const r=arr(P().taste?.dislikes).map(x=>x.n).filter(n=>n&&isRejected(n));return r.length?`\nNEVER recommend, suggest to buy or include these pieces, or near-identical ones; she rejected the looks with them: ${[...new Set(r)].join('; ')}.`:''};
const tasteText=()=>{const t=P().taste;return(t&&t.text?`\nCLIENT TASTE (learned from her swipes): ${t.text}`:'')+rejectText()};
const swipeList=a=>arr(a).slice(0,25).map(x=>`${x.t}${x.s?` (${x.s})`:''}${x.n?` + new: ${x.n}`:''}`).join('; ')||'none yet';
const STYLE_WORDS=['minimalist','romantic','street','classic','boho','edgy','sporty','elegant','preppy','glam'];
function swipePrompt(){const t=tasteOf();
  return`You are a personal stylist running a "swipe" game to learn the client's taste.
${skill()}
${SW.sample?'Her closet is still empty, so this round uses a SAMPLE closet (not hers) only to learn her taste.\n':''}WARDROBE (id | name | category | colors | pattern | style | seasons | occasions):
${swWardrobe()||'(empty)'}
TASTE SO FAR: liked: ${swipeList(t.likes)}. Disliked: ${swipeList(t.dislikes)}.${rejectText()}
Create 8 varied outfits. About half use only wardrobe ids. The others combine wardrobe ids with exactly ONE new piece she does not own (realistic, easy to buy, flattering for her body shape). If the wardrobe is small, use more new pieces.
${t.likes.length+t.dislikes.length<8?'Vary the styles widely so her swipes reveal her taste.':'Explore around the styles she liked, keep two surprises, and avoid what she disliked.'}
style: one word from ${STYLE_WORDS.join(', ')}.
title: short and fun, in Hebrew. why: one short sentence in Hebrew.
new: null, or {"name":"Hebrew, short and specific","description":"Hebrew: color, cut, material","category":"Hebrew","color":"#hex of its main color","query":"English shopping search, starting with women/men"}.
Reply with only JSON: {"looks":[{"title":"","style":"","itemIds":[""],"new":null,"why":""}]}`}
function dnaPrompt(){const t=tasteOf();
  return`From these swipes, describe the client's style DNA and what she should buy next.
${skill()}
WARDROBE (id | name | category | colors | pattern | style | seasons | occasions):
${wardrobeText()||'(empty)'}
LIKED: ${swipeList(t.likes)}
DISLIKED: ${swipeList(t.dislikes)}${rejectText()}
dna: 2-4 styles with percentages that add up to 100; style names in Hebrew, short (e.g. "מינימליסטית", "רומנטית", "קלאסית").
summary: 2 warm sentences in Hebrew about her taste.
taste: 1-2 sentences in English for a stylist (what she loves, what to avoid).
buy: the 5 purchases that best fit her taste AND unlock the most outfits with what she already owns; prefer new pieces she liked.${S.items.length<3?' Her own closet is still (almost) empty and the swipes used a sample closet, so suggest versatile starter pieces for a capsule wardrobe in her taste, not tied to the sample items.':''} For each: name (Hebrew, specific), description (Hebrew), category (Hebrew), query (English shopping search starting with women/men), why (Hebrew: which of her items it pairs with and why it suits her).
Reply with only JSON: {"dna":[{"style":"","pct":0}],"summary":"","taste":"","buy":[{"name":"","description":"","category":"","query":"","why":""}]}`}
// a new piece has no photo yet: a drawing of its kind of garment, in its color
const SHAPES=[[/שמל|dress/i,'M38 8h24l-3 16 16 64H25l16-64z'],[/חצאי|skirt/i,'M34 22h32l14 62H20z'],[/מכנס|ג.?ינס|אוברול|pants|jeans|trouser/i,'M30 10h40l6 80H56l-6-52-6 52H24z'],
  [/מעיל|ז.?קט|קרדיגן|coat|jacket|blazer/i,'M36 10l14 8 14-8 22 12-6 22-10-4v50H30V40l-10 4-6-22z'],[/נעל|מגף|סנדל|shoe|boot|sandal|sneaker/i,'M18 52c10 0 16-14 18-22h14c2 10 8 16 22 20 10 3 12 8 12 14v6H16z'],
  [/תיק|bag/i,'M22 36h56l-4 50H26zM38 36v-8a12 12 0 0124 0v8'],[/כובע|hat/i,'M30 56c0-24 8-34 20-34s20 10 20 34zM12 62c20-10 56-10 76 0-20 6-56 6-76 0z'],
  [/.*/,'M36 12l14 8 14-8 22 14-8 18-10-4v48H32V40l-10 4-8-18z']];
const garment=(cat,name,color)=>{const d=SHAPES.find(([r])=>r.test(cat+' '+name))[1];return`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" fill="${hex(color)}" stroke="rgba(0,0,0,.25)" stroke-width="1.5" stroke-linejoin="round"/></svg>`};
const newTile=n=>`<span class="tile newtile">${garment(n.category,n.name,n.color)}<b>${esc(n.name)}</b><small>✨ חדש, לא בארון</small></span>`;
function swCard(L){return`<div class="swcard" tabindex="0" aria-label="${esc(L.title)}"><span class="swtag love">אהבתי ♥</span><span class="swtag nope">לא בשבילי</span>
  <div class="collage">${L.items.map(swTile).join('')}${L.new?newTile(L.new):''}</div>
  <h3>${esc(L.title)}</h3><p class="small">${esc(L.why)}</p></div>`}
function swShow(){
  const box=$('#swDeck');if(!box)return;
  if(SW.i>=SW.deck.length){swEnd();return}
  box.innerHTML=swCard(SW.deck[SW.i]);{const card=box.firstElementChild;const drop=()=>{if(box.firstElementChild!==card)return;box.querySelectorAll('.collage img.noimg').forEach(im=>im.closest('.tile')?.remove());if(!box.querySelector('.collage .tile')){SW.i++;swShow()}};card.addEventListener('noimg',drop);hydrate(box).then(()=>{if(box.firstElementChild!==card)return;box.querySelectorAll('.collage img.noimg').forEach(im=>im.closest('.tile').remove());if(!box.querySelector('.collage .tile')){SW.i++;swShow()}});}$('#swCount').innerHTML=`<bdi dir="ltr">${SW.i+1} / ${SW.deck.length}</bdi>`;
  const c=box.querySelector('.swcard');let x0=null,dx=0;
  c.addEventListener('pointerdown',e=>{x0=e.clientX;dx=0;c.setPointerCapture(e.pointerId);c.style.transition='none'});
  c.addEventListener('pointermove',e=>{if(x0==null)return;dx=e.clientX-x0;c.style.transform=`translateX(${dx}px) rotate(${dx/18}deg)`;c.classList.toggle('golove',dx>40);c.classList.toggle('gonope',dx<-40)});
  const up=()=>{if(x0==null)return;x0=null;c.style.transition='';if(Math.abs(dx)>90)swipe(dx>0);else{c.style.transform='';c.classList.remove('golove','gonope')}};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  c.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();swipe(e.key==='ArrowRight')}});
  c.focus({preventScroll:true});
}
async function swipe(love){
  const L=SW.deck[SW.i];if(!L)return;const c=$('#swDeck .swcard');
  if(c){c.style.transform=`translateX(${love?420:-420}px) rotate(${love?20:-20}deg)`;c.style.opacity='0'}
  const rec={t:L.title,s:L.style,n:L.new?.name||'',ids:L.items.map(i=>i.id)};
  const t=tasteOf(),key=love?'likes':'dislikes';
  S.profile={...S.profile,taste:{...t,[key]:[rec,...arr(t[key])].slice(0,60)}};
  if(love&&L.new)SW.round.push(L.new);
  dput('kv','profile',S.profile).catch(()=>{});
  SW.i++;setTimeout(swShow,220);
}
async function swEnd(){
  const box=$('#swDeck');$('#swCount').textContent='';$('#swBtns').hidden=true;
  box.innerHTML=busy('הסטייליסטית מנתחת את הטעם שלך…');
  try{const r=await askJSON(dnaPrompt(),[],{temperature:.5});
    const dna=arr(r?.dna).filter(d=>d?.style).slice(0,4).map(d=>({style:str(d.style,30),pct:Math.max(0,Math.min(100,Math.round(+d.pct||0)))}));
    const buy=arr(r?.buy).filter(b=>b?.name&&!isRejected(b.name)).slice(0,3).map(b=>({name:str(b.name,80),description:noIds(str(b.description,300)),category:str(b.category,30),query:str(b.query,150),why:noIds(str(b.why,300)),dept:/^men\b/i.test(b.query||'')?'men':'women'}));
    S.profile={...S.profile,taste:{...tasteOf(),dna,summary:noIds(str(r?.summary,500)),text:str(r?.taste,400),buy,at:Date.now()}};
    await dput('kv','profile',S.profile);track('taste_dna',{swipes:tasteOf().likes.length+tasteOf().dislikes.length});
    box.innerHTML=dnaHTML(true);renderTaste();
  }catch(err){await dput('kv','profile',S.profile).catch(()=>{});box.innerHTML=`<div class="box"><p>${esc(friendly(err))}</p></div><div class="row"><button data-swagain class="primary">עוד סבב</button></div>`}
}
function dnaHTML(inSheet){const t=P().taste;if(!t||!arr(t.dna).length)return'';
  return`<div class="dna"><h3>ה-DNA הסגנוני שלך 🧬</h3>
  ${t.dna.map(d=>`<div class="dnarow"><span>${esc(d.style)}</span><div class="freebar"><i style="width:${d.pct}%"></i></div><b dir="ltr">${d.pct}%</b></div>`).join('')}
  ${t.summary?`<p>${esc(t.summary)}</p>`:''}
  ${arr(t.buy).filter(b=>!isRejected(b.name)).length?`<h3>מה כדאי לקנות</h3>${t.buy.map((b,k)=>isRejected(b.name)?'':`<div class="missing"><b>${esc(b.name)}</b><p class="small">${esc(b.description)}</p><p class="small muted">${esc(b.why)}</p><div class="row"><button data-swshop="${k}">חיפוש בחנויות</button></div><div class="prods"></div></div>`).join('')}`:''}
  <p class="small muted">✨ הסטייליסטית תתחשב בטעם שלך בכל הלוקים ובהמלצות.</p>
  ${inSheet?'<div class="row"><button class="primary" data-swagain>עוד סבב</button><button data-close>סגירה</button></div>':''}</div>`}
function renderTaste(){const el=$('#swTaste');if(!el)return;const t=P().taste,n=t?arr(t.likes).length+arr(t.dislikes).length:0;
  el.innerHTML=(t&&arr(t.dna).length?dnaHTML(false):'')+`<div class="row"><button class="primary" data-swstart>${n?'עוד סבב סוויפים 🔥':'בואי נתחיל 🔥'}</button>${t&&n?'<button data-swreset>איפוס הטעם</button>':''}</div>`}
async function swStart(){
  if(!hasAI()){toast(friendly(new ApiErr('NO_KEY')));return}
  openSheet(`<div class="sheethead"><h2>טינדר לבגדים 🔥</h2><button data-close>סגירה</button></div>
    <p class="small muted">ימינה אם אהבת, שמאלה אם לא. חלק מהלוקים כוללים פריט חדש שאין לך, כדי שאדע גם מה כדאי לך לקנות.</p>
    <p class="small muted" id="swCount" aria-live="polite"></p><div id="swDeck" class="swdeck"></div>
    <div class="row swbtns" id="swBtns" hidden><button class="swno" data-swno aria-label="לא בשבילי">✕</button><button class="swyes primary" data-swyes aria-label="אהבתי">♥</button></div>`);
  SW.sample=S.items.length<3;
  if(SW.sample)$('#swCount').insertAdjacentHTML('beforebegin','<p class="swsample">👗 הארון שלך עוד ריק, אז נשחק על ארון לדוגמה. ככל שתוסיפי בגדים, ההמלצות יתאימו גם לארון שלך.</p>');
  $('#swDeck').innerHTML=busy('הסטייליסטית מכינה לך לוקים…');SW.deck=[];SW.i=0;SW.round=[];
  try{const r=await askJSON(swipePrompt(),[],{temperature:.8,fast:true});
    SW.deck=arr(r?.looks).map(L=>({title:str(L?.title,80),style:STYLE_WORDS.includes(L?.style)?L.style:'',why:noIds(str(L?.why,200)),
      items:arr(L?.itemIds).map(id=>swItems().find(i=>i.id===String(id))).filter(Boolean),
      new:L?.new&&L.new.name&&!isRejected(L.new.name)?{name:str(L.new.name,80),description:str(L.new.description,300),category:str(L.new.category,30),color:str(L.new.color,9),query:str(L.new.query,150)}:null}))
      .filter(L=>L.items.length||L.new);
    {const ok=SW.deck.filter(L=>L.items.filter(i=>typeof patterned==='function'&&patterned(i)).length<2);if(ok.length)SW.deck=ok}
    SW.deck=SW.deck.slice(0,8);
    if(!SW.deck.length)throw new Error('לא הצלחתי להכין לוקים. נסי שוב.');
    track('swipe_round',{cards:SW.deck.length});$('#swBtns').hidden=false;swShow();
  }catch(err){$('#swDeck').innerHTML=`<div class="box"><p>${esc(err instanceof ApiErr?friendly(err):err.message||friendly(err))}</p></div>`}
}
document.addEventListener('click',async e=>{
  if(e.target.closest('[data-swstart],[data-swagain]')){swStart();return}
  if(e.target.closest('[data-emptyswipe]')){track('empty_swipe');location.hash='stylist';setTimeout(swStart,200);return}
  if(e.target.closest('[data-swyes]')){swipe(true);return}
  if(e.target.closest('[data-swno]')){swipe(false);return}
  if(e.target.closest('[data-swreset]')){if(!confirm('לאפס את הטעם שהסטייליסטית למדה?'))return;const p={...S.profile};delete p.taste;S.profile=p;await dput('kv','profile',S.profile);renderTaste();toast('אופס');return}
  const s=e.target.closest('[data-swshop]');if(s){const b=arr(P().taste?.buy)[+s.dataset.swshop];if(!b)return;s.disabled=true;await shop(s.closest('.missing').querySelector('.prods'),b);s.disabled=false}
});
i18nLoad({'טינדר לבגדים 🔥':'Tinder for clothes 🔥','סוויפ ימינה על לוקים שאהבת ושמאלה על מה שלא. הסטייליסטית לומדת את הטעם שלך וממליצה מה לקנות.':'Swipe right on looks you love and left on the rest. The stylist learns your taste and recommends what to buy.',
'ימינה אם אהבת, שמאלה אם לא. חלק מהלוקים כוללים פריט חדש שאין לך, כדי שאדע גם מה כדאי לך לקנות.':'Right if you love it, left if not. Some looks include a new piece you don’t own, so I can learn what is worth buying.',
'אהבתי ♥':'Love ♥','לא בשבילי':'Not for me','אהבתי':'Love','✨ חדש, לא בארון':'✨ New, not in your closet',
'הסטייליסטית מכינה לך לוקים…':'The stylist is preparing looks for you…','הסטייליסטית מנתחת את הטעם שלך…':'The stylist is analyzing your taste…',
'ה-DNA הסגנוני שלך 🧬':'Your style DNA 🧬','מה כדאי לקנות':'What to buy next','חיפוש בחנויות':'Search stores',
'✨ הסטייליסטית תתחשב בטעם שלך בכל הלוקים ובהמלצות.':'✨ The stylist will take your taste into account in every look and suggestion.',
'עוד סבב':'Another round','עוד סבב סוויפים 🔥':'Another swipe round 🔥','בואי נתחיל 🔥':'Let’s start 🔥','איפוס הטעם':'Reset my taste',
'לאפס את הטעם שהסטייליסטית למדה?':'Reset the taste the stylist learned?','👗 הארון שלך עוד ריק, אז נשחק על ארון לדוגמה. ככל שתוסיפי בגדים, ההמלצות יתאימו גם לארון שלך.':'👗 Your closet is still empty, so we’ll play on a sample closet. As you add clothes, the suggestions will fit your own closet too.','אופס':'Reset','לא הצלחתי להכין לוקים. נסי שוב.':'I could not prepare looks. Please try again.'});
i18nLoad({'טינדר לבגדים 🔥':'कपड़ों का टिंडर 🔥','סוויפ ימינה על לוקים שאהבת ושמאלה על מה שלא. הסטייליסטית לומדת את הטעם שלך וממליצה מה לקנות.':'पसंद आए लुक पर दाएँ स्वाइप करें, बाकी पर बाएँ। स्टाइलिस्ट आपकी पसंद सीखती है और बताती है क्या ख़रीदें।',
'ימינה אם אהבת, שמאלה אם לא. חלק מהלוקים כוללים פריט חדש שאין לך, כדי שאדע גם מה כדאי לך לקנות.':'पसंद आए तो दाएँ, नहीं तो बाएँ। कुछ लुक में ऐसा नया कपड़ा है जो आपके पास नहीं है, ताकि मैं जान सकूँ कि क्या ख़रीदना अच्छा रहेगा।',
'אהבתי ♥':'पसंद ♥','לא בשבילי':'मेरे लिए नहीं','אהבתי':'पसंद','✨ חדש, לא בארון':'✨ नया, अलमारी में नहीं',
'הסטייליסטית מכינה לך לוקים…':'स्टाइलिस्ट आपके लिए लुक तैयार कर रही है…','הסטייליסטית מנתחת את הטעם שלך…':'स्टाइलिस्ट आपकी पसंद का विश्लेषण कर रही है…',
'ה-DNA הסגנוני שלך 🧬':'आपका स्टाइल DNA 🧬','מה כדאי לקנות':'आगे क्या ख़रीदें','חיפוש בחנויות':'स्टोर में खोजें',
'✨ הסטייליסטית תתחשב בטעם שלך בכל הלוקים ובהמלצות.':'✨ स्टाइलिस्ट हर लुक और सुझाव में आपकी पसंद का ध्यान रखेगी।',
'עוד סבב':'एक और राउंड','עוד סבב סוויפים 🔥':'स्वाइप का एक और राउंड 🔥','בואי נתחיל 🔥':'चलिए शुरू करें 🔥','איפוס הטעם':'मेरी पसंद रीसेट करें',
'לאפס את הטעם שהסטייליסטית למדה?':'स्टाइलिस्ट की सीखी पसंद रीसेट करें?','👗 הארון שלך עוד ריק, אז נשחק על ארון לדוגמה. ככל שתוסיפי בגדים, ההמלצות יתאימו גם לארון שלך.':'👗 आपकी अलमारी अभी खाली है, इसलिए हम एक सैंपल अलमारी पर खेलेंगे। जैसे-जैसे आप कपड़े जोड़ेंगी, सुझाव आपकी अपनी अलमारी के हिसाब से भी होंगे।','אופס':'रीसेट हो गया','לא הצלחתי להכין לוקים. נסי שוב.':'लुक तैयार नहीं हो सके। फिर से कोशिश करें।'},'hi');
i18nLoad({"נתוני שימוש": "Usage data", "לא לספור את השימוש שלי במכשיר הזה": "Don’t count my use on this device", "האפליקציה סופרת באופן אנונימי באילו מסכים משתמשים, כדי לשפר אותה. אף פעם לא תמונות, שמות בגדים או טקסט.": "The app counts anonymously which screens are used, to improve it. Never photos, item names or text.", "השימוש שלך במכשיר הזה לא ייספר": "Your use on this device will not be counted", "השימוש ייספר שוב, באופן אנונימי": "Your use will be counted again, anonymously", "💡 תמונה אחת של כל האאוטפיט = כמה בגדים בבת אחת": "💡 One photo of the whole outfit = several items at once", "אין עדיין בגדים? בינתיים אפשר לשחק 🔥": "No clothes yet? Meanwhile, play 🔥", "טינדר לבגדים על ארון לדוגמה: עושים סוויפ ללוקים, והסטייליסטית לומדת את הטעם שלך ואומרת מה כדאי לקנות.": "Tinder for clothes on a sample closet: swipe on looks, and the stylist learns your taste and tells you what to buy.", "לשחק בטינדר לבגדים": "Play Tinder for clothes", "חזרה לארון": "Back to closet"});
i18nLoad({"נתוני שימוש": "उपयोग डेटा", "לא לספור את השימוש שלי במכשיר הזה": "इस डिवाइस पर मेरा उपयोग न गिनें", "האפליקציה סופרת באופן אנונימי באילו מסכים משתמשים, כדי לשפר אותה. אף פעם לא תמונות, שמות בגדים או טקסט.": "ऐप बेहतर बनाने के लिए गुमनाम रूप से गिनता है कि कौन-सी स्क्रीन इस्तेमाल होती हैं। कभी फ़ोटो, कपड़ों के नाम या टेक्स्ट नहीं।", "השימוש שלך במכשיר הזה לא ייספר": "इस डिवाइस पर आपका उपयोग नहीं गिना जाएगा", "השימוש ייספר שוב, באופן אנונימי": "आपका उपयोग फिर से गुमनाम रूप से गिना जाएगा", "💡 תמונה אחת של כל האאוטפיט = כמה בגדים בבת אחת": "💡 पूरे आउटफ़िट की एक फ़ोटो = एक साथ कई कपड़े", "אין עדיין בגדים? בינתיים אפשר לשחק 🔥": "अभी कपड़े नहीं हैं? तब तक खेलिए 🔥", "טינדר לבגדים על ארון לדוגמה: עושים סוויפ ללוקים, והסטייליסטית לומדת את הטעם שלך ואומרת מה כדאי לקנות.": "सैंपल अलमारी पर कपड़ों का टिंडर: लुक पर स्वाइप करें, स्टाइलिस्ट आपकी पसंद सीखती है और बताती है क्या ख़रीदें।", "לשחק בטינדר לבגדים": "कपड़ों का टिंडर खेलें", "חזרה לארון": "अलमारी पर वापस"},'hi');
i18nLoad({"אלה הבגדים שמצאתי. מה להעלות לארון?": "These are the items I found. Which ones go into your closet?", "העלאה לארון ({0})": "Add to closet ({0})", "ביטול": "Cancel", "מצאתי {0} בגדים בתמונה.": "I found {0} items in the photo.", "לא נבחרו בגדים, ושום דבר לא נוסף לארון.": "No items were picked, so nothing was added.", "בגד": "Item"});
i18nLoad({"אלה הבגדים שמצאתי. מה להעלות לארון?": "मुझे ये कपड़े मिले। अलमारी में कौन-से जोड़ें?", "העלאה לארון ({0})": "अलमारी में जोड़ें ({0})", "ביטול": "रद्द करें", "מצאתי {0} בגדים בתמונה.": "फ़ोटो में {0} कपड़े मिले।", "לא נבחרו בגדים, ושום דבר לא נוסף לארון.": "कोई कपड़ा नहीं चुना गया, इसलिए कुछ नहीं जोड़ा गया।", "בגד": "कपड़ा"},'hi');
i18nLoad({"מצאתי בגד אחד בתמונה.": "I found one item in the photo.", "זה הבגד שמצאתי. להעלות אותו לארון?": "This is the item I found. Add it to your closet?", "רק בגד מסוים? (לא חובה)": "Only a specific item? (optional)", "ריק = כל הבגדים בתמונה": "Empty = all the items in the photo", "זיהוי הבגדים בתמונה": "Find the items in the photo"});
i18nLoad({"מצאתי בגד אחד בתמונה.": "फ़ोटो में एक कपड़ा मिला।", "זה הבגד שמצאתי. להעלות אותו לארון?": "मुझे यह कपड़ा मिला। इसे अलमारी में जोड़ें?", "רק בגד מסוים? (לא חובה)": "सिर्फ़ कोई ख़ास कपड़ा? (वैकल्पिक)", "ריק = כל הבגדים בתמונה": "खाली = फ़ोटो के सभी कपड़े", "זיהוי הבגדים בתמונה": "फ़ोटो में कपड़े पहचानें"},'hi');
i18nLoad({"זה הבגד שמצאתי. לחצי עליו כדי לבחור אותו:": "This is the item I found. Tap it to pick it:", "אלה הבגדים שמצאתי. לחצי על מה שתרצי להעלות לארון:": "These are the items I found. Tap the ones you want in your closet:", "בחירת הכול": "Select all", "הושלם: פריט אחד נוסף לארון.": "Done: one item was added to your closet."});
i18nLoad({"זה הבגד שמצאתי. לחצי עליו כדי לבחור אותו:": "मुझे यह कपड़ा मिला। चुनने के लिए उस पर टैप करें:", "אלה הבגדים שמצאתי. לחצי על מה שתרצי להעלות לארון:": "मुझे ये कपड़े मिले। जिन्हें अलमारी में जोड़ना है उन पर टैप करें:", "בחירת הכול": "सब चुनें", "הושלם: פריט אחד נוסף לארון.": "हो गया: एक कपड़ा अलमारी में जोड़ा गया।"},'hi');
i18nLoad({"לנסות בלי הרשמה ↓": "Try it without signing up ↓", "להציץ בארון בלי חשבון": "Peek at the closet without an account", "פותחים בדפדפן ומתחברים": "Open in your browser to sign in", "לוחצים על": "Tap", "(או על סמל השיתוף)": "(or the share icon)", "בפינת המסך": "in the corner of the screen", "בוחרים": "Choose", "פתיחה בספארי": "Open in Safari", "פתיחה בדפדפן": "Open in browser", "מתחברים עם Google": "Sign in with Google", "פתיחה בכרום": "Open in Chrome", "העתקת הקישור": "Copy the link", "הקישור הועתק": "Link copied", "העתיקי את הקישור:": "Copy the link:", "איך?": "How?", "האתר נפתח בתוך {0}, ו-Google לא מאפשרת להתחבר מתוך דפדפן כזה. זה לוקח 5 שניות:": "The site opened inside {0}, and Google does not allow signing in from that kind of browser. It takes 5 seconds:", "אפשר גם להעתיק את הקישור ולהדביק אותו ב{0}.": "You can also copy the link and paste it into {0}.", "💡 כדי להתחבר, פתחי את האתר בדפדפן: לוחצים על ⋯ ובוחרים \"פתיחה בדפדפן\".": "💡 To sign in, open the site in your browser: tap ⋯ and choose \"Open in browser\".", "ספארי": "Safari", "כרום": "Chrome"});
i18nLoad({"לנסות בלי הרשמה ↓": "बिना साइन अप किए आज़माएँ ↓", "להציץ בארון בלי חשבון": "बिना अकाउंट अलमारी देखें", "פותחים בדפדפן ומתחברים": "साइन इन के लिए ब्राउज़र में खोलें", "לוחצים על": "टैप करें", "(או על סמל השיתוף)": "(या शेयर आइकन)", "בפינת המסך": "स्क्रीन के कोने में", "בוחרים": "चुनें", "פתיחה בספארי": "Safari में खोलें", "פתיחה בדפדפן": "ब्राउज़र में खोलें", "מתחברים עם Google": "Google से साइन इन करें", "פתיחה בכרום": "Chrome में खोलें", "העתקת הקישור": "लिंक कॉपी करें", "הקישור הועתק": "लिंक कॉपी हो गया", "העתיקי את הקישור:": "लिंक कॉपी करें:", "איך?": "कैसे?", "האתר נפתח בתוך {0}, ו-Google לא מאפשרת להתחבר מתוך דפדפן כזה. זה לוקח 5 שניות:": "साइट {0} के अंदर खुली है, और Google ऐसे ब्राउज़र से साइन इन नहीं करने देता। इसमें 5 सेकंड लगते हैं:", "אפשר גם להעתיק את הקישור ולהדביק אותו ב{0}.": "आप लिंक कॉपी करके {0} में भी पेस्ट कर सकती हैं।", "💡 כדי להתחבר, פתחי את האתר בדפדפן: לוחצים על ⋯ ובוחרים \"פתיחה בדפדפן\".": "💡 साइन इन के लिए साइट को ब्राउज़र में खोलें: ⋯ पर टैप करें और \"ब्राउज़र में खोलें\" चुनें।", "ספארי": "Safari", "כרום": "Chrome"},'hi');
i18nLoad({"עוד רגע… לחצי שוב על ההתחברות":"One moment… tap sign in again"});
i18nLoad({"עוד רגע… לחצי שוב על ההתחברות":"एक पल… फिर से साइन इन पर टैप करें"},'hi');
i18nLoad({"בחרי מה לבשת": "Pick what you wore", "שמירה ביומן ({0})": "Save to diary ({0})", "אישור ({0})": "OK ({0})"});
i18nLoad({"בחרי מה לבשת": "चुनें आपने क्या पहना", "שמירה ביומן ({0})": "डायरी में सहेजें ({0})", "אישור ({0})": "ठीक है ({0})"},'hi');
renderTaste();
