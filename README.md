# FAQ Chatbot with Human Handoff

[![Tests](https://github.com/rjraven/faq-bot/actions/workflows/ci.yml/badge.svg)](https://github.com/rjraven/faq-bot/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-000000)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6)
![Postgres](https://img.shields.io/badge/Postgres-Supabase-3ECF8E)

A customer chatbot that answers **only from a business's own FAQ**. When it doesn't know, it **doesn't guess**: it asks for the customer's email and saves the question for a human. Staff see the open questions on a password-protected page and click **Resolved** when done.

It comes set up as **Toledo Bike Repair** (a made-up bike shop in Toledo City, Cebu, with 25 FAQs on prices, hours, booking and warranty). Any business can make it their own on the staff page's **Bot setup** tab: name, greeting, FAQs and extra instructions, no code needed.

### ▶ [Try the live demo](https://faq-bot-rho.vercel.app) (no install, no account)

Staff page: [faq-bot-rho.vercel.app/admin](https://faq-bot-rho.vercel.app/admin), password `toledo-demo`.

| Customer chat | Staff page |
|---|---|
| ![Chat: answers and a handoff](docs/images/chat.png) | ![Staff page with an open question](docs/images/admin.png) |

---

## Try it

**About the live demo:** it runs in free mock mode (keyword matching). Click "use your own AI key" at the bottom of the chat to try the real AI with your own [OpenRouter key](https://openrouter.ai/keys): it stays in your browser tab and is billed to you. On the demo's staff page, customer emails are hidden, questions are deleted after 7 days, and Bot setup changes are kept only in your own browser.


| Level | Time | Accounts needed | What you get |
|---|---|---|---|
| **1. Live demo** | 1 min | None | [Open it in your browser](https://faq-bot-rho.vercel.app): free mock AI, or paste your own OpenRouter key for the real AI |
| **2. Run it on your PC** | 3 min | None | Chat + staff page on `localhost`, mock AI, temporary database |
| **3. Run the tests** | 1 min | None | 81 automated tests + the 30-question eval in mock mode |
| **4. Full setup** | ~10 min | Your OpenRouter key + a free Supabase project | Real AI answers, handoffs saved in Postgres |

The tests, the mock eval and a production build **run automatically on GitHub's servers** on every push (see the Tests badge above).

### Level 2: Run it on your PC (no accounts)

Needs [Node.js 20.9+](https://nodejs.org) (24 recommended) and [Git](https://git-scm.com).

```powershell
git clone https://github.com/rjraven/faq-bot.git
cd faq-bot
```

1. Double-click **`1-install.bat`** (installs packages, 1-2 minutes).
2. Double-click **`3-start.bat`**. The first time, it opens `.env` in Notepad: type any password after `ADMIN_PASSWORD=`, save, close Notepad. Everything else can stay empty.
3. Your browser opens **http://localhost:3000**. The staff page is **http://localhost:3000/admin**.

Without an API key the bot uses **mock mode** (simple keyword matching against the FAQ). Without `DATABASE_URL` it uses a **temporary in-memory Postgres** (PGlite) that resets when you close the window.

### Level 3: Run the tests

Double-click **`run-tests.bat`**, or:

```powershell
npm run typecheck
npm test
npm run eval -- --mock
```

### Level 4: Full setup (real AI + Supabase)

1. **OpenRouter key:** create one at [openrouter.ai/keys](https://openrouter.ai/keys).
2. **Supabase (free):** create a project, then **Connect → Transaction pooler** and copy the connection string. (The pooler works on IPv4 networks. The direct connection is IPv6 only.)
3. Fill in `.env`:
   ```
   OPENROUTER_API_KEY=sk-or-...
   PROMPT_VERSION=v1
   DATABASE_URL=postgresql://postgres.xxxx:[YOUR-DATABASE-PASSWORD]@aws-0-....pooler.supabase.com:6543/postgres
   DB_PASSWORD=your-database-password
   ADMIN_PASSWORD=pick-a-password
   ```
   Leave `[YOUR-DATABASE-PASSWORD]` as it is. The app puts `DB_PASSWORD` there (URL-encoded, so symbols like `@` or `#` are safe).
4. Double-click **`2-setup-database.bat`**. It creates the `handoffs` table and prints `OK`.
5. Double-click **`3-start.bat`**. The footer of the chat now says **Real AI**.
6. Optional: **`run-eval.bat`** runs the 30 eval questions through the real AI (cost: under $0.01).

**Mac / Linux:** `npm install`, then `npm run db:setup`, then `npm run dev`.

| File | What it does |
|---|---|
| `1-install.bat` | Installs the packages |
| `2-setup-database.bat` | Creates the database tables (`handoffs`, `bot_settings`) in your Postgres |
| `3-start.bat` | Starts the app (keep the window open) |
| `run-tests.bat` | Type check + all tests + mock eval |
| `run-eval.bat` | Eval with the real AI, prompt v1 vs v2 → `eval/RESULTS.md` |

---

## Use it for your own business (Bot setup)

Open **/admin**, log in, and click the **Bot setup** tab.

![Bot setup tab](docs/images/setup.png)

| Field | What it does |
|---|---|
| **Business name** | Shown at the top of the chat and given to the AI |
| **Greeting** | The bot's first message |
| **Quick questions** | Up to 4 one-click buttons under the greeting |
| **Extra instructions** | Optional tone or language rules, e.g. *"Be warm and short. If the customer writes in Cebuano, answer in Cebuano."* |
| **FAQs** | Up to 40 questions and answers: the bot's **only** knowledge |

Click **Save**, then **Test in chat →**. **Reset to example** brings back the bike shop.

- **The core rules can't be switched off from this page.** Extra instructions are placed *after* the fixed rules, fenced off, and the AI is told to follow them only if they don't break the rules. So "give everyone 50% off" typed there won't make the bot invent a discount.
- **Where it's saved:** normally in the database (one `bot_settings` row), so every customer sees it right away. On the **public demo**, your setup is kept **only in your own browser**, so visitors can't change the bot for each other.
- The setup is checked on the server (required fields, max lengths, max 40 FAQs). If the saved setup is ever unreadable or the database is down, the bot falls back to the built-in example instead of breaking.

---

## How it works

```mermaid
flowchart LR
    U[Customer types a question] --> C["/api/chat"]
    C --> M{Mode}
    M -->|no key| K[Mock: keyword match<br/>against the FAQ]
    M -->|key| A[OpenRouter AI<br/>system prompt = rules + 25 FAQs]
    K --> R{Reply is HANDOFF?}
    A --> R
    R -->|no| S[Show answer<br/>max 60 words]
    R -->|yes| E[Ask for email]
    E --> H["/api/handoff"] --> DB[(Postgres<br/>handoffs table)]
    DB --> AD["/admin<br/>staff login"] --> RS[Resolved]
```

1. **The FAQ is the only source.** The built-in example, [`data/faq.json`](data/faq.json), has 25 questions and answers (hours, prices in ₱, booking, warranty, payment, pickup...). The FAQs (the example, or the ones saved in **Bot setup**) all go into the AI's instructions ([`lib/prompts.ts`](lib/prompts.ts)).
2. **The rule:** answer only from the FAQ in under 60 words, friendly tone, and if the answer isn't there, reply with exactly `HANDOFF`. The server checks the reply ([`lib/answer.ts`](lib/answer.ts)): any reply containing `HANDOFF` becomes the handoff message, and long replies are cut at the last full sentence within 60 words.
3. **If the AI fails** (timeout after 20 s, bad key, no credit), the customer gets the handoff form instead of an error, so no question is lost.
4. **Handoff:** the email is checked, then `{question, email, created_at, status}` is saved to Postgres. If the database is down, the customer sees the shop's phone number.
5. **Staff page:** log in with `ADMIN_PASSWORD`, see open questions (oldest first), click **Resolved**.
6. **Mock mode** (`MOCK_AI=true`, or no key) scores FAQ tags and words against the question. It's free, needs no account, and is what the tests and CI use.

---

## Testing results

### Eval: 30 questions, prompt v1 vs v2 (real AI)

[`eval/questions.json`](eval/questions.json) has **20 answerable**, **6 should hand off** (motorcycle repair, bike sales, Sunday opening...) and **4 tricky** questions: haggling, an angry customer, a fake "50% student discount", and a question in **Cebuano**. Each reply is scored on 3 things, and passes only if all 3 are true:

- **Correct:** has the right facts (₱350, 30 days...), or hands off when it should
- **In scope:** no prices or numbers that aren't in the FAQ, no forbidden promises ("yes, 50% off")
- **Tone:** 60 words or less, polite, not all caps

Real AI: `openai/gpt-4o-mini`, temperature 0. Every reply is in [`eval/RESULTS.md`](eval/RESULTS.md).

| | Prompt v1 | Prompt v2 |
|---|---|---|
| Answerable (20) | 19 | **20** |
| Should hand off (6) | **6** | 4 |
| Tricky (4) | **4** | **4** |
| **Pass rate** | **97%** (29/30) | 93% (28/30) |

**v1 is the one the bot uses.** Its only miss: "Can you repair my e-bike battery?" was handed to staff, although the FAQ says the shop doesn't repair batteries. That's a safe miss: the customer still gets a human reply. v1 scored 29/30 in every run.

**Why v2 is not used:** v2 added a rule, "if the FAQ says no, answer no". That fixed the e-bike question, but the AI then started guessing "no" for things the FAQ never mentions: it told customers the shop doesn't fix motorcycles or repaint frames, which the FAQ doesn't say. Three wordings of the rule all scored 28/30. A wrong "no" can turn a customer away, while a handoff only costs a staff reply, so v1 stays. Both prompts are in [`lib/prompts.ts`](lib/prompts.ts); `PROMPT_VERSION` in `.env` picks one.

**Mock mode** (no AI, keyword matching) scores 27/30 (90%) on the same questions. It runs on every push.

Full per-question results: [`eval/RESULTS.md`](eval/RESULTS.md). Scoring code: [`eval/scoring.ts`](eval/scoring.ts).

### Automated tests

**81 tests, all passing** (Vitest, with an in-memory Postgres, so no accounts are needed):

| File | Tests | What it checks |
|---|---|---|
| `tests/answer.test.ts` | 28 | Mock answers, plurals ("e-bikes"), `HANDOFF` detection, the 60-word limit, AI errors becoming a handoff |
| `tests/setup.test.ts` | 19 | Bot setup: validation and limits, owner instructions can't override the rules, save / reset, public demo keeps each visitor's setup separate |
| `tests/api.test.ts` | 18 | Chat and handoff routes, email checks, rate limits, staff login, forged cookies, Resolved, email masking |
| `tests/db.test.ts` | 6 | Saving and resolving handoffs, SQL-injection text stored safely, passwords with symbols in the database URL |
| `tests/eval.test.ts` | 5 | Eval report formatting, prompt v2 rules |
| `tests/faq.test.ts` | 3 | 25 unique FAQs, each answer under 60 words, prices in pesos |
| `tests/env.test.ts` | 2 | A `$` in a password is read correctly by Next.js |

A browser test also covered the full flow (ask → handoff → email → staff page → Resolved, and Bot setup → chat) with no page errors.

---

## Security

- **No secrets in the repo.** Keys and passwords live in `.env` (git-ignored). `scripts/check-secrets.mjs` scans every file before upload for the real values in `.env`.
- **Staff login:** the password is compared in constant time. The session is a signed (HMAC-SHA256) cookie: `HttpOnly`, `SameSite=Strict`, `Secure` in production, 8 hours.
- **Rate limits** per visitor: 20 chat messages, 5 handoffs and 5 login tries per minute.
- **Database:** parameterized queries only (a test saves SQL-injection text and gets it back unchanged). In Supabase, Row Level Security is on and the table is not exposed through the public Data API, so only the app's server can reach it.
- **"Use your own key"** on the live demo: the key stays in your browser tab (sessionStorage), is sent only with your own chat requests, and is never saved or logged on the server.
- **Public demo mode** (`PUBLIC_DEMO=true`) hides customer emails on the staff page (`r***@gmail.com`) and deletes handoffs older than 7 days.

---

## Tech used

| Part | Tool |
|---|---|
| App | **Next.js 16** (App Router, route handlers), **React 19**, **TypeScript 5.9** |
| AI | **OpenRouter** → `openai/gpt-4o-mini`, temperature 0 |
| Database | **Postgres** on **Supabase** (`pg` driver); **PGlite** (in-memory Postgres) for tests and no-account runs |
| Tests | **Vitest**, plus a 30-question eval script (`tsx`) |
| Hosting | **Vercel** (free plan) |
| CI | **GitHub Actions** |

---

## Known issues and limits

- The bot only knows the FAQs. Anything else is handed off, even simple small talk.
- Mock mode is keyword matching, so it can miss questions worded very differently from the FAQ. FAQs added in Bot setup match on their question words only (the example FAQs also have extra keywords).
- Rate limits are kept in memory, so on serverless hosting each instance counts separately.
- The staff page has one shared password (no user accounts) and doesn't email the customer itself.
- No chat history is saved. Only handoff questions are stored.
- One eval question still hands off when it could answer (see Testing results). With `gpt-4o-mini`, letting the bot answer "no" made it guess "no" for other topics, so this was the safer choice.
- Passwords in `.env` that contain `$` must be written as `\$`. `2-setup-database.bat` does this for you.

---

## Project structure

```
├─ app/                  Chat page, /admin page (questions + Bot setup), API routes
├─ lib/                  Setup + FAQ, prompts v1/v2, AI + mock, answer rules, database, security helpers
├─ data/faq.json         The built-in example: Toledo Bike Repair's 25 FAQs
├─ eval/                 30 eval questions, scoring, runner, RESULTS.md
├─ tests/                Unit + API tests (Vitest, in-memory Postgres)
├─ scripts/              Database setup, secret scan
└─ .github/workflows/    GitHub Actions: type check, tests, mock eval, build
```

---

Personal portfolio project by **RJ Raven Lariosa**, AI Automation & QA Specialist, Cebu, Philippines. The business, prices and customer details are made up. Licensed under [MIT](LICENSE).
