# Meta Pixel — PII URL Sanitizer

**Author:** [@arianalytics](https://www.instagram.com/arianalytics)  
**Topic:** Meta Pixel · GTM · Privacy Compliance

---

## The Problem

Some form builders (Typeform, Tally, JotForm, survey tools) append user data to the URL after a submission:

```
/thank-you/?FirstName=John&LastName=Doe&Email=john@mail.com
```

Meta's pixel captures `document.location` **at initialization time**. If PII parameters are present in the URL, Meta flags the event as a privacy violation — and your conversions are **silently dropped** with no visible error.

---

## Why the Common Fix Doesn't Work

A frequently suggested workaround passes a clean URL in the fourth argument of `fbq()`:

```js
fbq('track', 'PageView', {}, { page_location: cleanUrl }); // ❌
```

This does **not** work. The fourth argument is reserved for `eventID` (server-side deduplication). Meta ignores it for URL sanitization — the pixel has already read the raw URL at `init` time, before this line ever runs.

---

## The Solution

Rewrite the browser URL using `history.replaceState()` **before** `fbq('init')` is called. This updates `document.location` in memory with no page reload, so when the pixel initializes it reads a clean URL.

UTM parameters and other non-PII tracking params are preserved.

```
Raw URL  →  /thank-you/?FirstName=John&LastName=Doe&utm_source=ig
Clean URL →  /thank-you/?utm_source=ig
```

---

## Files

| File | Description |
|------|-------------|
| `meta-pixel-pii-workaround.js` | The sanitized pixel init script |

---

## Usage in GTM

1. In GTM, create a new **Custom HTML tag**
2. Paste the contents of `meta-pixel-pii-workaround.js` inside `<script>` tags
3. Replace `YOUR_PIXEL_ID` with your actual Meta Pixel ID (appears twice)
4. Set the trigger to fire on the **thank-you / confirmation page** where PII params appear
5. Make sure this tag fires **before** any other Meta Pixel tags on the same page

> **Important:** Test in GTM Preview mode before publishing. Verify the URL shown in Tag Assistant is already clean when the pixel fires.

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
| Survey tools | Varies — inspect your URL |

---

## How It Works — Step by Step

```
Page loads with PII in URL
        │
        ▼
fbevents.js loads asynchronously
        │
        ▼
PII_PARAMS scanned against URLSearchParams  ← STEP 1
        │
        ▼
history.replaceState() rewrites URL in memory  ← STEP 2
(no reload, user sees nothing)
        │
        ▼
fbq('init', 'PIXEL_ID')  ← STEP 3
Meta reads document.location → clean URL ✅
        │
        ▼
fbq('track', 'PageView')
Conversion recorded without PII violation ✅
```

---

## Related Content

Follow [@arianalytics](https://www.instagram.com/arianalytics) for more practical GTM and GA4 implementation guides.

---

## License

MIT — free to use and adapt with attribution.
