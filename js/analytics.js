'use strict';
/* Visitor counter (Cloudflare Web Analytics): no cookies, no personal data, no cross-site tracking.
   Paste the site token from the Cloudflare dashboard below; while it is empty nothing is loaded. */
const CF_TOKEN='a1011445fc104997875dc34be5ad1faf';
if(CF_TOKEN&&/^https:/.test(location.protocol)&&!/localhost|127\.0\.0\.1/.test(location.hostname)){
  const s=document.createElement('script');s.defer=true;s.src='https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon',JSON.stringify({token:CF_TOKEN}));document.head.append(s);
}
/* Google tag (Google Ads): tells Google Ads which ad clicks led to a visit or a sign-up (the welcome page). */
const GTAG_ID='G-E07VDB6FJG';
if(GTAG_ID&&/^https:/.test(location.protocol)&&!/localhost|127\.0\.0\.1/.test(location.hostname)){
  const g=document.createElement('script');g.async=true;g.src='https://www.googletagmanager.com/gtag/js?id='+GTAG_ID;document.head.append(g);
  window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};
  gtag('js',new Date());gtag('config',GTAG_ID);
  if(/welcome\.html$/.test(location.pathname))gtag('event','login',{method:'Google'});
}
