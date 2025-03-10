# 📊 FlowDesk — CRM & Invoicing with an AI Assistant

A full-stack CRM for freelancers and small businesses: manage clients, track deals through a sales pipeline, create printable invoices, and use an **AI assistant** (powered by Google Gemini) to draft follow-up emails and summarize client activity.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Prisma](https://img.shields.io/badge/Prisma-7-2D3748) ![Gemini AI](https://img.shields.io/badge/Gemini-AI-D97757)

---

## ✨ Features

- 👥 **Client management** — full client profiles with a chronological activity timeline (calls, emails, meetings, notes)
- 🟢 **Deals pipeline** — kanban board tracking every deal from lead → contacted → proposal → won/lost
- 🧾 **Invoicing** — create invoices with auto-numbering, line items, and a clean printable layout
- 🤖 **AI assistant** — one click to draft a personalized follow-up email or summarize a client's entire history (Gemini). Works **without an API key** in demo mode.
- 📈 **Dashboard** — KPIs and a revenue chart at a glance
- 🏢 **Multi-tenant** — every user's data is fully isolated; you only ever see your own clients
- 🔐 **Secure auth** — JWT sessions (HTTP-only cookie) + bcrypt password hashing

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) · React 19 · TypeScript 5 |
| UI | Tailwind CSS v4 · shadcn/ui · Recharts · Plus Jakarta Sans |
| Database | Prisma 7 ORM · SQLite via libSQL (swappable to PostgreSQL) |
| Auth | Custom JWT (`jose`) + `bcryptjs` — see `src/proxy.ts` for route protection |
| AI | Google Gemini REST API (`src/lib/ai.ts`) with graceful demo-mode fallback |

## 📋 Prerequisites

| Tool | Version | Why |
|---|---|---|
| **Node.js** | **20.19+, 22.12+, or 24+** | Prisma 7 refuses to install on older versions (e.g. 20.18 fails) |
| **pnpm** | 9+ | Package manager used by this repo |

> 💡 Using **nvm**? The repo has a `.nvmrc`, so just run `nvm use` inside the project folder (run `nvm install 24` first if needed).

## 🚀 Setup (step by step)

**1. Clone and enter the project**

```bash
git clone <repo-url>
cd flowdesk
```

**2. Use the right Node version**

```bash
nvm use          # reads .nvmrc → Node 24
node -v          # verify: should print v24.x (or 20.19+/22.12+)
```

**3. Install dependencies**

```bash
pnpm install
```

**4. Create your environment file**

```bash
cp .env.example .env
```

Then edit `.env`:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | Keep the default `file:./prisma/dev.db` for local SQLite |
| `AUTH_SECRET` | ✅ | JWT signing secret — generate one with `openssl rand -base64 32` |
| `GEMINI_API_KEY` | ❌ | Optional. Leave empty → AI panel runs in demo mode. Get a free key at [Google AI Studio](https://aistudio.google.com/apikey) |
| `GEMINI_MODEL` | ❌ | Optional model override (default: `gemini-3.5-flash`) |

**5. Create the database and load demo data**

```bash
pnpm db:migrate   # applies Prisma migrations (creates prisma/dev.db)
pnpm db:seed      # loads demo user, clients, deals, activities & invoices
```

**6. Start the dev server**

```bash
pnpm dev
```

Open **http://localhost:3000** 🎉

## 🔑 Demo account

The seed script creates a ready-to-use account with realistic data (12 deals, 25 activities, 8 invoices):

| Email | Password |
|---|---|
| `demo@flowdesk.app` | `FlowDesk2025!` |

## 📜 Available scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the development server |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm db:migrate` | Apply database migrations |
| `pnpm db:seed` | Seed demo data |
| `pnpm db:generate` | Regenerate the Prisma client (into `src/generated/prisma`) |
| `pnpm db:reset` | ⚠️ Drop, recreate, and re-migrate the database |

## 🤖 How the AI assistant works

`src/lib/ai.ts` exposes two server actions:

- `summarizeClientActivity(clientId)` — 2–4 paragraph summary of the relationship
- `draftFollowUpEmail(clientId, goal?)` — personalized follow-up email draft

Both verify the client belongs to the logged-in user before touching any data, and the API key never reaches the browser.

**No API key? No problem.** If `GEMINI_API_KEY` is missing or the API call fails, the app returns a well-formatted template built from the client's *real* data, flagged as demo mode. The app is fully usable offline.

## 🗂 Project structure

```
flowdesk/
├── prisma/
│   ├── schema.prisma      # Models: User, Client, Deal, Activity, Invoice, InvoiceItem
│   └── seed.ts            # Demo data
├── src/
│   ├── app/
│   │   ├── (app)/         # Authenticated area: dashboard, clients, deals, invoices
│   │   ├── login/         # Auth pages
│   │   ├── register/
│   │   ├── layout.tsx     # Root layout: fonts, SEO metadata
│   │   ├── manifest.ts    # PWA manifest  ·  robots.ts / sitemap.ts for SEO
│   │   └── icon.svg       # Favicon (+ favicon.ico, apple-icon.png)
│   ├── components/        # UI (shadcn) + layout components
│   ├── lib/
│   │   ├── actions/       # Server actions (CRUD)
│   │   ├── ai.ts          # Gemini integration + demo fallback
│   │   ├── auth.ts        # Password hashing, JWT
│   │   ├── session.ts     # Session helpers (requireUser)
│   │   └── db.ts          # Prisma client
│   └── proxy.ts           # Route protection (Next 16 middleware)
└── .env.example           # Environment variable reference
```

## 🔧 Troubleshooting

**`Prisma only supports Node.js versions 20.19+, 22.12+, 24.0+` during `pnpm install`**
Your Node is too old. Run `nvm use` (or `nvm install 24 && nvm use 24`) and reinstall.

**AI panel says `[Demo mode]` even though I set a key**
Restart the dev server after editing `.env`. If it persists, check the terminal for `[gemini] HTTP ...` errors.

**Gemini returns `404 — model no longer available`**
Google retired the default model for new keys. Set a newer one in `.env`, e.g. `GEMINI_MODEL=gemini-flash-latest`, and restart.

**Login/session issues after changing `AUTH_SECRET`**
Old session cookies become invalid — just log in again.

## ☁️ Deployment

Deploys cleanly to **Vercel**:

1. Switch the Prisma datasource to PostgreSQL (Neon/Supabase) — SQLite files don't persist on serverless
2. Set env vars: `DATABASE_URL`, `AUTH_SECRET`, and optionally `GEMINI_API_KEY`
3. Update the placeholder domain (`flowdesk.example.com`) in `src/app/layout.tsx`, `robots.ts`, and `sitemap.ts` to your real URL for correct SEO/social previews

---

Built by **Rohit Malviya** — full-stack developer.
