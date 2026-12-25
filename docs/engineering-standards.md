# Engineering standards

The baseline tooling and conventions are copied from the sister repo
[`star-employee`](https://github.com/Hope-Internship-Team-1/star-employee).

| Layer                     | Choice                                                     |
| ------------------------- | ---------------------------------------------------------- |
| Runtime / package manager | Bun 1.4                                                    |
| Language                  | TypeScript 6 (strict mode)                                 |
| Framework                 | React 19 + Vite 8                                          |
| Routing                   | React Router 6                                             |
| State                     | Redux Toolkit                                              |
| UI                        | Ant Design 5 (+ React 19 compatibility patch) + Tailwind 3 |
| Charts                    | ECharts                                                    |
| HTTP                      | axios + json-bigint                                        |
| Tests                     | Vitest                                                     |
| Tools                     | Git, GitHub, VS Code                                       |

## Checks

Every push and pull request targeting `main`, `dev` or `staging` runs the same CI pipeline:

1. `lint` — `bun run lint` then `bun run format:check`
2. `test` — `bun run test` (Vitest)
3. `build` — `bun run build` (`tsc -b` then `vite build`)

The jobs run in that order and all three must pass.

## Branches

- `main` — production-ready code
- `staging` — pre-production checks
- `dev` — integration branch
- `feature/<module>-<short-name>` and `hotfix/<short-name>` — work branches

Open a pull request into `dev` (or `main` / `staging` for a release). A merge needs one approval,
an up-to-date branch and all three checks green. Direct pushes to `main`, `dev` and `staging` are
blocked; `main` and `staging` can only be updated by the repo owner.
