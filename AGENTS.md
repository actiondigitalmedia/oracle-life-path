# Oracle Life Path — Agent Playbook

This file tells Cursor agents how to work on this project without breaking production.

## Source of truth

- **Live site:** `https://www.oraclelifepath.org` runs on the Racknerd VPS at `/home/sunshine_awakenings1/apps/oracle-life-path`
- **GitHub:** `actiondigitalmedia/oracle-life-path` is the review/PR copy
- GitHub changes do **not** update the live site until someone deploys (`git pull` + frontend build + `pm2 restart oracle-backend`)

## Default workflow (pick one)

| Goal | Use | Affects live site? |
|------|-----|--------------------|
| Fix / debug live site while user is away | **Option A** — SSH chat background agent on VPS | Yes |
| Feature work to review later | **Option B** — Cloud/GitHub agent opening a PR | No until deploy |
| Recurring PR review / scheduled checks | **Option C** — Cursor Automations | No until deploy |

**Default for this project:** Option A for production fixes. Option B for net-new features. Option C for PR review automation.

## Protected paths (do not casually overwrite)

These are production-critical and often ahead of older GitHub snapshots:

- `backend/llm.js` — DeepSeek LLM (`deepseek-v4-flash`)
- `backend/index.js` — Express API + LLM persistence
- `backend/oracle_cli.py` — Python CLI with static interpretations
- `files/oracle_engine/oracle/systems/human_design.py` — verified HD tables
- `files/oracle_engine/oracle/interpretation/` + `files/oracle_engine/oracle/data/`
- `frontend/src/pages/Readings.jsx`, `Dosha.jsx`, `App.jsx`, `index.css`

Before rewriting any of the above, read the current files and preserve working LLM/Dosha behavior.

## CRITICAL — never wipe production sources

**Incidents:** core files were deleted from disk on **2026-07-06** and again on **2026-07-16 ~07:39 UTC** while PM2 kept serving from memory (zombie process). Restored from checkpoints + agent transcript replay.

**Rules for every agent:**
1. **Never** `rm` / truncate / empty production trees under `apps/oracle-life-path/` (especially `backend/*.js`, `frontend/src/**`, `files/oracle_engine/**`, `memory-bank/**`).
2. Prefer **edit in place** (`apply_patch` / search-replace). Do not “replace the project” from an older GitHub snapshot without an explicit restore plan.
3. Before any large delete or `git clean` / `git reset --hard`: run `~/scripts/backup-oracle.sh checkpoint` and get user approval.
4. After meaningful work: checkpoint again. Keep last 3 checkpoints (script prunes).
5. Cloud/GitHub agents: **PR only**; do not push force to main; do not assume GitHub is newer than the VPS.
6. If files are missing but PM2 is still “online”, **do not restart** until sources are restored.

## Secrets

- Never commit `backend/.env` (contains DeepSeek API key as `deepseekapi`)
- Never commit `venv/`, `frontend/dist/`, `*.db`, or `base44-import/`
- `deepseekapi` must be a **valid** DeepSeek key; 401 errors leave Jyotish/Master LLM empty. Re-enrich with: `cd backend && node scripts/reenrich-user.js <userId>`

## Deploy checklist (after merging a GitHub PR onto the VPS)

```bash
cd ~/apps/oracle-life-path
git pull
cd frontend && npm run build
pm2 restart oracle-backend
```

## How to launch Option A from chat

Ask in the SSH-connected Cursor chat:

> Background agent: [goal]. Test by [method]. Rebuild frontend if needed, restart PM2, report what you fixed. Do not change course without noting it.

## How to launch Option B

Give the GitHub agent the repo and require a **PR** (not direct push to `main`). Tell it to read `AGENTS.md` first.

## Option C — Automations (complete loop)

Finish in **Agents Window → Automations** (not SSH chat). Full drafts:

- `memory-bank/automations-complete-loop.md` — Slack Builder + PR Review + Linear Builder + Jira webhook path
- `memory-bank/automations-slack-builder.md` — Slack-only detail
- `memory-bank/automations-pr-review.md` — PR review detail

**Loop:** Slack and/or Linear (and optionally Jira via webhook) → cloud agent opens a **PR** → PR Review comments → human merges → human deploys VPS. Never let cloud agents SSH or restart PM2.
