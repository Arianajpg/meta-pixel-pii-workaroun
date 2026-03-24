# Meta Pixel · PII URL Sanitizer

**Author:** [@arianalytics](https://www.instagram.com/arianalytics)  
**Topic:** Meta Pixel · GTM · Privacy Compliance

---

## The Problem

Some form builders (Typeform, Tally, JotForm, survey tools) append user data to the URL after a submission:

```
/thank-you/?FirstName=John&LastName=Doe&Email=john@mail.com
```

Meta's pixel captures `document.location` **at initialization time**. If PII parameters are present in the URL, Meta flags the event as a privacy violation and your conversions are **silently dropped** with no visible error in the browser.

---

## Why the Common Fix Doesn't Work

A frequently suggested workaround passes a clean URL in the fourth argument of `fbq()`:

```js
fbq('track', 'PageView', {}, { page_location: cleanUrl }); // ❌
```

This does **not** work. The fourth argument is reserved for `eventID` (server-side deduplication only). Meta ignores it for URL sanitization — the pixel has already read the raw URL at `init` time, before this line ever runs.

---

## The Solution

Rewrite the browser URL using `history.replaceState()` **before** `fbq('init')` is called. This updates `document.location` in memory with no page reload, so when the pixel initializes it reads a clean URL.

UTM parameters and all other non-PII tracking params are preserved.

```
Raw URL   →  /thank-you/?FirstName=John&LastName=Doe&utm_source=ig
Clean URL →  /thank-you/?utm_source=ig
```

---

## The Complete Code

This is the full tag as it should be placed in GTM as a **Custom HTML tag**. Replace `YOUR_PIXEL_ID` with your actual Meta Pixel ID (appears in two places).

```html
<script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');

// 1. Define PII parameters to strip from the URL
var PII_PARAMS = [
  'FirstName', 'LastName', 'Email', 'Phone', 'PostalCode',
  'firstname', 'lastname', 'email', 'phone', 'postalcode',
  'fn', 'ln', 'em', 'ph', 'zp'
];

// 2. Remove only PII params — preserves UTMs and other tracking params
var params = new URLSearchParams(window.location.search);
var hadPII = false;
PII_PARAMS.forEach(function(key) {
  if (params.has(key)) {
    params.delete(key);
    hadPII = true;
  }
});

// 3. Rewrite browser URL BEFORE fbq('init') reads it — no page reload
if (hadPII) {
  var cleanSearch = params.toString() ? '?' + params.toString() : '';
  var cleanUrl = window.location.protocol + '//' +
                 window.location.hostname +
                 window.location.pathname +
                 cleanSearch;
  history.replaceState(null, document.title, cleanUrl);
}

// 4. Initialize pixel — history.replaceState handles PII before this runs
fbq('init', 'YOUR_PIXEL_ID');
fbq('set', 'agent', 'tmgoogletagmanager', 'YOUR_PIXEL_ID');
fbq('track', 'PageView');
</script>
<noscript>
  <img height="1" width="1" style="display:none"
       src="https://www.facebook.com/tr?id=YOUR_PIXEL_ID&ev=PageView&noscript=1"/>
</noscript>
```

---

## Files

| File | Description |
|------|-------------|
| `meta-pixel-pii-workaround.js` | The sanitized pixel init script |

---

## Usage in GTM

**1.** In GTM, create a new **Custom HTML tag**

**2.** Paste the full code block above (with `<script>` tags included)

**3.** Replace both instances of `YOUR_PIXEL_ID` with your actual Meta Pixel ID

**4.** Set the trigger to fire on the **thank-you / confirmation page** where PII params appear

**5.** Make sure this tag fires **before** any other Meta Pixel tags on the same page

> **Important:** Test in GTM Preview mode before publishing. Open Tag Assistant and verify the URL is already clean when the pixel fires.

---

## Customizing PII Parameters

The `PII_PARAMS` array defines which query parameters are stripped. Adjust it to match your form builder's output:

```js
var PII_PARAMS = [
  'FirstName', 'LastName', 'Email', 'Phone', 'PostalCode',
  'firstname', 'lastname', 'email', 'phone', 'postalcode',
  'fn', 'ln', 'em', 'ph', 'zp'
];
```

Common form builder patterns:

| Form Builder | Typical PII params |
|---|---|
| Typeform | `email`, `name` |
| Tally | Custom field names |
| JotForm | `q3_email`, `q4_name` (numbered) |
| Survey tools | Varies · inspect your URL |

---

## How It Works · Step by Step

```
Page loads with PII in URL
        │
        ▼
fbevents.js loads asynchronously
        │
        ▼
PII_PARAMS scanned against URLSearchParams      ← STEP 1
        │
        ▼
hadPII = true → history.replaceState() runs     ← STEP 2
URL rewritten in memory, no reload, user sees nothing
        │
        ▼
fbq('init', 'PIXEL_ID')                         ← STEP 3
Meta reads document.location → clean URL ✅
        │
        ▼
fbq('set', 'agent', 'tmgoogletagmanager', ...)  ← identifies GTM as the source
        │
        ▼
fbq('track', 'PageView')
Conversion recorded · no PII · no violation ✅
```

---

## Related Content

Follow [@arianalytics](https://www.instagram.com/arianalytics) for more practical GTM and GA4 implementation guides.

---

## License

MIT · free to use and adapt with attribution.
