# BriefReady

**BriefReady** turns vague client project requests from chats, DMs, or emails into evidence-grounded project briefs, deliverables checklists, and prioritised clarification questions — ready to review, edit, and copy in under two minutes with **no login wall or setup wizard**.

---

## Core Grounding & Safety Rules

1. **Strict Evidence Rule:** A point can be marked **Confirmed** *only* when supported by an exact verbatim quote present in the client's pasted text. BriefReady never invents budgets, dates, scope, or assumptions.
2. **Deterministic Quote Verifier (`src/engine/quoteVerifier.ts`):** Every `Confirmed` (and `Unclear`) item is checked deterministically against the pasted text (exact case-sensitive or whitespace/punctuation-normalized verbatim substring). Any `Confirmed` item whose quote fails verification is **automatically downgraded to `Unclear`** with its unverified quote removed.
3. **Unresolved = `"To be confirmed"`:** Every unsettled field in the generated Draft Brief and Deliverables Checklist defaults to `"To be confirmed"`.
4. **Draft Framing & Known Limits:** A persistent `"Draft — review before sending"` banner and visible **Known Limits** notice clarify that BriefReady only reads what was written, cannot infer real client intent, may extract fewer points on very short/long/non-English messages, and is a drafting aid — not legal advice or a contract.

---

## Key Features

- **Immediate Workspace + 1-Click Samples:** Opens directly into a working split-view with three one-click samples (`"Build a modern website quickly"`, `"Need a simple logo and social media kit by Friday"`, and `"Make an app like Swiggy for my restaurant ASAP. I will give the menu."`).
- **Privacy Pre-Check & Local Mode:**
  - Automatically detects email addresses and phone numbers and offers a one-click **Mask emails & phone numbers** toggle before analysis.
  - **Local Mode** runs the deterministic Rule Layer + Vague-Term Lexicon 100% inside the browser so nothing leaves the device.
- **Quote Lock (Split-View):** Clicking any `Confirmed` or `Unclear` quote pill highlights and locks its exact substring inside the read-only Original Client Message panel.
- **Vague-Word Radar:** Flags ambiguous terms (`modern`, `simple`, `ASAP`, `quickly`, `like Swiggy`, etc.) with quick "pick one" clarification chips that sharpen client questions, plus a Dismiss option.
- **Decision Map:** Transparent settled vs. unsettled count across 7 core brief decisions (`Deliverables`, `Pages / Screens`, `Features`, `Content Owner`, `Timeline / Deadline`, `Revisions`, `Definition of Done`).
- **Assumption Jar:** Add working assumptions explicitly tagged `"Our assumption — needs approval"`, automatically turning each into a client confirmation question.
- **Editable Draft Brief, Checklist & Prioritised Questions:** Full inline editing, add/remove controls, and Blocker / Important / Nice to know grouping.
- **Copy & Print Export:** One-click **Copy Brief**, **Copy Checklist**, **Copy Client Questions**, **Copy All (Plain Text)**, and **Print / Save as PDF** (`@media print` stylesheet).

---

## Repository Structure

```text
├── api/
│   └── analyze.ts                # Stateless serverless endpoint (rate-limited, prompt-injection safe, zero DB/logging)
├── src/
│   ├── components/
│   │   ├── AssumptionJar.tsx
│   │   ├── ClientQuestionsPanel.tsx
│   │   ├── DraftBriefPanel.tsx
│   │   ├── EvidenceBreakdown.tsx
│   │   ├── ExportBar.tsx
│   │   ├── KnownLimitsNotice.tsx
│   │   ├── LabelBadge.tsx
│   │   ├── PastePrivacyPanel.tsx
│   │   ├── SourcePanel.tsx
│   │   └── VagueWordRadar.tsx
│   ├── data/
│   │   ├── lexicon.ts            # Vague-Term Radar lexicon & clarification options
│   │   ├── samples.ts            # One-click sample requests & test fixtures
│   │   └── templates.ts          # Decision Map definitions, Known Limits, & export formatters
│   ├── engine/
│   │   ├── analyzeClient.ts      # Client orchestrator (Local Mode / API + automatic local fallback)
│   │   ├── mergeAnalysis.ts      # Combines Rule + AI layers & runs Quote Verifier
│   │   ├── privacy.ts            # Email & phone detector and masker
│   │   ├── quoteVerifier.ts      # Deterministic verbatim Quote Verifier
│   │   ├── ruleAnalyzer.ts       # Rule Layer, Vague-Word scanner, Brief & Question builders
│   │   └── types.ts              # Shared TypeScript interfaces
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
└── tests/
    ├── apiAnalyze.test.ts
    ├── quoteVerifier.test.ts
    └── ruleAnalyzer.test.ts
```

---

## Local Setup & Scripts

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server (includes /api/analyze middleware)
npm run dev

# 3. Run unit tests
npm test

# 4. Typecheck & production build
npm run typecheck
npm run build
```

---

## Optional AI Layer & Deployment

BriefReady works out-of-the-box with **zero API keys** by falling back cleanly to the deterministic Rule Layer.

To enable the optional server-side AI extraction layer in `api/analyze.ts`, set one of the following environment variables on your host (never expose keys to the browser):

- `OPENAI_API_KEY` (optional: `OPENAI_MODEL`, `OPENAI_BASE_URL`)
- or `GEMINI_API_KEY` (optional: `GEMINI_MODEL`)

### Deploying to Vercel

1. Connect this repository to Vercel (Vite framework preset is auto-detected, and `api/analyze.ts` deploys automatically as a serverless function).
2. Optionally add `OPENAI_API_KEY` or `GEMINI_API_KEY` in Vercel Project Settings → Environment Variables.
3. Deploy — client text is never logged or persisted in any database.
