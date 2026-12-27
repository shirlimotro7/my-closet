'use strict';
/* One question for visitors who came back but did not get started: what stopped you?
   A guest is asked why she did not sign up; a signed-in account with an empty closet, why she did not add clothes.
   Asked once per device, from the second visit on; the answer is counted anonymously (Google Analytics), nothing else is sent. */
(function(){
  const K='lookli-survey',V='lookli-visits';
  try{if(!sessionStorage.getItem(V)){sessionStorage.setItem(V,'1');localStorage.setItem(V,String((+localStorage.getItem(V)||0)+1))}}catch(e){return}
  const Q={
    guest:{q:'רגע לפני שאת הולכת: מה עצר אותך מלהירשם?',a:[['unclear','לא הבנתי מה האפליקציה עושה'],['google','לא רציתי להתחבר עם Google'],['login_failed','ניסיתי להתחבר וזה לא עבד'],['not_for_me','זה לא בשבילי'],['peek','סתם הצצתי, אחזור אחר כך']]},
    empty:{q:'מה עצר אותך מלהעלות בגדים?',a:[['how','לא הבנתי איך מעלים'],['time','לוקח יותר מדי זמן לצלם'],['photos','לא נוח לי לצלם את עצמי'],['quality','התוצאות לא היו טובות'],['later','אעלה אחר כך']]}
  };
  function kind(){
    if(window.CLOUD&&CLOUD.enabled&&!CLOUD.uid)return'guest';
    if(Array.isArray(S.items)&&!S.items.length&&(CLOUD.uid||hasAI()))return'empty';
    return'';
  }
  function show(){
    try{if(localStorage.getItem(K)||(+localStorage.getItem(V)||0)<2)return}catch(e){return}
    if(document.querySelector('.survey')||!$('#sheet').hidden)return;
    const k=kind();if(!k)return;const s=Q[k];
    const el=document.createElement('section');el.className='survey';el.setAttribute('role','dialog');el.setAttribute('aria-label',s.q);
    el.innerHTML=`<button class="surveyx" data-survey-x aria-label="סגירה">×</button><p><b>${esc(s.q)}</b></p>
      <div class="surveyopts">${s.a.map(([v,t])=>`<button type="button" data-survey="${v}">${esc(t)}</button>`).join('')}</div>`;
    document.body.append(el);track('survey_shown',{kind:k});
    el.addEventListener('click',e=>{
      const b=e.target.closest('[data-survey]'),x=e.target.closest('[data-survey-x]');if(!b&&!x)return;
      try{localStorage.setItem(K,b?b.dataset.survey:'closed')}catch(err){}
      if(b){track('survey_answer',{kind:k,reason:b.dataset.survey});el.innerHTML='<p><b>תודה! זה עוזר לנו לשפר את לוקלי 💚</b></p>';setTimeout(()=>el.remove(),2200)}
      else{track('survey_closed',{kind:k});el.remove()}
      if(b&&b.dataset.survey==='login_failed'&&typeof INAPP!=='undefined'&&INAPP)inappSheet();
    });
  }
  // a little while after the page settles, so it never covers the first look at the app
  window.addEventListener('load',()=>setTimeout(show,window.__SURVEY_DELAY??12000));
  window.lookliSurvey=show;
  i18nLoad({'רגע לפני שאת הולכת: מה עצר אותך מלהירשם?':'Before you go: what stopped you from signing up?','לא הבנתי מה האפליקציה עושה':'I didn’t understand what the app does','לא רציתי להתחבר עם Google':'I didn’t want to sign in with Google','ניסיתי להתחבר וזה לא עבד':'I tried to sign in and it didn’t work','זה לא בשבילי':'It’s not for me','סתם הצצתי, אחזור אחר כך':'Just looking, I’ll come back later',
    'מה עצר אותך מלהעלות בגדים?':'What stopped you from adding clothes?','לא הבנתי איך מעלים':'I didn’t understand how to add them','לוקח יותר מדי זמן לצלם':'Taking photos takes too long','לא נוח לי לצלם את עצמי':'I’m not comfortable photographing myself','התוצאות לא היו טובות':'The results weren’t good','אעלה אחר כך':'I’ll add them later','תודה! זה עוזר לנו לשפר את לוקלי 💚':'Thank you! This helps us improve Lookli 💚'});
  i18nLoad({'רגע לפני שאת הולכת: מה עצר אותך מלהירשם?':'जाने से पहले: आपको साइन अप करने से किस बात ने रोका?','לא הבנתי מה האפליקציה עושה':'मुझे समझ नहीं आया कि ऐप क्या करता है','לא רציתי להתחבר עם Google':'मैं Google से साइन इन नहीं करना चाहती थी','ניסיתי להתחבר וזה לא עבד':'मैंने साइन इन करने की कोशिश की, पर नहीं हुआ','זה לא בשבילי':'यह मेरे लिए नहीं है','סתם הצצתי, אחזור אחר כך':'बस देख रही थी, बाद में आऊँगी',
    'מה עצר אותך מלהעלות בגדים?':'आपको कपड़े जोड़ने से किस बात ने रोका?','לא הבנתי איך מעלים':'समझ नहीं आया कि कैसे जोड़ें','לוקח יותר מדי זמן לצלם':'फ़ोटो लेने में बहुत समय लगता है','לא נוח לי לצלם את עצמי':'ख़ुद की फ़ोटो लेना मुझे अच्छा नहीं लगता','התוצאות לא היו טובות':'नतीजे अच्छे नहीं थे','אעלה אחר כך':'बाद में जोड़ूँगी','תודה! זה עוזר לנו לשפר את לוקלי 💚':'धन्यवाद! इससे हमें Lookli बेहतर बनाने में मदद मिलती है 💚'},'hi');
})();
