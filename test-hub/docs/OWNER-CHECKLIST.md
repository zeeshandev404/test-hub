# Test Hub — Owner Checklist (Zeeshan ke liye)

Ye list woh sab kaam hain jo **sirf aap** kar sakte hain, kyunke in mein aap ke
accounts, passwords aur documents lagte hain. Code wala hissa tayyar hai.
Har step order se karo; jahan atak jao, screenshot bhej do (passwords kabhi nahi).

> **Golden rule:** koi bhi password, connection string ya secret key chat, email
> ya screenshot mein kabhi mat bhejna. Ye sirf hosting/Atlas/JazzCash ke apne
> panels mein likhi jati hain.

---

## Pehle ye batao (info chahiye, phir sahi rasta milega)

1. Hostinger ka plan konsa hai — **Shared / Cloud / VPS / Node.js hosting**?
   (hPanel mein plan ka naam likha hota hai, wahi bata do.)
2. Domain name kya hai (maslan `testhub.pk`)? Agar abhi nahi liya to ye bhi bata do.
3. Plan mein **Node.js app** ka option hai ya nahi? (hPanel → Advanced / Website
   section mein "Node.js" dhundo.)
4. GitHub par code push ho gaya hai ya abhi baqi hai? (repo: `zeeshandev404/test-hub`)

In jawabon se decide hoga: sab kuch Hostinger par, ya web Hostinger + API free
Render par, ya poora free rasta (Vercel + Render). Teeno ke steps
`docs/DEPLOYMENT.md` mein likhe hain.

---

## Code mein ho gaya (aap ko kuch nahi karna)

- Poori website + admin panel + Rs. 100 JazzCash guess paper system (5 sawal free
  preview, payment verify ho kar hi unlock, admin mein orders/revenue).
- Privacy, Terms, **Refund Policy**, Contact pages (JazzCash aur AdSense dono ke liye lazmi).
- AdSense-ready code: publisher ID lagte hi ads + `ads.txt` khud ban jata hai.
- Free AI setup: baghair key ke rule-based chalta hai (Rs. 0); chaaho to free-tier
  Gemini/Groq key lag sakti hai.
- Docker files (VPS ke liye), Render free blueprint, Vercel config — sab tayyar.
- Demo MCQs "demonstration" likh kar alag rakhe hain; asli data aap import karoge.

## Sirf aap kar sakte hain (order se)

### 1. GitHub par code push karo
1. Apne PC par project folder kholo, push wali file chalao (ya GitHub Desktop se
   `zeeshandev404/test-hub` repo mein push karo).
2. GitHub par repo khol kar confirm karo ke files nazar aa rahi hain.
3. `.env` file kabhi push mat karna (wo gitignore mein hai, khud-ba-khud rukti hai).

### 2. MongoDB Atlas free database banao (10 minute)
1. mongodb.com/atlas par sign up karo → **Create** → **M0 Free** cluster.
   Region Pakistan ke qareeb rakho (Mumbai ya Singapore).
2. **Database Access** → naya user banao, strong password rakho, password apne
   paas mehfooz likh lo (chat mein mat bhejna).
3. **Network Access** → **Allow access from anywhere** (`0.0.0.0/0`) — hosting ke
   IP badalte rehte hain, is liye ye lazmi hai; hifazat strong password se hoti hai.
4. **Connect → Drivers** se connection string copy karo. Us mein `<password>` ki
   jagah apna password aur `?` se pehle `/testhub` lagao. Ye string sirf hosting
   panel mein `MONGODB_URI` mein jayegi.

### 3. Hosting par env variables set karo
Naam neeche diye hain, values aap apne panels mein likhoge:
- **Hostinger (Node.js app / VPS):** hPanel → Node.js app → Environment variables;
  VPS par root `.env` file (`.env.example` copy karke).
- **Render (API):** service → Environment. **Vercel (web):** Project → Settings →
  Environment Variables.

API ke liye lazmi: `MONGODB_URI`, `JWT_SECRET`, `REFRESH_TOKEN_SECRET`
(dono long random strings), `FRONTEND_URL` (website ka address),
`NODE_ENV=production`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (sirf pehli dafa, step 4).
Web ke liye: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL`.
Baad mein, jab accounts ban jayen: JazzCash wale 6 naam, `AI_API_KEY` (free),
`NEXT_PUBLIC_ADSENSE_CLIENT_ID`, `RESEND_API_KEY` (email ke liye).
Poori table `docs/DEPLOYMENT.md` mein hai.

### 4. Admin account banao
1. Pehli deploy se pehle `ADMIN_EMAIL` + `ADMIN_PASSWORD` set karo — pehli boot
   par admin account khud ban jata hai.
2. Website par admin login karke check karo.
3. Phir hosting panel se **`ADMIN_PASSWORD` delete kar do** aur redeploy karo.
   (Account ban chuka hai; password env mein rehna khatra hai.)

### 5. JazzCash — pehle sandbox, phir live
Poora guide: `docs/PAYMENTS-JAZZCASH.md`. Short mein:
1. sandbox.jazzcash.com.pk par free sign up, Return URL likho
   (`https://<api-domain>/api/payments/jazzcash/return`), credentials generate karo.
2. Teen credentials (Merchant ID, Password, Integrity Salt) hosting env mein
   daalo, `JAZZCASH_ENV=sandbox` rakho, test purchase karke dekho.
3. Live ke liye JazzCash merchant account apply karo — aam taur par **CNIC, NTN/
   business proof, bank account** aur HTTPS par live website maangi jati hai.
4. Live credentials milne par env badlo, `JAZZCASH_ENV=production` karo, khud ek
   asli Rs. 100 purchase karke settlement check karo.
5. Yaad rakho: JazzCash har Rs. 100 sale par commission kaat-ta hai; exact rate
   agreement mein confirm karna.

### 6. Asli content daalo (admin panel se)
1. Admin → MCQ import: CSV/Excel template download karo, asli verified MCQs
   bhar kar import karo (preview + duplicate check khud hota hai).
2. Asli past papers upload karo, source likho, publish karo. Demo MCQs ko
   asli samajh kar mat chhodo — ya delete karo ya verified se badlo.
3. Jobs/syllabus check karo ke dates aur pattern sahi hain.

### 7. AdSense apply karo (website live + asli content ke baad)
1. Pehle asli content live karo — khaali/demo site sab se aam rejection ki wajah hai.
2. google.com/adsense par apne domain se apply karo (`docs/ADSENSE.md`).
3. Approval ke baad publisher ID `NEXT_PUBLIC_ADSENSE_CLIENT_ID` mein daalo,
   ad units bana kar slot IDs Admin → Advertisement manager mein lagao.
4. Apne ads par khud kabhi click mat karna — account hamesha ke liye band ho sakta hai.

### 8. Roz / haftay ka admin routine
- **Roz (5 min):** Admin dashboard — naye orders/payments dekho, koi payment
  `pending` par atki to JazzCash portal se mila kar dekho; contact messages ka jawab do.
- **Refund maange to:** `/refund-policy` wala tareeqa follow karo; refund JazzCash
  merchant portal se process hota hai, phir admin mein order note kar do.
- **Haftay mein:** naye jobs/notifications add karo, current affairs/article daalo,
  MCQ bank barhao, Atlas ka backup check karo (free tier mein manual `mongodump`
  ya Atlas snapshots jo available hon).
- **Har mahine:** JazzCash settlement bank statement se milao; AdSense earnings
  dekho; env secrets kahin leak to nahi hue, ye soch lo.

---

## Atak jao to

Screenshot bhejo (password/secret wala hissa chhupa kar) aur batao kis step par
ho. Code ki taraf se jo bhi change chahiye hoga, wo yahin se ho jayega — aap ko
sirf apne accounts wale steps karne hain.
