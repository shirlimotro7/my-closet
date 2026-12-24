'use strict';
/* Body shape: from a full-body photo (read by the AI, never saved) or from four tape measurements
   (worked out on the device). Only the result is kept, in the profile, and the stylist takes it
   into account in every look, the closet analysis, the shopping check and the trip plan. */
const BODY={
 hourglass:{he:'שעון חול',e:'⏳',desc:'כתפיים ואגן ברוחב דומה, ומותן מוגדרת וצרה.',
   wear:['שמלות מעטפת','חגורה במותן','מכנסיים בגזרה גבוהה','חצאית עיפרון','ז׳קטים מחויטים שמדגישים את המותן'],
   rule:'להדגיש את המותן ולשמור על איזון בין החלק העליון לתחתון.',
   en:'hourglass: shoulders and hips of similar width with a clearly defined waist. Emphasise the waist (wrap dresses, belts, high-rise trousers, pencil skirts, tailored jackets) and keep top and bottom balanced; avoid boxy shapes that hide the waist.'},
 pear:{he:'אגס',e:'🍐',desc:'האגן והירכיים רחבים מהכתפיים, ולרוב יש מותן מוגדרת.',
   wear:['חלק עליון עם פרטים, צבע או הדפס','צווארון סירה וכתפיים חשופות','חצאית בגזרת A','ג׳ינס רחב או מתרחב','ז׳קטים קצרים שנגמרים במותן'],
   rule:'להוסיף נפח ועניין למעלה, ולשמור על קו נקי וזורם למטה.',
   en:'pear: hips wider than shoulders, usually a defined waist. Add volume and interest on top (details, colour, prints, boat necks, off-shoulder, cropped jackets) and keep the bottom clean and flowing (A-line skirts, wide or flared jeans, darker bottoms).'},
 apple:{he:'תפוח',e:'🍎',desc:'החלק האמצעי מלא יותר, עם כתפיים מעוגלות ורגליים שלרוב צרות יותר.',
   wear:['צווארון V','שמלות אמפייר עם מותן גבוה מתחת לחזה','טוניקות ובדים זורמים','ז׳קטים ארוכים ופתוחים','מכנסיים ישרים שמראים את הרגליים'],
   rule:'ליצור קו אורכי שמאריך את הגזרה, ולהבליט את הרגליים.',
   en:'apple: fuller midsection, rounded shoulders, often slimmer legs. Create long vertical lines (V-necks, long open jackets, empire waists, flowing fabrics, tunics) and show off the legs (straight trousers, skirts above the knee); avoid tight waistbands and belts at the natural waist.'},
 inverted:{he:'משולש הפוך',e:'🔻',desc:'הכתפיים והחזה רחבים מהאגן.',
   wear:['צווארון V','חלק עליון פשוט בצבע אחיד','מכנסיים רחבים או מתרחבים','חצאיות עם נפח או קפלים','הדפסים וצבעים בחלק התחתון'],
   rule:'לרכך את הכתפיים ולהוסיף נפח בחלק התחתון.',
   en:'inverted triangle: shoulders and bust wider than hips. Soften the shoulders (V-necks, simple plain tops, no shoulder pads or puff sleeves) and add volume and colour below (wide or flared trousers, pleated or full skirts, printed bottoms).'},
 rectangle:{he:'מלבן',e:'▭',desc:'כתפיים, מותן ואגן ברוחב דומה, עם קו ישר.',
   wear:['חגורות שיוצרות מותן','שכבות וז׳קטים מובנים','שמלות עם קפלים או מותן מוגדרת','חצאיות עם נפח','גזרות פפלום'],
   rule:'ליצור קימורים ומותן בעזרת שכבות, חגורות ונפח.',
   en:'rectangle: shoulders, waist and hips of similar width, a straight line. Create curves and a waist (belts, peplum, layers, structured jackets, full or pleated skirts, dresses with a defined waist).'}
};
// the classic tape-measure rules (centimetres)
function bodyFromTape({b,w,j,h}){
  if(w/h>=.9&&w/b>=.9&&b>=h-2)return'apple';
  if(Math.abs(b-h)<=5&&(b-w>=20||h-w>=23))return'hourglass';
  if(h-b>5)return'pear';
  if(b-h>5)return'inverted';
  return'rectangle';
}
// a size estimate from common women's size charts (bust for tops, hips and waist for bottoms)
const SIZES=[['XS',34,84,64,90],['S',36,88,68,94],['M',38,94,74,100],['L',40,100,80,106],['XL',42,106,86,112],['XXL',44,114,94,120],['3XL',46,999,999,999]];
function sizeFor(v,col){const i=SIZES.findIndex(s=>v<=s[col]);return SIZES[i<0?SIZES.length-1:i]}
function bodySizes({b,w,j,h}){const top=sizeFor(b,2),bw=sizeFor(w,3),bh=sizeFor(h,4),bottom=SIZES.indexOf(bw)>SIZES.indexOf(bh)?bw:bh;
  return{top:top[0],topEU:top[1],bottom:bottom[0],bottomEU:bottom[1],jeans:Math.max(22,Math.round(j/2.54)-1)}}
const bodyText=()=>{const B=P().body,s=B&&BODY[B.shape];if(!s)return'';
  const z=B.m&&bodySizes(B.m),m=B.m?` Measurements: bust ${B.m.b} cm, narrow waist ${B.m.w} cm, jeans waist ${B.m.j} cm, hips ${B.m.h} cm. Estimated sizes: tops ${z.top} (EU ${z.topEU}), bottoms ${z.bottom} (EU ${z.bottomEU}), jeans about W${z.jeans}.`:'';
  return`\nCLIENT BODY SHAPE: ${s.en}${m}${B.notes?` Notes: ${B.notes}`:''}\nChoose cuts and pieces that flatter this body shape, in outfits and in any item you suggest buying, and say why briefly when it matters. Never mention weight or size, and never judge the body.`};
const bodyPrompt=()=>`The image shows a person who wants styling advice for their body shape (the photo is used once for this and not stored).
If the image is not a clear photo of one adult's body from at least shoulders to hips, reply {"shape":null,"reason":"<one short sentence in Hebrew saying what photo is needed>"}.
Otherwise judge the body proportions only: shoulders, bust, waist definition and hips, relative to each other. Ignore the face, skin, weight and attractiveness; be kind and neutral.
shape: exactly one of "hourglass","pear","apple","inverted","rectangle".
notes: 1-2 short sentences in Hebrew about the proportions that matter for dressing (for example torso and leg length, shoulder line, waist), positive in tone, no words about weight or size.
Reply with only JSON: {"shape":"","notes":""}`;
let bodyEdit=false;
function renderBody(){
  const el=$('#bodyBody');if(!el)return;const B=P().body,s=B&&BODY[B.shape];
  if(s&&!bodyEdit){el.innerHTML=`<div class="bodyres"><p class="bodyshape"><span aria-hidden="true">${s.e}</span> <b>מבנה הגוף שלך: ${esc(s.he)}</b></p>
    <p>${esc(s.desc)}</p>${B.notes?`<p class="small">${esc(B.notes)}</p>`:''}
    <p><b>מה מחמיא לך:</b></p><ul class="bodywear">${s.wear.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
    <p class="tip">${esc(s.rule)}</p>
    ${B.m?(()=>{const z=bodySizes(B.m);return`<div class="bodysizes"><p><b>המידה שלך, בערך:</b></p><ul class="bodywear"><li>חולצות ועליוניות: <b dir="ltr">${z.top}</b> (<bdi dir="ltr">EU ${z.topEU}</bdi>)</li><li>מכנסיים וחצאיות: <b dir="ltr">${z.bottom}</b> (<bdi dir="ltr">EU ${z.bottomEU}</bdi>)</li><li>ג׳ינס: בערך <b dir="ltr">W${z.jeans}</b></li></ul><p class="small muted">לפי טבלאות המידות הנפוצות. המידות משתנות בין חנויות, אז כדאי תמיד להציץ בטבלת המידות של החנות.</p></div>`})():''}
    <p class="small muted">✨ הסטייליסטית תתחשב במבנה הגוף שלך בכל הלוקים, בניתוח הארון ובהמלצות על פריטים חסרים.</p>
    <div class="row"><button data-bodyagain>ניתוח מחדש</button><button data-bodydel>מחיקת מבנה הגוף</button></div></div>`;return}
  el.innerHTML=`<p class="small muted">כדי שהסטייליסטית תבחר גזרות שמחמיאות לך. אפשר מתמונה או לפי מידות.</p>
  <div class="row bodytabs" role="tablist"><button class="chip" role="tab" data-bodytab="photo" aria-selected="true">מתמונה</button><button class="chip" role="tab" data-bodytab="tape" aria-selected="false">לפי מידות</button></div>
  <div data-bodypane="photo"><p class="small">תמונה של כל הגוף, בעמידה ישרה מול המראה, בבגדים צמודים יחסית. התמונה נשלחת רק לניתוח ולא נשמרת.</p>
    <label class="btn primary">בחירת תמונה<input id="bodyFile" type="file" accept="image/*" class="hidefile"></label></div>
  <div data-bodypane="tape" hidden><p class="small">מודדים עם סרט מדידה, בסנטימטרים:</p>
    <div class="bodytape"><label>היקף חזה<input id="bB" type="number" inputmode="decimal" min="40" max="200"></label>
    <label>מותן צרה<input id="bW" type="number" inputmode="decimal" min="40" max="200"></label>
    <label>מותן ג׳ינס<input id="bJ" type="number" inputmode="decimal" min="40" max="200"></label>
    <label>היקף ירכיים<input id="bH" type="number" inputmode="decimal" min="40" max="200"></label></div>
    <p class="small muted">חזה: בחלק הרחב ביותר. מותן צרה: בחלק הצר ביותר. מותן ג׳ינס: איפה שהג׳ינס יושב. ירכיים: בחלק הרחב ביותר של הישבן.</p>
    <button class="primary" id="bodyCalc">מה מבנה הגוף שלי?</button></div>
  <div id="bodyStatus" aria-live="polite"></div>`;
}
async function saveBody(b){bodyEdit=false;S.profile={...S.profile,body:b};await dput('kv','profile',S.profile);renderBody();track('body_shape',{method:b.m?'tape':'photo'})}
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-bodytab]');
  if(t){document.querySelectorAll('[data-bodytab]').forEach(x=>x.setAttribute('aria-selected',x===t));document.querySelectorAll('[data-bodypane]').forEach(p=>p.hidden=p.dataset.bodypane!==t.dataset.bodytab);return}
  if(e.target.closest('[data-bodyagain]')){bodyEdit=true;renderBody();return}
  if(e.target.closest('[data-bodydel]')){if(!confirm('למחוק את מבנה הגוף מהפרופיל?'))return;const p={...S.profile};delete p.body;S.profile=p;await dput('kv','profile',S.profile);renderBody();toast('נמחק');return}
  if(e.target.closest('#bodyCalc')){
    const v=id=>parseFloat(String($(id).value).replace(',','.'));const m={b:v('#bB'),w:v('#bW'),j:v('#bJ'),h:v('#bH')};
    if(Object.values(m).some(x=>!(x>=40&&x<=200))){toast('צריך את ארבע המידות, בסנטימטרים');return}
    if(m.w>m.j+15||m.w>m.b+40){toast('כדאי לבדוק שוב את המידות');return}
    await saveBody({shape:bodyFromTape(m),m,at:Date.now()});toast('נשמר בפרופיל')}
});
document.addEventListener('change',async e=>{
  if(e.target.id!=='bodyFile')return;const f=e.target.files[0];e.target.value='';if(!f)return;
  if(!hasAI()){toast(friendly(new ApiErr('NO_KEY')));return}
  const st=$('#bodyStatus');st.innerHTML=busy('הסטייליסטית בוחנת את הפרופורציות…');
  try{const img=await forApi(f,1024);const r=await askJSON(bodyPrompt(),[img],{temperature:.2});
    if(!BODY[r?.shape]){st.innerHTML=`<p class="small">${esc(str(r?.reason,200)||'לא הצלחתי לזהות. נסי תמונה של כל הגוף, בעמידה ישרה.')}</p>`;return}
    st.innerHTML='';await saveBody({shape:r.shape,notes:str(r.notes,300),at:Date.now()})}
  catch(err){st.innerHTML=`<p class="small">${esc(friendly(err))}</p>`}
});
i18nLoad({"המידה שלך, בערך:": "Your size, roughly:", "חולצות ועליוניות:": "Tops:", "מכנסיים וחצאיות:": "Trousers and skirts:", "ג׳ינס: בערך": "Jeans: about", "לפי טבלאות המידות הנפוצות. המידות משתנות בין חנויות, אז כדאי תמיד להציץ בטבלת המידות של החנות.": "Based on common size charts. Sizes vary between stores, so always check the store’s size chart."});
i18nLoad({
'שעון חול':'Hourglass','אגס':'Pear','תפוח':'Apple','משולש הפוך':'Inverted triangle','מלבן':'Rectangle',
'מבנה הגוף שלי':'My body shape','מבנה הגוף שלך: {0}':'Your body shape: {0}','מה מחמיא לך:':'What flatters you:',
'כתפיים ואגן ברוחב דומה, ומותן מוגדרת וצרה.':'Shoulders and hips of similar width, with a defined, narrow waist.',
'האגן והירכיים רחבים מהכתפיים, ולרוב יש מותן מוגדרת.':'Hips and thighs wider than the shoulders, usually with a defined waist.',
'החלק האמצעי מלא יותר, עם כתפיים מעוגלות ורגליים שלרוב צרות יותר.':'A fuller midsection, rounded shoulders and legs that are often slimmer.',
'הכתפיים והחזה רחבים מהאגן.':'Shoulders and bust wider than the hips.',
'כתפיים, מותן ואגן ברוחב דומה, עם קו ישר.':'Shoulders, waist and hips of similar width, with a straight line.',
'שמלות מעטפת':'Wrap dresses','חגורה במותן':'A belt at the waist','מכנסיים בגזרה גבוהה':'High-rise trousers','חצאית עיפרון':'Pencil skirt','ז׳קטים מחויטים שמדגישים את המותן':'Tailored jackets that define the waist',
'חלק עליון עם פרטים, צבע או הדפס':'Tops with details, color or print','צווארון סירה וכתפיים חשופות':'Boat necks and off-shoulder tops','חצאית בגזרת A':'A-line skirt','ג׳ינס רחב או מתרחב':'Wide or flared jeans','ז׳קטים קצרים שנגמרים במותן':'Cropped jackets that end at the waist',
'צווארון V':'V-necks','שמלות אמפייר עם מותן גבוה מתחת לחזה':'Empire dresses with a high waist under the bust','טוניקות ובדים זורמים':'Tunics and flowing fabrics','ז׳קטים ארוכים ופתוחים':'Long open jackets','מכנסיים ישרים שמראים את הרגליים':'Straight trousers that show off the legs',
'חלק עליון פשוט בצבע אחיד':'Simple tops in a solid color','מכנסיים רחבים או מתרחבים':'Wide or flared trousers','חצאיות עם נפח או קפלים':'Full or pleated skirts','הדפסים וצבעים בחלק התחתון':'Prints and color on the bottom half',
'חגורות שיוצרות מותן':'Belts that create a waist','שכבות וז׳קטים מובנים':'Layers and structured jackets','שמלות עם קפלים או מותן מוגדרת':'Dresses with pleats or a defined waist','חצאיות עם נפח':'Full skirts','גזרות פפלום':'Peplum cuts',
'להדגיש את המותן ולשמור על איזון בין החלק העליון לתחתון.':'Emphasize the waist and keep the top and bottom balanced.',
'להוסיף נפח ועניין למעלה, ולשמור על קו נקי וזורם למטה.':'Add volume and interest on top, and keep a clean, flowing line below.',
'ליצור קו אורכי שמאריך את הגזרה, ולהבליט את הרגליים.':'Create long vertical lines that lengthen the figure, and show off the legs.',
'לרכך את הכתפיים ולהוסיף נפח בחלק התחתון.':'Soften the shoulders and add volume to the bottom half.',
'ליצור קימורים ומותן בעזרת שכבות, חגורות ונפח.':'Create curves and a waist with layers, belts and volume.',
'✨ הסטייליסטית תתחשב במבנה הגוף שלך בכל הלוקים, בניתוח הארון ובהמלצות על פריטים חסרים.':'✨ The stylist will take your body shape into account in every look, the closet analysis and the suggestions for missing pieces.',
'ניתוח מחדש':'Analyze again','מחיקת מבנה הגוף':'Delete body shape',
'כדי שהסטייליסטית תבחר גזרות שמחמיאות לך. אפשר מתמונה או לפי מידות.':'So the stylist picks cuts that flatter you. From a photo or from measurements.',
'מתמונה':'From a photo','לפי מידות':'From measurements',
'תמונה של כל הגוף, בעמידה ישרה מול המראה, בבגדים צמודים יחסית. התמונה נשלחת רק לניתוח ולא נשמרת.':'A full-body photo, standing straight in front of the mirror, in fairly fitted clothes. The photo is sent only for the analysis and is not saved.',
'בחירת תמונה':'Choose a photo','מודדים עם סרט מדידה, בסנטימטרים:':'Measure with a tape measure, in centimeters:',
'היקף חזה':'Bust','מותן צרה':'Narrow waist','מותן ג׳ינס':'Jeans waist','היקף ירכיים':'Hips',
'חזה: בחלק הרחב ביותר. מותן צרה: בחלק הצר ביותר. מותן ג׳ינס: איפה שהג׳ינס יושב. ירכיים: בחלק הרחב ביותר של הישבן.':'Bust: at the fullest part. Narrow waist: at the narrowest part. Jeans waist: where your jeans sit. Hips: at the widest part of the seat.',
'מה מבנה הגוף שלי?':'What is my body shape?','צריך את ארבע המידות, בסנטימטרים':'All four measurements are needed, in centimeters','כדאי לבדוק שוב את המידות':'Please check the measurements again',
'נשמר בפרופיל':'Saved to your profile','הסטייליסטית בוחנת את הפרופורציות…':'The stylist is looking at the proportions…',
'לא הצלחתי לזהות. נסי תמונה של כל הגוף, בעמידה ישרה.':'I could not tell. Try a full-body photo, standing straight.',
'למחוק את מבנה הגוף מהפרופיל?':'Delete the body shape from your profile?','נמחק':'Deleted'
});
i18nLoad({"המידה שלך, בערך:": "आपका साइज़, लगभग:", "חולצות ועליוניות:": "टॉप:", "מכנסיים וחצאיות:": "पैंट और स्कर्ट:", "ג׳ינס: בערך": "जींस: लगभग", "לפי טבלאות המידות הנפוצות. המידות משתנות בין חנויות, אז כדאי תמיד להציץ בטבלת המידות של החנות.": "आम साइज़ चार्ट के अनुसार। साइज़ हर स्टोर में अलग हो सकता है, इसलिए स्टोर का साइज़ चार्ट ज़रूर देखें।"},'hi');
i18nLoad({
'שעון חול':'आवरग्लास','אגס':'पियर (नाशपाती)','תפוח':'एप्पल (सेब)','משולש הפוך':'इनवर्टेड ट्रायंगल','מלבן':'रेक्टेंगल',
'מבנה הגוף שלי':'मेरा बॉडी शेप','מבנה הגוף שלך: {0}':'आपका बॉडी शेप: {0}','מה מחמיא לך:':'आप पर क्या अच्छा लगता है:',
'כתפיים ואגן ברוחב דומה, ומותן מוגדרת וצרה.':'कंधे और कूल्हे लगभग बराबर चौड़े, और कमर पतली व स्पष्ट।',
'האגן והירכיים רחבים מהכתפיים, ולרוב יש מותן מוגדרת.':'कूल्हे और जाँघें कंधों से चौड़ी, और आमतौर पर कमर स्पष्ट।',
'החלק האמצעי מלא יותר, עם כתפיים מעוגלות ורגליים שלרוב צרות יותר.':'बीच का हिस्सा भरा हुआ, गोल कंधे, और पैर अक्सर पतले।',
'הכתפיים והחזה רחבים מהאגן.':'कंधे और छाती कूल्हों से चौड़े।',
'כתפיים, מותן ואגן ברוחב דומה, עם קו ישר.':'कंधे, कमर और कूल्हे लगभग बराबर, सीधी लाइन के साथ।',
'שמלות מעטפת':'रैप ड्रेस','חגורה במותן':'कमर पर बेल्ट','מכנסיים בגזרה גבוהה':'हाई-राइज़ पैंट','חצאית עיפרון':'पेंसिल स्कर्ट','ז׳קטים מחויטים שמדגישים את המותן':'कमर उभारने वाली टेलर्ड जैकेट',
'חלק עליון עם פרטים, צבע או הדפס':'डिटेल, रंग या प्रिंट वाले टॉप','צווארון סירה וכתפיים חשופות':'बोट नेक और ऑफ़-शोल्डर टॉप','חצאית בגזרת A':'A-लाइन स्कर्ट','ג׳ינס רחב או מתרחב':'वाइड या फ़्लेयर्ड जींस','ז׳קטים קצרים שנגמרים במותן':'कमर पर ख़त्म होने वाली छोटी जैकेट',
'צווארון V':'V-नेक','שמלות אמפייר עם מותן גבוה מתחת לחזה':'छाती के नीचे ऊँची कमर वाली एम्पायर ड्रेस','טוניקות ובדים זורמים':'ट्यूनिक और बहते कपड़े','ז׳קטים ארוכים ופתוחים':'लंबी खुली जैकेट','מכנסיים ישרים שמראים את הרגליים':'पैरों को उभारने वाली स्ट्रेट पैंट',
'חלק עליון פשוט בצבע אחיד':'एक रंग के सादे टॉप','מכנסיים רחבים או מתרחבים':'वाइड या फ़्लेयर्ड पैंट','חצאיות עם נפח או קפלים':'घेरदार या प्लीटेड स्कर्ट','הדפסים וצבעים בחלק התחתון':'नीचे के हिस्से में प्रिंट और रंग',
'חגורות שיוצרות מותן':'कमर बनाने वाली बेल्ट','שכבות וז׳קטים מובנים':'लेयर्स और स्ट्रक्चर्ड जैकेट','שמלות עם קפלים או מותן מוגדרת':'प्लीट्स या स्पष्ट कमर वाली ड्रेस','חצאיות עם נפח':'घेरदार स्कर्ट','גזרות פפלום':'पेप्लम कट',
'להדגיש את המותן ולשמור על איזון בין החלק העליון לתחתון.':'कमर को उभारें और ऊपर-नीचे का संतुलन बनाए रखें।',
'להוסיף נפח ועניין למעלה, ולשמור על קו נקי וזורם למטה.':'ऊपर वॉल्यूम और आकर्षण जोड़ें, और नीचे साफ़ व बहती लाइन रखें।',
'ליצור קו אורכי שמאריך את הגזרה, ולהבליט את הרגליים.':'लंबी लाइनें बनाएँ जो फ़िगर को लंबा दिखाएँ, और पैरों को उभारें।',
'לרכך את הכתפיים ולהוסיף נפח בחלק התחתון.':'कंधों को नरम दिखाएँ और नीचे वॉल्यूम जोड़ें।',
'ליצור קימורים ומותן בעזרת שכבות, חגורות ונפח.':'लेयर्स, बेल्ट और वॉल्यूम से कर्व्स और कमर बनाएँ।',
'✨ הסטייליסטית תתחשב במבנה הגוף שלך בכל הלוקים, בניתוח הארון ובהמלצות על פריטים חסרים.':'✨ स्टाइलिस्ट हर लुक, अलमारी के विश्लेषण और कमी वाले कपड़ों के सुझावों में आपके बॉडी शेप का ध्यान रखेगी।',
'ניתוח מחדש':'फिर से विश्लेषण','מחיקת מבנה הגוף':'बॉडी शेप हटाएँ',
'כדי שהסטייליסטית תבחר גזרות שמחמיאות לך. אפשר מתמונה או לפי מידות.':'ताकि स्टाइलिस्ट आप पर जँचने वाले कट चुने। फ़ोटो से या माप से।',
'מתמונה':'फ़ोटो से','לפי מידות':'माप से',
'תמונה של כל הגוף, בעמידה ישרה מול המראה, בבגדים צמודים יחסית. התמונה נשלחת רק לניתוח ולא נשמרת.':'शीशे के सामने सीधी खड़ी होकर, थोड़े फ़िटेड कपड़ों में पूरे शरीर की फ़ोटो। फ़ोटो सिर्फ़ विश्लेषण के लिए भेजी जाती है और सेव नहीं होती।',
'בחירת תמונה':'फ़ोटो चुनें','מודדים עם סרט מדידה, בסנטימטרים:':'मेज़रिंग टेप से नापें, सेंटीमीटर में:',
'היקף חזה':'छाती','מותן צרה':'पतली कमर','מותן ג׳ינס':'जींस वाली कमर','היקף ירכיים':'कूल्हे',
'חזה: בחלק הרחב ביותר. מותן צרה: בחלק הצר ביותר. מותן ג׳ינס: איפה שהג׳ינס יושב. ירכיים: בחלק הרחב ביותר של הישבן.':'छाती: सबसे चौड़े हिस्से पर। पतली कमर: सबसे पतले हिस्से पर। जींस वाली कमर: जहाँ जींस बैठती है। कूल्हे: सबसे चौड़े हिस्से पर।',
'מה מבנה הגוף שלי?':'मेरा बॉडी शेप क्या है?','צריך את ארבע המידות, בסנטימטרים':'चारों माप सेंटीमीटर में चाहिए','כדאי לבדוק שוב את המידות':'कृपया माप दोबारा जाँचें',
'נשמר בפרופיל':'प्रोफ़ाइल में सेव हो गया','הסטייליסטית בוחנת את הפרופורציות…':'स्टाइलिस्ट अनुपात देख रही है…',
'לא הצלחתי לזהות. נסי תמונה של כל הגוף, בעמידה ישרה.':'पहचान नहीं पाई। सीधी खड़ी होकर पूरे शरीर की फ़ोटो आज़माएँ।',
'למחוק את מבנה הגוף מהפרופיל?':'प्रोफ़ाइल से बॉडी शेप हटाएँ?','נמחק':'हटा दिया गया'
},'hi');
renderBody();
