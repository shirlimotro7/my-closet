'use strict';
/* Try it now, no account: a sample closet (drawn items) and ready looks for three occasions,
   so a first-time visitor sees what the stylist does before signing in. Nothing is saved or sent. */
(function(){
const box=document.getElementById('demo');if(!box)return;
i18nLoad({
"נסי עכשיו, בלי הרשמה": "Try it now, no sign-up",
"זה ארון לדוגמה, בצילומי קטלוג שלוקלי הכינה. בחרי לאן הולכים, והסטייליסטית תרכיב לוקים מהבגדים שבו.": "This is a sample closet, in catalog photos Lookli made. Pick where you are going, and the stylist will put together looks from its clothes.",
"הארון לדוגמה": "The sample closet",
"לאן הולכים?": "Where are you going?",
"לעבודה": "Work",
"לדייט": "A date",
"יום כיף בעיר": "A fun day in town",
"הסטייליסטית בוחרת בגדים מהארון…": "The stylist is choosing clothes from the closet…",
"רוצה את זה עם הבגדים שלך?": "Want this with your own clothes?",
"מצלמים כמה בגדים, והסטייליסטית מרכיבה לוקים מהארון האמיתי שלך, ואפילו מלבישה אותך בהם בתמונה.": "Snap a few clothes, and the stylist builds looks from your real closet, and even dresses you in them in a photo.",
"מתחילים בחינם עם Google": "Start free with Google",
"חולצה מכופתרת לבנה": "White button-up shirt",
"חולצת ריב חומה": "Brown ribbed top",
"ג׳ינס כחול ישר": "Straight blue jeans",
"מעיל צמר אפור": "Grey wool coat",
"מגפוני קרוקו חומים": "Brown croc ankle boots",
"סנדלים שחורים": "Black sandals",
"מעיל אפור על חולצה לבנה": "A grey coat over a white shirt",
"הלבן והאפור נותנים מראה נקי ומקצועי, והג׳ינס שומר על הלוק נוח ליום ארוך.": "White and grey give a clean, professional look, while the jeans keep it comfortable for a long day.",
"הכניסי את החולצה לג׳ינס רק מלפנים: זה מסדר את הקו בלי להיראות נוקשה.": "Tuck the shirt into the jeans at the front only: it neatens the line without looking stiff.",
"חולצה לבנה וסנדלים: קליל לימים חמים": "White shirt and sandals: easy for warm days",
"אותה חולצה, בלי המעיל: עם סנדלים היא הופכת לקיצית ומשוחררת, ועדיין מתאימה למשרד.": "The same shirt without the coat: with sandals it turns summery and relaxed, and still fits the office.",
"קפלי את השרוולים עד מתחת למרפק.": "Roll the sleeves to just below the elbow.",
"חום על חום, עם ג׳ינס": "Brown on brown, with jeans",
"החולצה והמגפונים באותו גוון יוצרים קו ארוך ומחמיא, והג׳ינס הכחול מאזן אותם.": "The top and boots in the same shade make a long, flattering line, and the blue jeans balance them.",
"עגילי זהב קטנים ישדרגו את הלוק לערב.": "Small gold earrings will lift the look for the evening.",
"עם המעיל, לערב קר": "With the coat, for a cold evening",
"המעיל האפור על החום נראה אלגנטי ושקט, ומתאים למסעדה טובה.": "The grey coat over brown looks elegant and calm, and suits a good restaurant.",
"השאירי את המעיל פתוח כדי שהחולצה תיראה.": "Leave the coat open so the top shows.",
"חולצה פתוחה, ג׳ינס וסנדלים": "An open shirt, jeans and sandals",
"נוח להליכה ארוכה בעיר, ונראה טוב בכל תמונה.": "Comfortable for a long walk in town, and good in every photo.",
"קפלי את קצות הג׳ינס פעם אחת כדי להראות את הסנדלים.": "Cuff the jeans once to show off the sandals.",
"ריב חום ומגפונים: יום סתיו בעיר": "Brown rib and boots: an autumn day in town",
"שילוב חמים ונוח לבוקר קריר, שעובר בקלות מקפה לסיבוב בחנויות.": "A warm, comfy pairing for a cool morning that moves easily from coffee to shopping.",
"הוסיפי תיק כתף קטן כדי שהידיים יישארו חופשיות.": "Add a small shoulder bag to keep your hands free."
});
i18nLoad({
"נסי עכשיו, בלי הרשמה": "अभी आज़माएँ, बिना साइन अप",
"זה ארון לדוגמה, בצילומי קטלוג שלוקלי הכינה. בחרי לאן הולכים, והסטייליסטית תרכיב לוקים מהבגדים שבו.": "यह एक सैंपल अलमारी है, Lookli की बनाई कैटलॉग फ़ोटो में। चुनें कि आप कहाँ जा रही हैं, और स्टाइलिस्ट इसके कपड़ों से लुक बनाएगी।",
"הארון לדוגמה": "सैंपल अलमारी",
"לאן הולכים?": "कहाँ जा रही हैं?",
"לעבודה": "ऑफ़िस",
"לדייט": "डेट",
"יום כיף בעיר": "शहर में मस्ती भरा दिन",
"הסטייליסטית בוחרת בגדים מהארון…": "स्टाइलिस्ट अलमारी से कपड़े चुन रही है…",
"רוצה את זה עם הבגדים שלך?": "क्या आप यह अपने कपड़ों के साथ चाहती हैं?",
"מצלמים כמה בגדים, והסטייליסטית מרכיבה לוקים מהארון האמיתי שלך, ואפילו מלבישה אותך בהם בתמונה.": "कुछ कपड़ों की फ़ोटो लें, और स्टाइलिस्ट आपकी असली अलमारी से लुक बनाएगी, और आपको फ़ोटो में उन्हें पहनाकर भी दिखाएगी।",
"מתחילים בחינם עם Google": "Google के साथ फ़्री शुरू करें",
"חולצה מכופתרת לבנה": "सफ़ेद बटन वाली शर्ट",
"חולצת ריב חומה": "भूरा रिब्ड टॉप",
"ג׳ינס כחול ישר": "नीली स्ट्रेट जींस",
"מעיל צמר אפור": "ग्रे ऊनी कोट",
"מגפוני קרוקו חומים": "भूरे क्रोक एंकल बूट्स",
"סנדלים שחורים": "काली सैंडल",
"מעיל אפור על חולצה לבנה": "सफ़ेद शर्ट पर ग्रे कोट",
"הלבן והאפור נותנים מראה נקי ומקצועי, והג׳ינס שומר על הלוק נוח ליום ארוך.": "सफ़ेद और ग्रे साफ़ और प्रोफ़ेशनल लुक देते हैं, और जींस लंबे दिन के लिए आराम बनाए रखती है।",
"הכניסי את החולצה לג׳ינס רק מלפנים: זה מסדר את הקו בלי להיראות נוקשה.": "शर्ट को सिर्फ़ आगे से जींस में टक करें: लुक सधा हुआ लगेगा, सख़्त नहीं।",
"חולצה לבנה וסנדלים: קליל לימים חמים": "सफ़ेद शर्ट और सैंडल: गर्म दिनों के लिए हल्का",
"אותה חולצה, בלי המעיל: עם סנדלים היא הופכת לקיצית ומשוחררת, ועדיין מתאימה למשרד.": "वही शर्ट, बिना कोट के: सैंडल के साथ यह गर्मियों वाली और सहज बन जाती है, और ऑफ़िस के लिए भी ठीक है।",
"קפלי את השרוולים עד מתחת למרפק.": "आस्तीनें कोहनी के ठीक नीचे तक मोड़ें।",
"חום על חום, עם ג׳ינס": "भूरे पर भूरा, जींस के साथ",
"החולצה והמגפונים באותו גוון יוצרים קו ארוך ומחמיא, והג׳ינס הכחול מאזן אותם.": "एक ही रंग का टॉप और बूट्स लंबी, खूबसूरत लाइन बनाते हैं, और नीली जींस उन्हें संतुलित करती है।",
"עגילי זהב קטנים ישדרגו את הלוק לערב.": "छोटे सुनहरे ईयररिंग्स शाम के लिए लुक निखार देंगे।",
"עם המעיל, לערב קר": "कोट के साथ, ठंडी शाम के लिए",
"המעיל האפור על החום נראה אלגנטי ושקט, ומתאים למסעדה טובה.": "भूरे पर ग्रे कोट शालीन और सौम्य लगता है, और किसी अच्छे रेस्टोरेंट के लिए उपयुक्त है।",
"השאירי את המעיל פתוח כדי שהחולצה תיראה.": "कोट खुला रखें ताकि टॉप दिखे।",
"חולצה פתוחה, ג׳ינס וסנדלים": "खुली शर्ट, जींस और सैंडल",
"נוח להליכה ארוכה בעיר, ונראה טוב בכל תמונה.": "शहर में लंबी सैर के लिए आरामदायक, और हर फ़ोटो में अच्छा।",
"קפלי את קצות הג׳ינס פעם אחת כדי להראות את הסנדלים.": "सैंडल दिखाने के लिए जींस के सिरे एक बार मोड़ें।",
"ריב חום ומגפונים: יום סתיו בעיר": "भूरा रिब और बूट्स: शहर में पतझड़ का दिन",
"שילוב חמים ונוח לבוקר קריר, שעובר בקלות מקפה לסיבוב בחנויות.": "ठंडी सुबह के लिए गर्म और आरामदायक मेल, जो कॉफ़ी से शॉपिंग तक आसानी से चलता है।",
"הוסיפי תיק כתף קטן כדי שהידיים יישארו חופשיות.": "हाथ खाली रखने के लिए एक छोटा शोल्डर बैग जोड़ें।"
},'hi');
i18nLoad({"חצאית מעטפת מג׳ינס": "Denim wrap skirt", "שמלת נקודות חומה": "Brown polka-dot dress", "חולצה לבנה וחצאית ג׳ינס": "White shirt and a denim skirt", "החולצה הלבנה בתוך חצאית הג׳ינס נראית מסודרת ורעננה, והמגפונים מוסיפים אופי.": "The white shirt tucked into the denim skirt looks neat and fresh, and the boots add character.", "קשרי את הסרט של החצאית בצד, בפפיון קטן.": "Tie the skirt’s ribbon at the side in a small bow.", "שמלת נקודות וסנדלים": "Polka-dot dress and sandals", "השמלה נשית ורומנטית, והסנדלים השחורים שומרים עליה פשוטה ולא מתאמצת.": "The dress is feminine and romantic, and the black sandals keep it simple and effortless.", "שחררי את השיער: זה משלים את האווירה הרכה.": "Wear your hair down: it completes the soft mood.", "שמלה, מעיל ומגפונים לערב קר": "Dress, coat and boots for a cold evening", "המעיל האפור והמגפונים הופכים את שמלת הקיץ ללוק חורף אלגנטי.": "The grey coat and the boots turn the summer dress into an elegant winter look.", "השאירי את המעיל פתוח כדי שהנקודות ייראו.": "Leave the coat open so the dots show.", "ריב חום וחצאית ג׳ינס": "Brown rib and a denim skirt", "שילוב חמים ונוח לבוקר קריר, שעובר בקלות מקפה לסיבוב בחנויות.": "A warm, comfy pairing for a cool morning that moves easily from coffee to shopping.", "הכניסי את החולצה לחצאית כדי להדגיש את המותן.": "Tuck the top into the skirt to define the waist."});i18nLoad({"חצאית מעטפת מג׳ינס": "डेनिम रैप स्कर्ट", "שמלת נקודות חומה": "भूरी पोल्का-डॉट ड्रेस", "חולצה לבנה וחצאית ג׳ינס": "सफ़ेद शर्ट और डेनिम स्कर्ट", "החולצה הלבנה בתוך חצאית הג׳ינס נראית מסודרת ורעננה, והמגפונים מוסיפים אופי.": "डेनिम स्कर्ट में टक की हुई सफ़ेद शर्ट सधी और ताज़ा लगती है, और बूट्स अंदाज़ जोड़ते हैं।", "קשרי את הסרט של החצאית בצד, בפפיון קטן.": "स्कर्ट की डोरी को साइड में छोटे बो में बाँधें।", "שמלת נקודות וסנדלים": "पोल्का-डॉट ड्रेस और सैंडल", "השמלה נשית ורומנטית, והסנדלים השחורים שומרים עליה פשוטה ולא מתאמצת.": "ड्रेस स्त्रैण और रोमांटिक है, और काली सैंडल उसे सादा और सहज रखती हैं।", "שחררי את השיער: זה משלים את האווירה הרכה.": "बाल खुले रखें: इससे सौम्य अंदाज़ पूरा होता है।", "שמלה, מעיל ומגפונים לערב קר": "ठंडी शाम के लिए ड्रेस, कोट और बूट्स", "המעיל האפור והמגפונים הופכים את שמלת הקיץ ללוק חורף אלגנטי.": "ग्रे कोट और बूट्स गर्मियों की ड्रेस को शालीन सर्दियों के लुक में बदल देते हैं।", "השאירי את המעיל פתוח כדי שהנקודות ייראו.": "कोट खुला रखें ताकि डॉट्स दिखें।", "ריב חום וחצאית ג׳ינס": "भूरा रिब और डेनिम स्कर्ट", "שילוב חמים ונוח לבוקר קריר, שעובר בקלות מקפה לסיבוב בחנויות.": "ठंडी सुबह के लिए गर्म और आरामदायक मेल, जो कॉफ़ी से शॉपिंग तक आसानी से चलता है।", "הכניסי את החולצה לחצאית כדי להדגיש את המותן.": "कमर को उभारने के लिए टॉप को स्कर्ट में टक करें।"},'hi');
// catalog photos that Lookli made (demo/)
const IT={shirt:'חולצה מכופתרת לבנה',top:'חולצת ריב חומה',jeans:'ג׳ינס כחול ישר',coat:'מעיל צמר אפור',boots:'מגפוני קרוקו חומים',sandals:'סנדלים שחורים',skirt:'חצאית מעטפת מג׳ינס',dress:'שמלת נקודות חומה'};
const LOOKS={
 'לעבודה':[['מעיל אפור על חולצה לבנה',['coat','shirt','jeans','boots'],'הלבן והאפור נותנים מראה נקי ומקצועי, והג׳ינס שומר על הלוק נוח ליום ארוך.','הכניסי את החולצה לג׳ינס רק מלפנים: זה מסדר את הקו בלי להיראות נוקשה.'],
          ['חולצה לבנה וחצאית ג׳ינס',['shirt','skirt','boots'],'החולצה הלבנה בתוך חצאית הג׳ינס נראית מסודרת ורעננה, והמגפונים מוסיפים אופי.','קשרי את הסרט של החצאית בצד, בפפיון קטן.']],
 'לדייט':[['שמלת נקודות וסנדלים',['dress','sandals'],'השמלה נשית ורומנטית, והסנדלים השחורים שומרים עליה פשוטה ולא מתאמצת.','שחררי את השיער: זה משלים את האווירה הרכה.'],
          ['שמלה, מעיל ומגפונים לערב קר',['dress','coat','boots'],'המעיל האפור והמגפונים הופכים את שמלת הקיץ ללוק חורף אלגנטי.','השאירי את המעיל פתוח כדי שהנקודות ייראו.']],
 'יום כיף בעיר':[['חולצה פתוחה, ג׳ינס וסנדלים',['shirt','jeans','sandals'],'נוח להליכה ארוכה בעיר, ונראה טוב בכל תמונה.','קפלי את קצות הג׳ינס פעם אחת כדי להראות את הסנדלים.'],
          ['ריב חום וחצאית ג׳ינס',['top','skirt','boots'],'שילוב חמים ונוח לבוקר קריר, שעובר בקלות מקפה לסיבוב בחנויות.','הכניסי את החולצה לחצאית כדי להדגיש את המותן.']]
};
const e=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const T=s=>typeof tr==='function'?tr(s):s;
const base=(document.querySelector('script[src*="demo.js"]')?.src||'').replace(/js\/demo\.js.*$/,'');
const tl=k=>`<span class="tile"><img src="${base}demo/${k}.jpg" alt="${e(T(IT[k]))}" loading="lazy"></span>`;
box.innerHTML=`<h3 class="htitle">נסי עכשיו, בלי הרשמה</h3>
<div class="demo box"><p class="muted">זה ארון לדוגמה, בצילומי קטלוג שלוקלי הכינה. בחרי לאן הולכים, והסטייליסטית תרכיב לוקים מהבגדים שבו.</p>
<details class="demoset"><summary class="small">הארון לדוגמה</summary><div class="demogrid">${Object.keys(IT).map(k=>`<div>${tl(k)}<small>${e(IT[k])}</small></div>`).join('')}</div></details>
<p><b>לאן הולכים?</b></p><div class="row demochips">${Object.keys(LOOKS).map(o=>`<button class="chip" data-demo-occ="${e(o)}" aria-pressed="false">${e(o)}</button>`).join('')}</div>
<div id="demoOut" aria-live="polite"></div></div>`;
let timer;
box.addEventListener('click',ev=>{const b=ev.target.closest('[data-demo-occ]');if(!b)return;
  box.querySelectorAll('[data-demo-occ]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  const o=b.dataset.demoOcc,out=box.querySelector('#demoOut');clearTimeout(timer);
  if(window.track)track('demo_try',{occasion:Object.keys(LOOKS).indexOf(o)});
  out.innerHTML=`<div class="demowait"><p class="st">הסטייליסטית בוחרת בגדים מהארון…</p><div class="bar"><i></i></div></div>`;
  timer=setTimeout(()=>{out.innerHTML=LOOKS[o].map(([t,ks,why,tip])=>`<article class="look"><div class="collage">${ks.map(tl).join('')}</div><div class="lookbody"><h3>${e(t)}</h3><p>${e(why)}</p><p class="tip">${e(tip)}</p><p class="small muted">${e(ks.map(k=>T(IT[k])).join(' · '))}</p></div></article>`).join('')
    +`<div class="hero end democta"><h3>רוצה את זה עם הבגדים שלך?</h3><p>מצלמים כמה בגדים, והסטייליסטית מרכיבה לוקים מהארון האמיתי שלך, ואפילו מלבישה אותך בהם בתמונה.</p><div class="row cta"><button class="primary gbtn big" data-login>מתחילים בחינם עם Google</button></div></div>`},900)});
// from the empty closet or the stylist: open the demo
document.addEventListener('click',ev=>{if(!ev.target.closest('[data-demo]'))return;ev.preventDefault();location.hash='home';setTimeout(()=>box.scrollIntoView({behavior:'smooth',block:'start'}),60)});
})();
