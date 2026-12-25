# HireSight audit (public-safe)

Audited: default branch at `3ac59a5` (product code unchanged since). No other product branches exist. Verified 2026-12-25.
Evidence for every component, store, endpoint, screen and route is in `model/elements.json` and `model/relations.json`; `node tools/check-model.mjs` reconciles them with `tools/inventory.mjs`.

## The product in plain words

A recruiter adds a job description and at least three resume PDFs. HireSight returns the resumes in order of how closely each reads to the job, then adds matched skills, missing skills, experience and a short reason for each. Runs are saved to the account and can be exported.

People: **recruiter** (the only signed-in role), **visitor** (landing, legal, contact), **candidate** (never uses the product; their resume is its input). There is no role system: "Admin" is a screen of the signed-in account's own totals.

## Parts

- **Web app** (Next.js 16, React 19): 12 screens, 15 components. It talks to Firebase Authentication and Cloud Firestore directly.
- **Server routes**: 7 `POST` handlers. None writes to the database.
- **Stores**: Firestore `users` and `history`; tab `sessionStorage`; browser `localStorage`.
- **Outside services**: Firebase, Gemini 2.5 Flash, the public host of the Universal Sentence Encoder, Gmail SMTP, Web3Forms, IBM watsonx Assistant web chat, Vercel.
- **Jobs, queues, schedules, webhooks**: none found.
- **Environment names**: 17, listed in `model/inventory.json`.
- **Environments**: production on Vercel from `main` (GitHub deployment records show `main` commits deployed to Production); local development. No staging configuration in the repository.

## Flows traced

1. **Sign in / sign up**: `login/page.jsx handleSubmit, handleSocialLogin` → Firebase Auth → `setDoc(users/uid)` on first use → `SystemInitLoader` → `/dashboard`; `AuthGuard onAuthStateChanged` on guarded screens.
2. **Add documents**: `dashboard/page.jsx handleJDUpload` → `api/parse-pdf`; `handleResumeUpload` → `api/upload-resume` (pdf2json), one file at a time; text is held in React state.
3. **Rank**: `computeRanking` → `api/quick-rank` → `use.load()` → embed job and each resume → `cosineSimilarity` → duplicate flag → sort → `sessionStorage` → `/results`.
4. **Explain, save, tell**: `results/page.jsx fetchAiAnalysis` → `api/ai-analysis` → `getNextApiKey` → Gemini → merge by id → `saveToHistory` (`history`) → `sendRankingEmail` → `api/send-notification` → Gmail.
5. **Tidy the job description**: `handleImproviseJD` → `api/optimize-jd` → Gemini → text box replaced.
6. **Reopen a run**: `history/page.jsx` query by `userId` → `handleView` → `sessionStorage` → `/results`, no model call.
7. **Export or delete**: `settings/page.jsx handleExportData, handleDeleteAllHistory, handleDeleteAccount`.
8. **Export a ranking**: `results/page.jsx exportCSV, exportPDF`, in the browser.

## How ranking really works

- The order comes from cosine similarity alone (`api/quick-rank`). The model's analysis is added afterwards and does not change any score or rank on screen.
- The 0.1 experience bonus and combined score exist only in `api/analyze-resumes`, which no screen calls.
- The encoder runs on the server, in JavaScript, and its files are fetched from a public host when a request loads the model.
- Quick rank returns up to 2,000 characters of each resume; the model sees the first 1,500 of each and 3,000 of the job.
- If the model call fails, `api/ai-analysis` answers with `success: false` and placeholder skills; the results page treats that as a finished analysis, shows "Complete" and saves the run.
- If the request to that route itself fails (network error or a non-JSON reply), the page shows "Basic mode" and neither saves the run nor sends the email.

## Claims against the code

| Claim (where) | Status | What the code does |
|---|---|---|
| Semantic matching with sentence embeddings (README, site) | Built | `api/quick-rank` |
| "Score merger: semantic + AI + bonus" (README diagram) | Partial | Only in the unused `api/analyze-resumes` |
| "Browser-based ML" (README acknowledgments) | Not supported | Embeddings are computed on the server |
| Gemini skill extraction and insights | Built | `api/ai-analysis` |
| Round-robin across 7 keys | Built | `lib/apiKeyManager.js`; per server instance, no retry |
| "Unlimited" throughput | Not supported | No queue or scaling logic |
| Under 5 seconds for 10 resumes; 95% accuracy; 99% satisfaction; 1K+ resumes; 10x faster; 99.9% uptime | Not supported | No measurement in the repository |
| Recruiters spend 23+ hours per hire; 89% cost reduction (README, docs) | Not supported | External figures, not product behaviour |
| "Real-time database" | Partial | One-off reads; no live listeners |
| ATS and HR integrations, robust API (landing) | Not supported | No public API or integration; the Admin API tab is a placeholder |
| Ranking by keyword matching; keywords extracted from the job on upload (dashboard text) | Not supported | Upload only reads text; the order uses embeddings alone |
| Keyboard shortcuts (help page) | Not supported | No keyboard handler exists for them |
| Head-to-head comparison, card and table views (README) | Built | `results/page.jsx` |
| Team features (admin) | Planned | "Coming soon" |
| Weekly digest and product update emails (settings) | Planned | Switches are saved; nothing sends them |
| Admin percentage changes | Not supported | Fixed text |
| Landing dashboard names and figures | Illustrative | Sample data in components |
| "IBM Watson" assistant | Built (hosted) | IBM watsonx Assistant web chat widget; its answers are not in this repository |

## Where docs, code and the live site disagree

- README and the email link use `hiresight-delta.vercel.app`; the site given for this work is `hiresight.innoshay.com`. Both answer.
- README's API table says `upload-resume` stores in Firestore; the route stores nothing.
- README lists a `LICENSE` file; there is none.
- README's project structure omits admin, settings, help, contact, legal pages and `parse-pdf` / `ai-analysis`.
- README's Firebase variables include a measurement id the code never reads.
- README's diagram shows one scoring path; the screens use two calls (quick rank, then analysis).

## Unused and dead code

`api/analyze-resumes`; the dashboard's `sendRankingEmail`; packages `@google/generative-ai`, `pdf-parse`, `multer`, `form-data`, `dotenv`.

## Gaps

- No automated tests. No pipeline file in the repository.
- A production build stops at prerender without Firebase settings.

## Baseline before the Atlas (commit `3ac59a5`)

- `npm ci`: succeeds (523 packages).
- `tsc --noEmit`: passes.
- `eslint`: fails, 25 errors and 27 warnings.
- `next build`: fails without environment variables; succeeds (19 pages) with placeholder Firebase values.
- Tests: none exist.

## Not seen

Signed-in screens on the live site (no account was created); Firebase console settings; Vercel project settings; the chat assistant's configuration; real model responses (no live calls were made).

## Open questions

- Is `api/analyze-resumes` meant to replace the two-call flow, or to be removed?
- Should the model's judgement ever change the order?
- Which domain is the canonical one?
