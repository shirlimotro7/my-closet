'use strict';
/* A device can opt out of the anonymous usage counting: settings, or a link with ?me=1 (?me=0 turns it back on).
   The owner uses it so her own use is not counted. */
try{const m=new URLSearchParams(location.search).get('me');if(m==='1')localStorage.setItem('lookli-noanalytics','1');if(m==='0')localStorage.removeItem('lookli-noanalytics')}catch(e){}
const NO_ANALYTICS=(()=>{try{return localStorage.getItem('lookli-noanalytics')==='1'}catch(e){return false}})();
/* Visitor counter (Cloudflare Web Analytics): no cookies, no personal data, no cross-site tracking.
   Paste the site token from the Cloudflare dashboard below; while it is empty nothing is loaded. */
const CF_TOKEN='a1011445fc104997875dc34be5ad1faf';
if(!NO_ANALYTICS&&CF_TOKEN&&/^https:/.test(location.protocol)&&!/localhost|127\.0\.0\.1/.test(location.hostname)){
  const s=document.createElement('script');s.defer=true;s.src='https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon',JSON.stringify({token:CF_TOKEN}));document.head.append(s);
}
/* Google tag (Google Ads): tells Google Ads which ad clicks led to a visit or a sign-up (the welcome page). */
const GTAG_ID='G-E07VDB6FJG';
if(!NO_ANALYTICS&&GTAG_ID&&/^https:/.test(location.protocol)&&!/localhost|127\.0\.0\.1/.test(location.hostname)){
  const g=document.createElement('script');g.async=true;g.src='https://www.googletagmanager.com/gtag/js?id='+GTAG_ID;document.head.append(g);
  window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};
  gtag('js',new Date());gtag('config',GTAG_ID);
  if(/welcome\.html$/.test(location.pathname))gtag('event','login',{method:'Google'});
}
