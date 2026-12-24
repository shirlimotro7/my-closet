'use strict';
/* Language: Hebrew in Israel, Hindi in India, English everywhere else. The app is written in Hebrew;
   in English every Hebrew text that reaches the page (HTML, messages, dialogs) is swapped
   for its translation (js/i18n-en.js, js/i18n-hi.js; Hindi falls back to English) as it appears. Nothing is sent anywhere to decide:
   the choice comes from the browser's time zone and languages, or the visitor's own pick. */
(function(){
  let pick=null;
  try{const q=new URLSearchParams(location.search).get('lang');if(q==='he'||q==='en'||q==='hi'){pick=q;localStorage.setItem('lookli-lang',q)}else pick=localStorage.getItem('lookli-lang')}catch(e){}
  if(pick!=='he'&&pick!=='en'&&pick!=='hi'){
    let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
    const langs=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||''];
    pick=/^Asia\/(Jerusalem|Tel_Aviv)$/.test(tz)||langs.some(l=>/^(he|iw)\b/i.test(l))?'he':/^Asia\/(Kolkata|Calcutta)$/.test(tz)||langs.some(l=>/^hi\b/i.test(l))?'hi':'en';
  }
  window.LANG=pick;
  if(pick!=='he'){
    const h=document.documentElement;h.lang=pick;h.dir='ltr';h.classList.add('i18n-wait');
    const st=document.createElement('style');st.textContent='html.i18n-wait body{visibility:hidden}';document.head.appendChild(st);
  }
})();
const HE_RX=/[\u0590-\u05FF]/;
const I18N={exact:new Map(),pats:[]};
const rxEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// English loads always (Hindi falls back to it); Hindi only when it is the language
function i18nLoad(dict,l='en'){
  if(l!=='en'&&l!==window.LANG)return;
  for(const[k,v]of Object.entries(dict)){
    if(/\{\d+\}/.test(k)){const old=I18N.pats.findIndex(x=>x.k===k);if(old>=0)I18N.pats.splice(old,1);const order=[];const re=k.split(/(\{\d+\})/).map(p=>{const m=p.match(/^\{(\d+)\}$/);if(m){order.push(+m[1]);return'([\\s\\S]+?)'}return rxEsc(p)}).join('');
      I18N.pats.push({k,re:new RegExp('^'+re+'$'),order,v,len:k.replace(/\{\d+\}/g,'').length})}
    else I18N.exact.set(k,v);
  }
  I18N.pats.sort((a,b)=>b.len-a.len);
}
// a Hebrew text -> the visitor's language (unchanged in Hebrew, or when there is no translation)
function tr(s){
  if(window.LANG==='he'||s==null)return s;s=String(s);if(!HE_RX.test(s))return s;
  const m=s.match(/^(\s*)([\s\S]*?)(\s*)$/),core=m[2].replace(/\s+/g,' ');
  let v=I18N.exact.get(core);
  if(v==null)for(const p of I18N.pats){const r=core.match(p.re);if(r){v=p.v.replace(/\{(\d+)\}/g,(_,i)=>tr(r[p.order.indexOf(+i)+1]));break}}
  // pieces glued together in code ("☀️ שמיים בהירים · "): translate each Hebrew run on its own
  if(v==null){v=core.replace(/[\u0590-\u05FF][\u0590-\u05FF\s׳״'"\-]*[\u0590-\u05FF]|[\u0590-\u05FF]/g,run=>{const t=I18N.exact.get(run);return t==null?run:t});if(v===core)return s}
  return m[1]+v+m[3];
}
// rules text keeps its numbered lines
const trLines=s=>window.LANG!=='he'?tr(s).replace(/ (?=\d+\. )/g,'\n'):s;
(function(){
  if(window.LANG==='he')return;
  const ATTRS=['placeholder','title','aria-label','alt'];
  // never what people type (text boxes) or what is marked not to translate; a text box's hint is translated
  const skip=el=>el&&el.closest&&el.closest('[translate="no"],script,style');
  const typed=n=>n.parentNode&&n.parentNode.nodeName==='TEXTAREA';
  const legal=/^(\.\.\/|)legal\/(privacy|terms|accessibility)\.html/;
  function el1(el){
    for(const a of ATTRS){const v=el.getAttribute(a);if(v&&HE_RX.test(v)){const t=tr(v);if(t!==v)el.setAttribute(a,t)}}
    if(el.tagName==='A'){const h=el.getAttribute('href')||'';if(legal.test(h))el.setAttribute('href',h.replace(/\.html/,'-en.html'))}
  }
  function walk(root){
    if(root.nodeType===3){if(HE_RX.test(root.nodeValue)&&!typed(root)&&!skip(root.parentNode)){const t=tr(root.nodeValue);if(t!==root.nodeValue)root.nodeValue=t}return}
    if(root.nodeType!==1||skip(root))return;
    el1(root);
    const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeType===1?(/^(SCRIPT|STYLE)$/.test(n.tagName)||n.getAttribute('translate')==='no'?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT):(typed(n)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT)});
    for(let n=w.nextNode();n;n=w.nextNode()){if(n.nodeType===1)el1(n);else if(HE_RX.test(n.nodeValue)){const t=tr(n.nodeValue);if(t!==n.nodeValue)n.nodeValue=t}}
  }
  let started=false;
  window.i18nStart=()=>{
    if(started)return;started=true;
    const mo=new MutationObserver(rs=>{for(const r of rs){if(r.type==='childList')r.addedNodes.forEach(walk);else if(r.type==='characterData')walk(r.target);else if(!skip(r.target))el1(r.target)}});
    mo.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
    const done=()=>{walk(document.body);document.title=tr(document.title);document.documentElement.classList.remove('i18n-wait')};
    document.readyState==='loading'?document.addEventListener('DOMContentLoaded',done):done();
    setTimeout(()=>document.documentElement.classList.remove('i18n-wait'),2500);
    for(const f of['alert','confirm']){const o=window[f];window[f]=m=>o.call(window,tr(m))}
    const op=window.prompt;window.prompt=(m,d)=>op.call(window,tr(m),d==null?d:tr(d));
  };
})();
function setLang(l){try{localStorage.setItem('lookli-lang',l)}catch(e){}const u=new URL(location.href);u.searchParams.set('lang',l);location.replace(u.pathname+u.search+u.hash)}
