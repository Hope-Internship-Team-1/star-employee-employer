# Employment Star — Employer Console

HR-side web app for the Employment Star product line: the workspace company HR teams use to post
positions, manage candidates, run interviews and hire. Sister repo of
[`star-employee`](https://github.com/Hope-Internship-Team-1/star-employee).

Built from the Stitch employer login and workbench designs and connected to the live
`star-employee-api` employer endpoints.

## What is live

| Route        | Screen                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------- |
| `/login`     | Employer sign-in (EN/ID), password visibility, real API errors, signed-in redirect                |
| `/workbench` | Live employer dashboard: KPI ledger, latest applications, 7-day volume, interviews, quick actions |
| `/company`   | Live company profile: metadata, about, location map and open-position cards                       |

Interviews and Settings remain routed placeholders. The account menu has the language toggle and
logout.

## Backend connection

Copy `.env.example` to `.env` and fill in the API base URL:

```bash
VITE_API_BASE_URL=https://xeyla.site/api
VITE_JOB_SEEKER_URL=https://xeyla.site
```

Requests use `fetch(..., { credentials: 'include' })`; the API sets an HttpOnly, Secure,
SameSite=None session cookie. Endpoints used:

| Endpoint                                            | Used for                                    |
| --------------------------------------------------- | ------------------------------------------- |
| `POST /auth/login`                                  | Email/password sign-in                      |
| `POST /auth/logout`                                 | Sign out                                    |
| `GET /employer/me`                                  | Employer session, user and company          |
| `GET /employer/workbench`                           | KPI counts, latest applications, interviews |
| `GET /employer/candidates?source=direct&state=all…` | Salary labels and 7-day application volume  |

Seeded HR accounts follow `hr.<company-slug>@staremployee.id` (for example
`hr.astra-international@staremployee.id`). Ask the team for the demo password. Never commit `.env`.

### Data notes

- KPI counts, latest applications and recent interviews come from `/employer/workbench`.
- Salary labels and the 7-day application chart are derived from the employer's direct candidates.
- The workbench API has no "resume points" field, so the header badge shows the real talent-pool
  candidate count instead of a points balance.
- The API returns scheduled interviews, not only today's; the section is labelled "Upcoming
  interviews" and shows them in time order (live now, past, upcoming). "Join interview" opens the
  interview location when it is a URL.

## Prerequisites

- [Git](https://git-scm.com/)
- [Bun](https://bun.sh/) 1.4.x (CI uses 1.4.2)
- VS Code with ESLint, Prettier and Tailwind CSS IntelliSense

## Get running

```bash
git clone https://github.com/Hope-Internship-Team-1/star-employee-employer.git
cd star-employee-employer
git checkout dev
bun install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
bun run dev
```

Open the URL shown in the terminal (usually http://localhost:5173). The API allows the local Vite
origins `localhost:5173`, `127.0.0.1:5173`, `localhost:5174` and `127.0.0.1:5174` through CORS.

## Scripts

| Command                | What it does                            |
| ---------------------- | --------------------------------------- |
| `bun run dev`          | Start the dev server                    |
| `bun run build`        | Type check and build for production     |
| `bun run preview`      | Preview the production build            |
| `bun run lint`         | Run ESLint                              |
| `bun run format`       | Format all files with Prettier          |
| `bun run format:check` | Check formatting without changing files |
| `bun run test`         | Run unit tests (Vitest)                 |

## CI

Every push and pull request targeting `main`, `dev` or `staging` runs three jobs in order:

| Check   | Runs                                    | Fails when                         |
| ------- | --------------------------------------- | ---------------------------------- |
| `lint`  | `bun run lint` + `bun run format:check` | ESLint error or file not formatted |
| `test`  | `bun run test`                          | A unit test fails                  |
| `build` | `bun run build`                         | TypeScript error or build error    |

Run `bun run format`, `bun run lint`, `bun run test` and `bun run build` locally before pushing.

## Branches and merges

| Branch           | Purpose               |
| ---------------- | --------------------- |
| `main`           | Production-ready code |
| `staging`        | Pre-production checks |
| `dev`            | Integration branch    |
| `feature/<name>` | Your work             |
| `hotfix/<name>`  | Urgent production fix |

Start work from `dev` and open a pull request. A PR into `main`, `dev` or `staging` needs one
approval, an up-to-date branch and all three checks green. Direct pushes to those branches are
blocked; only the repo owner can update `main` and `staging`.

## Deployment

The frontend is a static SPA deployed to Cloudflare Workers static assets with `wrangler deploy`,
configured in [`wrangler.jsonc`](wrangler.jsonc). Env vars are build-time `VITE_*` values from
`.env.example`; `.env` is never committed. Add the deployed employer origin to the backend CORS
allow-list before pointing a production build at the live API.

Engineering rules: see [`AGENTS.md`](AGENTS.md) and
[`docs/engineering-standards.md`](docs/engineering-standards.md).
