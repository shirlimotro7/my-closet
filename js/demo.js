'use strict';
/* Try it now, no account: a sample closet (drawn items) and ready looks for three occasions,
   so a first-time visitor sees what the stylist does before signing in. Nothing is saved or sent. */
(function(){
const box=document.getElementById('demo');if(!box)return;
i18nLoad({
'נסי עכשיו, בלי הרשמה':'Try it now, no sign-up',
'זה ארון לדוגמה. בחרי לאן הולכים, והסטייליסטית תרכיב לוקים מהבגדים שבו.':'This is a sample closet. Pick where you are going, and the stylist will put together looks from its clothes.',
'הארון לדוגמה':'The sample closet',
'לאן הולכים?':'Where are you going?',
'לעבודה':'Work','לדייט':'A date','יום כיף בעיר':'A fun day in town',
'הסטייליסטית בוחרת בגדים מהארון…':'The stylist is choosing clothes from the closet…',
'רוצה את זה עם הבגדים שלך?':'Want this with your own clothes?',
'מצלמים כמה בגדים, והסטייליסטית מרכיבה לוקים מהארון האמיתי שלך, ואפילו מלבישה אותך בהם בתמונה.':'Snap a few clothes, and the stylist builds looks from your real closet, and even dresses you in them in a photo.',
'מתחילים בחינם עם Google':'Start free with Google',
'חולצה מכופתרת לבנה':'White button-up shirt','טי-שירט פסים':'Striped T-shirt','ג׳ינס כחול ישר':'Straight blue jeans','חצאית פליסה ורודה':'Pink pleated skirt','שמלת מידי ירוקה':'Green midi dress','בלייזר בז׳':'Beige blazer','סניקרס לבנות':'White sneakers','תיק כתף קאמל':'Camel shoulder bag',
'בלייזר וג׳ינס: מקצועית בלי להתאמץ':'Blazer and jeans: polished without trying',
'הבלייזר הבהיר מסדר את הלוק, והג׳ינס והסניקרס שומרים עליו נוח ליום ארוך.':'The light blazer pulls the look together, while the jeans and sneakers keep it comfortable for a long day.',
'קפלי את שרוולי הבלייזר פעם אחת: זה נראה קליל יותר.':'Roll the blazer sleeves up once: it looks more relaxed.',
'פסים וחצאית: רכה ונעימה למשרד':'Stripes and a skirt: soft and pleasant for the office',
'הפסים נותנים קצב, והוורוד מכניס צבע בלי להיות צעקני.':'The stripes add rhythm, and the pink brings in color without being loud.',
'הכניסי את החולצה לחצאית כדי להדגיש את המותן.':'Tuck the shirt into the skirt to define the waist.',
'שמלת מידי ובלייזר על הכתפיים':'Midi dress with a blazer over the shoulders',
'הירוק העמוק מחמיא לכל גוון עור, והבלייזר מוסיף שכבה לערב קריר.':'The deep green flatters every skin tone, and the blazer adds a layer for a cool evening.',
'תיק הקאמל מחבר בין הבז׳ של הבלייזר לחום של הערב.':'The camel bag links the beige blazer with the warm evening tones.',
'חולצה לבנה וחצאית ורודה':'White shirt and pink skirt',
'שילוב רומנטי ונקי: החולצה הלבנה מרגיעה את הוורוד ונותנת לו לבלוט.':'A clean, romantic pairing: the white shirt calms the pink and lets it stand out.',
'פתחי כפתור אחד יותר מהרגיל, והוסיפי עגילים בולטים.':'Undo one more button than usual, and add statement earrings.',
'פסים, ג׳ינס וסניקרס: הקלאסיקה':'Stripes, jeans and sneakers: the classic',
'לוק שאי אפשר לטעות בו: נוח להליכה ארוכה, ונראה טוב בכל תמונה.':'A look you cannot get wrong: comfortable for a long walk, and good in every photo.',
'קפלי את קצות הג׳ינס פעמיים כדי להראות את הסניקרס.':'Cuff the jeans twice to show off the sneakers.',
'שמלה עם סניקרס':'A dress with sneakers',
'השמלה נשארת נשית, והסניקרס הופכות אותה ליומיומית ונוחה.':'The dress stays feminine, and the sneakers make it casual and comfortable.',
'תיק כתף קטן משאיר את הידיים חופשיות לקפה.':'A small shoulder bag keeps your hands free for coffee.',
'טיפ:':'Tip:'
});
i18nLoad({
'נסי עכשיו, בלי הרשמה':'अभी आज़माएँ, बिना साइन अप',
'זה ארון לדוגמה. בחרי לאן הולכים, והסטייליסטית תרכיב לוקים מהבגדים שבו.':'यह एक सैंपल अलमारी है। चुनें कि आप कहाँ जा रही हैं, और स्टाइलिस्ट इसके कपड़ों से लुक बनाएगी।',
'הארון לדוגמה':'सैंपल अलमारी',
'לאן הולכים?':'कहाँ जा रही हैं?',
'לעבודה':'ऑफ़िस','לדייט':'डेट','יום כיף בעיר':'शहर में मस्ती भरा दिन',
'הסטייליסטית בוחרת בגדים מהארון…':'स्टाइलिस्ट अलमारी से कपड़े चुन रही है…',
'רוצה את זה עם הבגדים שלך?':'क्या आप यह अपने कपड़ों के साथ चाहती हैं?',
'מצלמים כמה בגדים, והסטייליסטית מרכיבה לוקים מהארון האמיתי שלך, ואפילו מלבישה אותך בהם בתמונה.':'कुछ कपड़ों की फ़ोटो लें, और स्टाइलिस्ट आपकी असली अलमारी से लुक बनाएगी, और आपको फ़ोटो में उन्हें पहनाकर भी दिखाएगी।',
'מתחילים בחינם עם Google':'Google के साथ फ़्री शुरू करें',
'חולצה מכופתרת לבנה':'सफ़ेद बटन वाली शर्ट','טי-שירט פסים':'धारीदार टी-शर्ट','ג׳ינס כחול ישר':'नीली स्ट्रेट जींस','חצאית פליסה ורודה':'गुलाबी प्लीटेड स्कर्ट','שמלת מידי ירוקה':'हरी मिडी ड्रेस','בלייזר בז׳':'बेज ब्लेज़र','סניקרס לבנות':'सफ़ेद स्नीकर्स','תיק כתף קאמל':'कैमल शोल्डर बैग',
'בלייזר וג׳ינס: מקצועית בלי להתאמץ':'ब्लेज़र और जींस: बिना मेहनत के प्रोफ़ेशनल',
'הבלייזר הבהיר מסדר את הלוק, והג׳ינס והסניקרס שומרים עליו נוח ליום ארוך.':'हल्के रंग का ब्लेज़र लुक को सँवारता है, और जींस व स्नीकर्स लंबे दिन के लिए आराम बनाए रखते हैं।',
'קפלי את שרוולי הבלייזר פעם אחת: זה נראה קליל יותר.':'ब्लेज़र की आस्तीनें एक बार मोड़ लें: यह ज़्यादा सहज लगता है।',
'פסים וחצאית: רכה ונעימה למשרד':'धारियाँ और स्कर्ट: ऑफ़िस के लिए सौम्य और प्यारा',
'הפסים נותנים קצב, והוורוד מכניס צבע בלי להיות צעקני.':'धारियाँ लय देती हैं, और गुलाबी रंग बिना भड़कीला हुए रंगत लाता है।',
'הכניסי את החולצה לחצאית כדי להדגיש את המותן.':'कमर को उभारने के लिए शर्ट को स्कर्ट में टक करें।',
'שמלת מידי ובלייזר על הכתפיים':'मिडी ड्रेस और कंधों पर ब्लेज़र',
'הירוק העמוק מחמיא לכל גוון עור, והבלייזר מוסיף שכבה לערב קריר.':'गहरा हरा हर स्किन टोन पर अच्छा लगता है, और ब्लेज़र ठंडी शाम के लिए एक लेयर जोड़ता है।',
'תיק הקאמל מחבר בין הבז׳ של הבלייזר לחום של הערב.':'कैमल बैग ब्लेज़र के बेज रंग को शाम की गर्माहट से जोड़ता है।',
'חולצה לבנה וחצאית ורודה':'सफ़ेद शर्ट और गुलाबी स्कर्ट',
'שילוב רומנטי ונקי: החולצה הלבנה מרגיעה את הוורוד ונותנת לו לבלוט.':'रोमांटिक और साफ़-सुथरा मेल: सफ़ेद शर्ट गुलाबी को संतुलित करती है और उसे उभरने देती है।',
'פתחי כפתור אחד יותר מהרגיל, והוסיפי עגילים בולטים.':'एक बटन ज़्यादा खोलें, और बड़े ईयररिंग्स पहनें।',
'פסים, ג׳ינס וסניקרס: הקלאסיקה':'धारियाँ, जींस और स्नीकर्स: क्लासिक',
'לוק שאי אפשר לטעות בו: נוח להליכה ארוכה, ונראה טוב בכל תמונה.':'ऐसा लुक जिसमें गलती नहीं हो सकती: लंबी सैर के लिए आरामदायक, और हर फ़ोटो में अच्छा।',
'קפלי את קצות הג׳ינס פעמיים כדי להראות את הסניקרס.':'स्नीकर्स दिखाने के लिए जींस के सिरे दो बार मोड़ें।',
'שמלה עם סניקרס':'स्नीकर्स के साथ ड्रेस',
'השמלה נשארת נשית, והסניקרס הופכות אותה ליומיומית ונוחה.':'ड्रेस स्त्रैण बनी रहती है, और स्नीकर्स उसे रोज़मर्रा और आरामदायक बना देते हैं।',
'תיק כתף קטן משאיר את הידיים חופשיות לקפה.':'छोटा शोल्डर बैग कॉफ़ी के लिए हाथ खाली रखता है।',
'טיפ:':'टिप:'
},'hi');
const sv=(b)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160">${b}</svg>`);
const ST='stroke-linejoin="round" stroke-linecap="round"';
const IT={
 shirt:['חולצה מכופתרת לבנה',sv(`<g ${ST} stroke="#cfc8bd" stroke-width="2"><path d="M32 30 48 22q12 8 24 0l16 8 18 30-14 8-6-10v82H34V58l-6 10-14-8z" fill="#fbfaf7"/><path d="M48 22l12 14 12-14M60 36v104" fill="none"/></g><g fill="#cfc8bd"><circle cx="60" cy="52" r="2"/><circle cx="60" cy="72" r="2"/><circle cx="60" cy="92" r="2"/><circle cx="60" cy="112" r="2"/></g>`)],
 tee:['טי-שירט פסים',sv(`<defs><clipPath id="c"><path d="M32 30 48 24q12 10 24 0l16 6 16 22-14 8-4-6v84H34V54l-4 6-14-8z"/></clipPath></defs><g clip-path="url(#c)"><rect width="120" height="160" fill="#fff"/>${[40,56,72,88,104,120].map(y=>`<rect y="${y}" width="120" height="7" fill="#3657c9"/>`).join('')}</g><path d="M32 30 48 24q12 10 24 0l16 6 16 22-14 8-4-6v84H34V54l-4 6-14-8z" fill="none" stroke="#2a3f8f" stroke-width="2" ${ST}/>`)],
 jeans:['ג׳ינס כחול ישר',sv(`<g ${ST} stroke="#1f3a6b" stroke-width="2"><path d="M36 18h48l4 132H66L60 62l-6 88H32z" fill="#4a72b8"/><path d="M36 28h48M60 28v34M40 28q2 14 12 16M80 28q-2 14-12 16" fill="none" stroke="#c9a24a"/></g>`)],
 skirt:['חצאית פליסה ורודה',sv(`<g ${ST} stroke="#c9487f" stroke-width="2"><rect x="38" y="36" width="44" height="10" rx="3" fill="#ff8fc0"/><path d="M38 46h44l20 84H18z" fill="#ffa6cf"/><path d="M48 46l-8 84M56 46l-4 84M64 46l4 84M72 46l8 84" fill="none"/></g>`)],
 dress:['שמלת מידי ירוקה',sv(`<g ${ST} stroke="#1f5e45" stroke-width="2"><path d="M46 14h4l2 20h16l2-20h4l6 28-6 28 22 80H24l22-80-6-28z" fill="#2f8a64"/><path d="M42 70h36" fill="none" stroke="#a6e3c8" stroke-width="3"/></g>`)],
 blazer:['בלייזר בז׳',sv(`<g ${ST} stroke="#9c8463" stroke-width="2"><path d="M30 28 48 20l12 36 12-36 18 8 14 92-14 2-2-52v72H32V70l-2 52-14-2z" fill="#e3cfae"/><path d="M48 20l4 50 8-14M72 20l-4 50-8-14M38 108h12M70 108h12" fill="none"/></g><g fill="#9c8463"><circle cx="60" cy="86" r="2.5"/><circle cx="60" cy="102" r="2.5"/></g>`)],
 sneak:['סניקרס לבנות',sv(`<g ${ST} stroke="#b9b3aa" stroke-width="2"><path d="M14 112q0-26 20-32l22-6q14 18 40 22 16 2 14 16v8H14z" fill="#fff"/><path d="M14 112h96v10H14z" fill="#ece8e1"/><path d="M40 82l8 10M48 79l8 10M56 77l8 10" fill="none"/></g><path d="M70 98q12 6 26 6" fill="none" stroke="#ff5fa8" stroke-width="3" ${ST}/>`)],
 bag:['תיק כתף קאמל',sv(`<g ${ST} stroke="#8a5a2b" stroke-width="2.5"><path d="M40 62q20-46 40 0" fill="none"/><rect x="24" y="60" width="72" height="66" rx="12" fill="#c98a4b"/><path d="M24 74q36 26 72 0" fill="#b57839"/></g><circle cx="60" cy="88" r="4" fill="#f3d27a" stroke="#8a5a2b" stroke-width="1.5"/>`)]
};
const LOOKS={
 'לעבודה':[['בלייזר וג׳ינס: מקצועית בלי להתאמץ',['blazer','shirt','jeans','sneak','bag'],'הבלייזר הבהיר מסדר את הלוק, והג׳ינס והסניקרס שומרים עליו נוח ליום ארוך.','קפלי את שרוולי הבלייזר פעם אחת: זה נראה קליל יותר.'],
          ['פסים וחצאית: רכה ונעימה למשרד',['tee','skirt','sneak'],'הפסים נותנים קצב, והוורוד מכניס צבע בלי להיות צעקני.','הכניסי את החולצה לחצאית כדי להדגיש את המותן.']],
 'לדייט':[['שמלת מידי ובלייזר על הכתפיים',['dress','blazer','bag'],'הירוק העמוק מחמיא לכל גוון עור, והבלייזר מוסיף שכבה לערב קריר.','תיק הקאמל מחבר בין הבז׳ של הבלייזר לחום של הערב.'],
          ['חולצה לבנה וחצאית ורודה',['shirt','skirt','bag'],'שילוב רומנטי ונקי: החולצה הלבנה מרגיעה את הוורוד ונותנת לו לבלוט.','פתחי כפתור אחד יותר מהרגיל, והוסיפי עגילים בולטים.']],
 'יום כיף בעיר':[['פסים, ג׳ינס וסניקרס: הקלאסיקה',['tee','jeans','sneak','bag'],'לוק שאי אפשר לטעות בו: נוח להליכה ארוכה, ונראה טוב בכל תמונה.','קפלי את קצות הג׳ינס פעמיים כדי להראות את הסניקרס.'],
          ['שמלה עם סניקרס',['dress','sneak','bag'],'השמלה נשארת נשית, והסניקרס הופכות אותה ליומיומית ונוחה.','תיק כתף קטן משאיר את הידיים חופשיות לקפה.']]
};
const e=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const T=s=>typeof tr==='function'?tr(s):s;
const tl=k=>`<span class="tile"><img src="${IT[k][1]}" alt="${e(T(IT[k][0]))}"></span>`;
box.innerHTML=`<h3 class="htitle">נסי עכשיו, בלי הרשמה</h3>
<div class="demo box"><p class="muted">זה ארון לדוגמה. בחרי לאן הולכים, והסטייליסטית תרכיב לוקים מהבגדים שבו.</p>
<details class="demoset"><summary class="small">הארון לדוגמה</summary><div class="demogrid">${Object.keys(IT).map(k=>`<div>${tl(k)}<small>${e(IT[k][0])}</small></div>`).join('')}</div></details>
<p><b>לאן הולכים?</b></p><div class="row demochips">${Object.keys(LOOKS).map(o=>`<button class="chip" data-demo-occ="${e(o)}" aria-pressed="false">${e(o)}</button>`).join('')}</div>
<div id="demoOut" aria-live="polite"></div></div>`;
let timer;
box.addEventListener('click',ev=>{const b=ev.target.closest('[data-demo-occ]');if(!b)return;
  box.querySelectorAll('[data-demo-occ]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  const o=b.dataset.demoOcc,out=box.querySelector('#demoOut');clearTimeout(timer);
  if(window.track)track('demo_try',{occasion:Object.keys(LOOKS).indexOf(o)});
  out.innerHTML=`<div class="demowait"><p class="st">הסטייליסטית בוחרת בגדים מהארון…</p><div class="bar"><i></i></div></div>`;
  timer=setTimeout(()=>{out.innerHTML=LOOKS[o].map(([t,ks,why,tip])=>`<article class="look"><div class="collage">${ks.map(tl).join('')}</div><div class="lookbody"><h3>${e(t)}</h3><p>${e(why)}</p><p class="tip">${e(tip)}</p><p class="small muted">${e(ks.map(k=>T(IT[k][0])).join(' · '))}</p></div></article>`).join('')
    +`<div class="hero end democta"><h3>רוצה את זה עם הבגדים שלך?</h3><p>מצלמים כמה בגדים, והסטייליסטית מרכיבה לוקים מהארון האמיתי שלך, ואפילו מלבישה אותך בהם בתמונה.</p><div class="row cta"><button class="primary gbtn big" data-login>מתחילים בחינם עם Google</button></div></div>`},900)});
// from the empty closet or the stylist: open the demo
document.addEventListener('click',ev=>{if(!ev.target.closest('[data-demo]'))return;ev.preventDefault();location.hash='home';setTimeout(()=>box.scrollIntoView({behavior:'smooth',block:'start'}),60)});
})();
