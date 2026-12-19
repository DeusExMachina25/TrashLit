# Instructions for AI coding agents on TrashLit

This file is the single source of truth for **Claude Code**, **Codex**, and **Antigravity (Gemini)**. `CLAUDE.md` and `GEMINI.md` simply point here.

## Strict isolation rule
**TrashLit is its own standalone platform and engine.**
Never mix code, data, branches, engines, schemas, runtime dependencies, or PRs with `Floodlit` or `WaterHazard`. Do not import from or edit those repositories while working on TrashLit.

## Owner & communication style
Explain changes in plain words, keep answers short and answer-first, and separate MVP features from later phases. Before starting a large task or downloading external data, ask clarifying questions and confirm with the owner.

## Before you start
1. Check `git status` and `git branch` — never overwrite uncommitted edits you did not make.
2. Read `docs/HANDOFF.md` (especially **Who is working on what**) and skim the newest entry in `CHANGELOG.md`.
3. Check open PRs and branches (`claude/*`, `codex/*`, `antigravity/*`, `feat/*`). If another branch already touches your target files, build on it or ask the owner instead of creating a parallel version.
4. Add a row for your task to **Who is working on what** in `docs/HANDOFF.md` and remove it when merged or closed.

## Branch ownership
| Prefix | Owner |
|---|---|
| `claude/*` | Claude Code |
| `codex/*` | Codex |
| `antigravity/*` | Antigravity (Gemini) |
| `feat/*`, `fix/*`, `data/*`, `docs/*` | Repository owner |

- One branch and one pull request per change, branched from `main`.
- Never push directly to `main`, and never push to, rebase, reset, or force-push another agent's branch.
- Prefix PR titles with `[claude]`, `[codex]`, or `[antigravity]` so the owner can tell which agent opened the PR (commits carry the repository owner's git author identity; do not change `user.name`/`user.email`).
- Use Conventional Commits (`feat:`, `fix:`, `data:`, `docs:`, `chore:`).

## Hard rules
1. **Real, verified, downloaded data only.** Never invent or synthesize Hyderabad waste hotspot locations, reports, or infrastructure coordinates. Synthetic records are allowed strictly in-memory inside automated tests (`tests/`), never in `data/` or plotted in `web/`. If a source is unreachable, stop and report which one with the exact URL tried.
2. **Strict domain and evidence-tier separation.** TrashLit tracks two separate spatial domains (`land_msw` and `waterway_nala`) across four evidence tiers (`observed`, `infrastructure`, `modelled_risk`, `context_benchmark`). Never display modelled susceptibility as observed hotspots, never mix land and waterway records in the same bucket, and never plot national/country statistics as city map points.
3. **No tuning to validation reports.** Scoring weights must come from published drivers and domain literature; keep any future validation set held out. Say explicitly if anything is fitted.
4. **Sensitivity ranges, not confidence intervals.** Score bands are sensitivity ranges reflecting driver/data uncertainty — state that wherever ranges are shown.
5. **No country borders on maps.**
6. **Record every data source and licence** in `NOTICE.md` and `data/manifests/sources_registry.json`, including exact URL, snapshot date, scope, and licence verification status.
7. **Ask before downloading data, publishing, pushing to a public repo, or running public actions.** Never commit secrets or credentials.

## Checks before every PR
```bash
node tests/engine_audit.js     # must print TRASHLIT_ENGINE_AUDIT_OK
python3 tests/test_data_kit.py # must print TRASHLIT_DATA_KIT_OK
```
If you change files in `web/`, serve the repo locally (`npm run serve`), open `http://localhost:4173/web/` in a browser, and verify zero console or module-loading errors.

## Keep the handoff current
After every meaningful change, update `docs/HANDOFF.md` (state, how to run, decisions and why, open items, next steps) and add a dated entry at the top of `CHANGELOG.md` in the same pull request.
