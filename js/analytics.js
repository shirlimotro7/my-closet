'use strict';
/* Visitor counter (Cloudflare Web Analytics): no cookies, no personal data, no cross-site tracking.
   Paste the site token from the Cloudflare dashboard below; while it is empty nothing is loaded. */
const CF_TOKEN='a1011445fc104997875dc34be5ad1faf';
if(CF_TOKEN&&/^https:/.test(location.protocol)&&!/localhost|127\.0\.0\.1/.test(location.hostname)){
  const s=document.createElement('script');s.defer=true;s.src='https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon',JSON.stringify({token:CF_TOKEN}));document.head.append(s);
}
