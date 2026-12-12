# ScoreOS — Project Status

Lightweight living status log, separate from `BACKLOG.md` (phase/feature roadmap)
and `docs/DEPLOYMENT.md`-equivalent deploy notes below. Append new entries at
the top; don't rewrite history.

---

## 2026-12-12 — WAY-47 done: Phase 1 live on Vercel + Neon

**Production URL:** https://credit-repair-app-livid.vercel.app
**Vercel project:** `credit-repair-app` (team `devwocs-projects`), production branch `main`, Git-connected (merges to `main` auto-deploy).
**Neon store:** `neon-canary-zebra`, connected via the Vercel-Neon marketplace integration (`vercel storage connect`), same mechanism as `tax-liens-agent`'s `neon-almond-magnet`. Replaces a prior manual `DATABASE_URL`/`NEON_AUTH_BASE_URL` pair that pointed at a dead Render-internal host (`getaddrinfo ENOTFOUND`), which is why `/api/portal/*` was 500ing before this fix.

What was done:
- Removed the stale `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET` production/preview/development env vars.
- `vercel install neon --non-interactive` to provision a fresh store, then `vercel storage connect` to link it to `credit-repair-app` across all three environments. This wrote `DATABASE_URL`, `NEON_AUTH_BASE_URL`, and the rest of the Neon-issued vars automatically — no values were typed or pasted.
- Checked out `origin/main` (915a085) in a clean worktree, `npm ci`, pulled production env with `vercel env pull`, ran `npm run db:migrate` (drizzle-kit migrate, not push). All 4 migrations (`0000`–`0003`) applied — verified `drizzle.__drizzle_migrations` row count = 4 and all 12 expected tables present.
- `npx tsc --noEmit` clean, `npm run test:run` 63/63 passing on `main`.
- `vercel --prod --yes` → deployment `READY`, aliased to the production URL above.

Smoke test against the live URL (real `curl`, not localhost):
- `GET /` → 200
- `GET /login` → 200
- `GET /signup` → 200
- `GET /dashboard` (no cookie) → 307, `location: /login?callbackUrl=%2Fdashboard`
- `GET /api/clients` (no auth) → 401
- `GET /api/portal/abc123` → **404** (was 500 before the fix — confirms the DB is live/correct)
- `GET /api/auth/get-session` → 200, body `null`, no "Invalid origin" error

**Not set — needs Jordan, not code work:**
- `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` — only Jordan has this key. Not required for Phase 1 (everything above works without it). Required before the Phase 2 dispute-letter AI routes (`src/lib/ai/`) will function in production; until set, those routes will error. Recommended default: `ANTHROPIC_MODEL=claude-sonnet-4-5` (or whatever house default the other agent projects use) once the key is supplied.

**Cleanup item pending Jordan's OK (not touched by this agent):**
- Duplicate Vercel project `credit-repair-app-uuu2` — deploys the same GitHub repo, has no environment variables set, `/api/clients` on it returns 500. Looks like dead weight from an earlier run. Recommend deleting it, but left alone since deleting a Vercel project is a destructive/billing-adjacent action outside this task's scope. Jordan: say the word and it's gone.

Linear: [WAY-47](https://linear.app/wayofcode/issue/WAY-47/deploy-scoreos-phase-1-to-vercel-neon-production-from-main) moved to Done.
