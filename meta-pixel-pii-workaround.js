// ============================================================
// Meta Pixel — PII URL Sanitizer
// Author: @arianalytics
// Repo:   github.com/Arianajpg/meta-pixel-pii-workaround
//
// Problem: Some form builders (Typeform, Tally, survey tools)
// append user data to the URL after submission:
//   /thank-you/?FirstName=John&LastName=Doe&Email=john@mail.com
//
// Meta's pixel reads document.location at init time. If PII
// params are present, the event is flagged as a privacy
// violation and conversions are silently dropped.
//
// Solution: Strip PII params with history.replaceState()
// BEFORE fbq('init') runs — no page reload required.
// UTM params and other tracking params are preserved.
// ============================================================

!function(f,b,e,v,n,t,s){
  if(f.fbq)return;
  n=f.fbq=function(){
    n.callMethod ? n.callMethod.apply(n,arguments) : n.queue.push(arguments)
  };
  if(!f._fbq) f._fbq=n;
  n.push=n; n.loaded=!0; n.version='2.0'; n.queue=[];
  t=b.createElement(e); t.async=!0;
  t.src=v; s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)
}(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

// ------------------------------------------------------------
// STEP 1 — Define which params are considered PII
// Add or remove keys depending on your form builder's output
// ------------------------------------------------------------
var PII_PARAMS = [
  'FirstName', 'LastName', 'Email', 'Phone', 'PostalCode',
  'firstname', 'lastname', 'email', 'phone', 'postalcode',
  'fn', 'ln', 'em', 'ph', 'zp'
];

// ------------------------------------------------------------
// STEP 2 — Scan the current URL for PII params
// Non-PII params (e.g. utm_source, utm_campaign) are kept
// ------------------------------------------------------------
var params  = new URLSearchParams(window.location.search);
var hadPII  = false;

PII_PARAMS.forEach(function(key) {
  if (params.has(key)) {
    params.delete(key);
    hadPII = true;
  }
});

// ------------------------------------------------------------
// STEP 3 — Rewrite the browser URL without a page reload
// This must run BEFORE fbq('init') — Meta reads the URL
// at initialization time, not at track() time
// ------------------------------------------------------------
if (hadPII) {
  var cleanSearch = params.toString() ? '?' + params.toString() : '';
  var cleanUrl    = window.location.protocol + '//'
                  + window.location.hostname
                  + window.location.pathname
                  + cleanSearch;
  history.replaceState(null, document.title, cleanUrl);
}

// ------------------------------------------------------------
// STEP 4 — Initialize pixel on the sanitized URL
// Replace YOUR_PIXEL_ID with your actual Meta Pixel ID
// ------------------------------------------------------------
fbq('init', 'YOUR_PIXEL_ID');
fbq('set', 'agent', 'tmgoogletagmanager', 'YOUR_PIXEL_ID');
fbq('track', 'PageView');
