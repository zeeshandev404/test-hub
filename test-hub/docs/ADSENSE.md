# Google AdSense Readiness

Approval is Google's decision and is **not guaranteed**. This codebase is built to be review-ready:

## Already implemented
- Original educational content architecture (jobs, subjects, articles, current affairs) with clean navigation.
- Required policy pages: About, Contact, Privacy (with advertising/cookie disclosure), Terms, Editorial, Copyright, Content Sources.
- Configurable integration: `NEXT_PUBLIC_ADSENSE_CLIENT_ID` loads the AdSense script; `/ads.txt` is generated from the publisher ID; slot IDs are managed in Admin → Advertisement manager with per-placement enable/disable.
- Safe placements only (homepage, job/subject/article/past-paper pages). **No ads inside active exams, answer options, timers, submit buttons or typing inputs.** Exam/typing components contain no ad slots at all.
- No fake ads: if the publisher ID or a slot is unconfigured, nothing renders. No click encouragement anywhere.

## Your steps
1. Publish substantial original content first (import a verified MCQ bank, add articles/current affairs, upload genuine past papers). Thin/demo content is the most common rejection reason.
2. Apply at google.com/adsense with the production domain; add the verification snippet by setting `NEXT_PUBLIC_ADSENSE_CLIENT_ID=ca-pub-XXXX`.
3. After approval, create responsive ad units, paste slot IDs into Admin → Advertisement manager, and enable placements.
4. Add a consent management platform (e.g. Google's CMP) if you target EEA/UK users, and keep the Privacy Policy updated.
5. Never click your own ads or ask users to; invalid traffic risks permanent bans.
