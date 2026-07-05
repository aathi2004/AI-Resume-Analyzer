# Resumly — AI Resume Analyzer SaaS

Production-grade Next.js SaaS that scores resumes against ATS heuristics, matches them to job descriptions, generates tailored cover letters, and tracks improvements across versions.

Built on **Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · Prisma 7 · Postgres · Clerk · OpenAI · UploadThing · Stripe**.

> Not literally Next.js 15 as the spec said — `create-next-app` shipped Next.js 16 (the current stable). Everything in the original brief still applies; Next 16 is a strict superset of 15's App Router, with `proxy.ts` instead of `middleware.ts` and async request APIs.

---

## Features

- **Auth** — Clerk (Google, email/password, magic links). Protected `/dashboard/*` routes.
- **Resume upload** — UploadThing-backed PDF uploads with size/type validation and progress UI.
- **Text extraction** — `pdf-parse` v2 (pdfjs-dist) extracts the text server-side.
- **AI ATS analysis** — section-by-section recruiter feedback, ATS score, missing skills, keyword suggestions, role fit, skill-coverage radar chart.
- **JD match** — paste a job description, get a 0–100 match score, missing keywords, and tailoring suggestions.
- **AI cover letter** — grounded in the resume's actual achievements; tone control.
- **Version compare** — diff two resumes; recommendation of `ship-new` / `keep-base` / `merge-best-of-both`.
- **PDF export** — every analysis exportable to PDF via `jspdf`.
- **Subscriptions** — Stripe Checkout + Customer Portal; webhook keeps plan in sync.
- **Free / Pro tiers** — usage tracking, monthly reset, upgrade modal when free limits are hit.
- **Polished UI** — shadcn-style primitives, Framer Motion (`motion`), Recharts, dark/light/system theme.
- **Production niceties** — server actions, route handlers, Zod validators, in-memory rate limiting, error boundaries, empty / loading states, toast notifications, mobile responsive.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript (strict) |
| Styling | Tailwind v4 + tw-animate-css + OKLCH design tokens |
| UI primitives | Radix + custom shadcn-style components |
| Animations | `motion` (Framer Motion v12) |
| Charts | Recharts |
| Auth | Clerk (`@clerk/nextjs` v7) |
| DB ORM | Prisma 7 with `@prisma/adapter-pg` runtime adapter |
| Database | Postgres (Supabase / Neon / RDS / local) |
| File uploads | UploadThing v7 |
| Payments | Stripe v22 (Checkout + Portal + Webhooks) |
| AI | Groq via OpenAI-compatible SDK (`llama-3.3-70b-versatile` default) |
| Forms / validation | React Hook Form + Zod |
| Notifications | Sonner |
| PDF export | jsPDF |

---

## Getting started

### 1. Install

```bash
npm install
```

(`create-next-app` was already run — `node_modules` may already be populated.)

### 2. Provision services

You need credentials for:

| Service | What to grab |
| --- | --- |
| **Postgres** (Supabase / Neon / local) | A pooled `DATABASE_URL` (used at runtime) and a direct `DIRECT_URL` (used by `prisma migrate`). For Supabase, the pooled URL should include `?pgbouncer=true&sslmode=require`. For local dev they can be the same string. |
| **Clerk** | Publishable key, secret key, and a webhook signing secret. Configure a webhook to `https://your-domain/api/webhooks/clerk` subscribed to `user.created`, `user.updated`, `user.deleted`. |
| **Groq** | A free API key from console.groq.com — set as `GROQ_API_KEY`. The OpenAI Node SDK is pointed at Groq's `/openai/v1` endpoint. |
| **UploadThing** | A token from the UploadThing dashboard. |
| **Stripe** | Secret key, a Pro monthly price ID, and a webhook signing secret. Webhook endpoint: `https://your-domain/api/webhooks/stripe`. Subscribe to `checkout.session.completed`, `customer.subscription.created/updated/deleted/paused/resumed`. |

### 3. Configure env

Copy `.env.example` to `.env.local` and fill it in:

```bash
cp .env.example .env.local
```

### 4. Push the schema and start

```bash
npx prisma migrate dev --name init   # or `prisma db push` for prototyping
npm run dev
```

Open http://localhost:3000.

For local Stripe webhook testing:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

For local Clerk webhook testing, use ngrok and point Clerk's webhook URL there.

---

## Project structure

```
src/
  app/
    (auth)/                  # sign-in / sign-up routes (no dashboard chrome)
    (dashboard)/dashboard/   # all authenticated dashboard pages
      page.tsx               # overview
      upload/                # PDF upload
      resumes/               # list + [id] detail
      job-match/             # paste JD → match score
      cover-letter/          # AI cover letter
      compare/               # diff two resume versions
      billing/               # Stripe portal + plan
      settings/              # Clerk UserProfile
    api/
      uploadthing/           # UploadThing route + file router
      stripe/                # checkout + portal session creation
      webhooks/clerk         # mirror Clerk users → local DB
      webhooks/stripe        # subscription lifecycle → DB + plan flip
    page.tsx                 # marketing landing
    layout.tsx               # ClerkProvider + ThemeProvider + Toaster
    error.tsx · not-found.tsx
  actions/                   # server actions (analyze, cover-letter, jd-match, compare, resumes)
  components/
    ui/                      # shadcn-style primitives (button, card, dialog, …)
    marketing/               # navbar, hero, features, pricing, FAQ, CTA, footer
    dashboard/               # sidebar, topbar, score card, charts, forms, modals
    providers/               # theme provider
    mode-toggle.tsx
  hooks/use-mobile.ts
  lib/
    auth.ts                  # getOrCreateUser / requireUser
    db.ts                    # PrismaClient + Pg adapter (Prisma 7 pattern)
    llm.ts                   # OpenAI SDK pointed at Groq's OpenAI-compatible API
    stripe.ts                # Stripe SDK client (pinned API version)
    uploadthing.ts           # generated client helpers
    pdf.ts                   # PDF text extraction
    prompts.ts               # ATS / cover-letter / JD-match / compare prompts
    ratelimit.ts             # in-memory token bucket
    validators.ts            # Zod schemas
    constants.ts             # plan limits, pricing, nav
    utils.ts                 # cn helper, formatters
  types/                     # AI result shapes
  proxy.ts                   # Clerk middleware (Next.js 16 calls this proxy.ts)
prisma/
  schema.prisma
prisma.config.ts             # Prisma 7 CLI config (datasource lives here, not in schema)
```

---

## How AI analysis works

Each AI feature follows the same pattern:

1. **Server action** in `src/actions/*.ts` validates input with Zod.
2. Checks Clerk auth (`requireUser`), per-user **rate limit** (10 req / 60s), and **plan quota** (`PLAN_LIMITS`).
3. Creates a `PROCESSING` `Analysis` row.
4. Calls Groq (via the OpenAI SDK) with a focused **system prompt** + **JSON-shaped user prompt** (see `src/lib/prompts.ts`).
5. Forces `response_format: { type: "json_object" }` so the response is parseable.
6. Persists the parsed JSON into `Analysis.result` and increments `User.monthlyUsage` in a single transaction.
7. On error, marks the row `FAILED` and surfaces a friendly error to the client.

Prompts intentionally:
- Anchor the model in a recruiter persona, not a generic AI assistant.
- Specify the JSON schema explicitly in the prompt — no markdown fences, no prose.
- Avoid few-shot exemplars; Llama 3.3 70B follows JSON schemas reliably and few-shots burn tokens.

---

## Notable Next.js 16 / Prisma 7 deviations

- **`middleware.ts` is now `proxy.ts`** in Next 16. The Clerk wrapper exports a `proxy` function, not `middleware`.
- **All request APIs are async**: `await cookies()`, `await headers()`, `params: Promise<{ id: string }>`. Reflected throughout the codebase.
- **`fetch()` is no longer cached by default** in Next 16. We pass explicit `cache: "no-store"` for PDF downloads.
- **Prisma 7 dropped `url` from schema.prisma** datasources. The connection URL now lives in `prisma.config.ts`, and the runtime client is constructed with `new PrismaPg({ connectionString })` adapter.

---

## Deployment

### Vercel (recommended)

1. Push to GitHub and import the repo into Vercel.
2. Add every variable from `.env.example` in **Project Settings → Environment Variables** (Production + Preview).
3. Set `NEXT_PUBLIC_APP_URL` to your Vercel URL.
4. Update Stripe webhook endpoint and Clerk webhook endpoint to point at the deployed domain.
5. First deploy will run `prisma generate` automatically via the build (`npx prisma generate` runs as part of `next build` if you add it to the `build` script — see below).
6. To run migrations on deploy, override the build command to:
   ```
   npx prisma migrate deploy && npx prisma generate && next build
   ```

### Database

- **Supabase**: use the Session pooler URL with SSL (`?pgbouncer=true&sslmode=require&connection_limit=1`) for `DATABASE_URL` and the direct connection for `DIRECT_URL`.
- **Neon**: use the pooled connection for `DATABASE_URL` and the unpooled for `DIRECT_URL`.

---

## Scripts

```bash
npm run dev      # turbopack dev server
npm run build    # production build (turbopack)
npm run start    # serve the production build
npm run lint
npx prisma studio
npx prisma migrate dev
npx prisma generate
```

---

## License

MIT — go build something great.
