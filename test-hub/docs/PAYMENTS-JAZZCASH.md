# Rs. 100 Guess Paper + JazzCash — Zero-Cost Setup Guide

Zeeshan ke liye simple steps. **Poora system free hai**: code, database (free MongoDB Atlas),
hosting (free tiers) aur AI (rule-based default, koi paid API nahi). Ek hi cheez free nahi hai,
aur ye sach pehle din se clear rakho:

> **JazzCash har transaction par commission kaat-ta hai.** Setup free hai, lekin har Rs. 100 ki
> sale mein se JazzCash apna hissa (merchant agreement mein likha hota hai, aam taur par kuch
> percent) kaat kar baqi paisay aap ke account mein bhejta hai. Yani aap ko har sale par
> Rs. 100 se kam milein ge. Exact rate JazzCash approval ke waqt batata hai — agreement par
> sign karne se pehle rate confirm kar lena.

## System kaise kaam karta hai (already built)

1. Student job/post choose karta hai, **5 sawal free preview** mein dekhta hai (jawab nahi dikhte).
2. "Unlock — Rs. 100 with JazzCash" dabata hai. Login lazmi hai.
3. Hamara server ek **order** banata hai aur signed form ke saath student ko JazzCash ki
   hosted checkout page par bhej deta hai. Card/wallet ki details sirf JazzCash leta hai,
   hamari website kabhi nahi.
4. JazzCash result wapas hamare server ko bhejta hai. Server **secure hash, amount aur
   transaction reference** verify karta hai — tab hi paper unlock hota hai. Browser ki
   "paid" screen par kabhi bharosa nahi kiya jata.
5. Duplicate callback aaye to bhi paper ek hi dafa unlock hota hai (idempotent).
6. Admin panel mein **orders / payments / entitlements** aur revenue nazar aata hai.
7. Guess paper hamesha **prediction** likha hota hai — syllabus weightage + past-paper
   pattern + hamara MCQ bank. Leaked ya guaranteed ka dawa kahin nahi hai.

Jab tak JazzCash env vars set nahi hote, buy button saaf message deta hai ke payments abhi
configured nahi hain. Koi fake success nahi hota.

## Step 1 — Sandbox (testing) account, free

1. https://sandbox.jazzcash.com.pk par sign up karo (Google sign-up option bhi hota hai).
2. Login ke baad **Sandbox Testing** mein apna **Return URL** likho:
   `https://<aapki-api-domain>/api/payments/jazzcash/return`
   (local testing ke liye JazzCash ki guide follow karo; return URL HTTPS hona chahiye live par).
3. **Generate Credentials** dabao. Teen cheezein milein gi:
   - **Merchant ID** (maslan `MC12345`)
   - **Password**
   - **Integrity Salt** (ye secret hai — hash signing ki key)
4. Ye teenon cheezein **kabhi chat, email ya code mein mat bhejna.** Sirf hosting ke
   environment variables mein daalni hain (Step 3).

## Step 2 — Asli (live) merchant account

Sandbox ke baad live paisay lene ke liye JazzCash merchant account chahiye:

1. JazzCash Business / merchant onboarding se apply karo (jazzcash.com.pk par business
   section, ya JazzCash helpline/branch se online merchant account ka poochho).
2. Aam taur par ye documents maange jate hain — JazzCash ki final list hi maani jayegi:
   - **CNIC** (front/back copy)
   - **NTN** ya business proof (agar sole proprietor ho to apne naam ka NTN; JazzCash
     kabhi kabhi chhote online merchants ko baghair registered business ke bhi onboard
     karta hai — apply karte waqt confirm karna)
   - **Bank account** settlement ke liye (paisay yahin aayein ge), account title CNIC/business
     se match kare
   - **Live website HTTPS par**, jismein ye pages hon: Privacy Policy, Terms, **Refund
     Policy**, Contact — ye sab Test Hub mein pehle se bane hue hain
     (`/privacy`, `/terms`, `/refund-policy`, `/contact`)
   - Website par product aur price saaf likhi ho (Rs. 100 guess paper — page par likha hai)
3. JazzCash team website review karti hai, phir **live Merchant ID, Password aur Integrity
   Salt** deti hai. Sandbox aur live credentials alag hote hain.
4. Commission rate aur settlement schedule (paisay kitne din mein bank mein aayein ge)
   agreement mein confirm karna.

## Step 3 — Environment variables (hosting dashboard mein)

API server (Render) ke Environment section mein ye set karo. Code change ki zaroorat nahi:

```
JAZZCASH_MERCHANT_ID=MCxxxxx
JAZZCASH_PASSWORD=xxxxxxxx
JAZZCASH_INTEGRITY_SALT=xxxxxxxx
JAZZCASH_ENV=sandbox            # testing ke liye; live par: production
JAZZCASH_RETURN_URL=https://<api-domain>/api/payments/jazzcash/return
API_PUBLIC_URL=https://<api-domain>
FRONTEND_URL=https://<website-domain>
```

- `JAZZCASH_RETURN_URL` wahi rakho jo JazzCash sandbox/merchant dashboard mein likha hai.
- Live jaate waqt sirf teen credentials live wale se badlo aur `JAZZCASH_ENV=production`
  kar do. Bas.

## Step 4 — Sandbox mein test karo

1. Website par login karo, kisi job ka guess paper preview kholo, buy dabao.
2. JazzCash sandbox page par JazzCash ki guide mein diya gaya **test mobile account**
   number aur OTP use karo (guide mein likha hota hai).
3. Success par tum wapas `/payment-result` page par aao ge aur paper unlock ho jayega.
4. Ye cases bhi test karo: payment cancel/fail (paper unlock nahi hona chahiye),
   aur admin panel mein order `paid` + revenue Rs. 100 nazar aana chahiye.

## Step 5 — Live

1. Live credentials env vars mein daalo, `JAZZCASH_ENV=production`, redeploy karo.
2. Khud ek asli Rs. 100 ki purchase karke dekho: paper unlock, admin mein order,
   aur settlement bank account mein JazzCash ke schedule ke mutabiq.
3. Refund maangne wale student ke liye `/refund-policy` wala tareeqa follow karo;
   refund JazzCash merchant portal se process hota hai.

## Local test mode (sirf apne computer par)

Baghair JazzCash account ke flow test karne ke liye API ko is env ke saath chalao:

```
PAYMENTS_TEST_MODE=true
```

Phir buy karne par order test mode mein complete ho jata hai (koi asli paisa nahi chalta).
Ye mode **production mein khud-ba-khud band ho jata hai** (`NODE_ENV=production` ya
`JAZZCASH_ENV=production` par kaam nahi karta), taake live site par koi free unlock na kar sake.
Live hosting par ye variable kabhi set mat karna.

## Free AI — kharcha zero kaise rehta hai

- **Default (Rs. 0):** guess paper rule-based banta hai — syllabus ki percentage weightage
  ke hisaab se hamare verified MCQ bank se sawal chune jate hain. Koi API call nahi,
  koi kharcha nahi. Yehi Rs. 100 wale paper ka engine hai.
- **Optional free-tier AI:** syllabus analysis / AI assistant ke liye kisi free-tier
  OpenAI-compatible provider ki key laga sakte ho, maslan:
  - **Google Gemini** (AI Studio se free key): `AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`,
    `AI_MODEL=` koi free-tier Gemini model
  - **Groq** (free tier): `AI_BASE_URL=https://api.groq.com/openai/v1`, `AI_MODEL=` koi Groq model
  - Free tiers ki limits (requests/minute, requests/day) provider waqt ke saath badalta
    rehta hai — key banate waqt unki site par current limit dekh lena. Limit khatam ho to
    system rule-based par wapas aa jata hai, website band nahi hoti.
- Key sirf env var mein: `AI_API_KEY=...`. Key na ho to bhi sab chalta hai, sirf AI
  assistant "not configured" kehta hai.

## Baqi zero-cost hisse

- **Database:** MongoDB Atlas ka free M0 cluster — orders/payments/entitlements wahi
  store hote hain, alag kharcha nahi.
- **Hosting:** Render free (API) + Vercel free (web), jaisa pehle se set hai.
- **AdSense:** alag earning hai, uska guide `docs/ADSENSE.md` mein hai.
