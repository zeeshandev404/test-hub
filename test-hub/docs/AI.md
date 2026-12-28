# AI Integration

Provider abstraction lives in `apps/api/src/services/ai.ts`. Any OpenAI-compatible endpoint works.

## Configure
```
AI_PROVIDER=openai-compatible
AI_API_KEY=sk-...
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai   # free-tier Gemini (OpenAI-compatible)
# or Groq free tier: AI_BASE_URL=https://api.groq.com/openai/v1
AI_MODEL=<a free-tier model name for that provider>
```
Keys stay server-side; the frontend never sees them. Requests are rate-limited, time-boxed, schema-validated (Zod) and logged to the `aiUsage` collection with token counts for cost tracking.

## Features
- Syllabus PDF/text analysis → subjects, topics, suggested distribution (editable preview; never silently assumed).
- Educational assistant (`/ai-assistant`) with a not-an-official-source disclaimer.
- Study-plan generation.

## Without a key
Everything degrades gracefully and says so: syllabus analysis falls back to a labelled rule-based parser, study plans use a rule-based generator, the assistant returns a clear "not configured" message. Core MCQ practice, exams, typing and rule-based guess papers never depend on AI. AI-drafted questions, if you add them, must be stored with `contentOrigin: "ai"` and reviewed before verification.

## Zero-cost rule
No paid AI anywhere. The Rs. 100 guess paper is generated rule-based from syllabus weightage
and the verified MCQ bank — no API call, no cost. AI keys above are optional free-tier keys
(Gemini/Groq); their free limits change over time, so check the provider's current limits when
creating a key. When the limit is hit or no key is set, everything falls back to rule-based
paths and the site keeps working. See docs/PAYMENTS-JAZZCASH.md.
