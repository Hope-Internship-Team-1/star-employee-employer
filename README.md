# Employment Star — Employer Console

HR-side web app for the Employment Star product line: the workspace company HR teams use to post
positions, manage candidates, run interviews and hire. Sister repo of
[`star-employee`](https://github.com/Hope-Internship-Team-1/star-employee).

This repo starts from the same engineering baseline as `star-employee`: Bun, React 19 + Vite 8,
TypeScript 6, ESLint + Prettier, Vitest and the same GitHub CI and branch rules.

Engineering rules: see [`AGENTS.md`](AGENTS.md) and
[`docs/engineering-standards.md`](docs/engineering-standards.md).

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
`.env.example`; `.env` is never committed.
