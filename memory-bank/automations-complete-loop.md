# Oracle Life Path — Complete Automation Loop

Finish these in **Cursor Agents Window → Automations** (SSH chat cannot open the editor).

**Repo:** `actiondigitalmedia/oracle-life-path`  
**Hard rules for every cloud agent:** PR-only; never SSH/PM2/VPS; never commit `.env`; read `AGENTS.md` first; preserve Master Profile blessing style; Dosha/Dharma are guided-profile steps (not nav destinations).

**Deploy stays manual on VPS after you merge:**
```bash
cd ~/apps/oracle-life-path && git pull
cd frontend && npm run build
pm2 restart oracle-backend --update-env
```

---

## Loop overview

```text
Slack request ──► Slack Builder ──► GitHub PR
                                         │
Linear issue ──► Linear Builder ─────────┤
                                         │
Sentry issue ──► Sentry Builder ─────────┤
                                         ▼
                              PR Review (comment only)
                                         │
You review + approve PR ──► merge ──► you deploy VPS
```

**PR approval policy:** humans approve/merge. Automations may **comment** and **open PRs**. Do **not** enable “approve PRs” on Slack / Linear / Sentry builders (avoids self-approving junk).

---

## 1) Slack Builder (build from chat)

| Field | Value |
|-------|--------|
| Name | Oracle Life Path Slack Builder |
| Description | Slack-triggered agent that implements agreed feedback as a GitHub PR only |
| Trigger | New message in channel (pick channel in editor) |
| Tools | Open/update GitHub PRs; comment on PRs; reply in Slack thread |
| Instructions | Read AGENTS.md. Never delete production trees; never commit `.env`. Implement only what the Slack thread asks. Open a PR against `actiondigitalmedia/oracle-life-path`. Do not deploy, restart PM2, or edit the live VPS. Summarize risks (LLM cost, wipe history). Reply in the triggering Slack thread when done. |
| Repo | `actiondigitalmedia/oracle-life-path` (default branch) |
| To finish in editor | Connect Slack; pick channel; confirm GitHub write for cloud agents; save + enable |

**Control:** post in that channel → agent opens/updates a PR → you review → deploy manually.

---

## 2) PR Review (safety net)

| Field | Value |
|-------|--------|
| Name | Oracle Life Path PR Review |
| Description | When a PR opens, review for LLM/Dosha/deploy-safety regressions |
| Trigger | Pull request opened on `actiondigitalmedia/oracle-life-path` |
| Tools | Comment on PRs only — **do not** enable PR approvals |
| Instructions | Review against AGENTS.md. Flag overwrite of `backend/llm.js`, Dosha/Dharma flow, Human Design tables without justification. Confirm secrets/`.env` not committed. Note VPS deploy steps. Post a concise PR comment. Do not approve or merge. |
| To finish in editor | Confirm repo scope; enable PR comment; save |

---

## 3) Linear Builder (issue → PR)

| Field | Value |
|-------|--------|
| Name | Oracle Life Path Linear Builder |
| Description | When a Linear issue is created for Oracle Life Path, implement as a GitHub PR only |
| Trigger | Linear issue created (pick team/project in editor) |
| Tools | Open/update GitHub PRs; comment on PRs; Linear MCP if connected (update issue / link PR). **Do not** enable PR approvals. |
| Instructions | Read AGENTS.md. Implement only the issue scope. Open a PR against `actiondigitalmedia/oracle-life-path`. Never SSH, PM2, or touch live VPS. Never commit `.env`. Comment on the PR with summary + risks. If Linear is connected, link the PR on the issue and move status to In Progress / In Review per team conventions. Do not approve or merge the PR. |
| Repo | `actiondigitalmedia/oracle-life-path` |
| To finish in editor | Connect Linear; pick team/project; confirm GitHub write; leave PR approval **off**; save |

**Tip:** Put `oracle-life-path` (or a project label) on issues so the agent ignores unrelated work.

---

## 4) Sentry Builder (issue → investigate / PR)

| Field | Value |
|-------|--------|
| Name | Oracle Life Path Sentry Builder |
| Description | When a Sentry issue is created, investigate and open a fix PR if safe |
| Trigger | Sentry → **Issue created** (optionally also “Any issue event” later) |
| Tools | Open/update GitHub PRs; comment on PRs. **Do not** enable PR approvals. |
| Instructions | Read AGENTS.md. Investigate the Sentry issue against `actiondigitalmedia/oracle-life-path`. Prefer a minimal, safe fix PR. Never SSH, PM2, or touch live VPS. Never commit `.env`. If the root cause is unclear or risky (secrets, wipe history, broad refactors), comment on the PR or stop with a triage note instead of guessing. Do not approve or merge. |
| Repo | `actiondigitalmedia/oracle-life-path` |
| To finish in editor | Connect Sentry; pick project; leave PR approval **off**; save |

---

## GitHub permissions prerequisite

Cloud agents need **write** access to open branches/PRs. The VPS deploy key was historically **read-only** — that is fine for pull; cloud agents need a separate GitHub App / OAuth with PR write on `actiondigitalmedia/oracle-life-path`.

---

## Suggested create order (Agents Window)

1. Connect integrations on cursor.com: Slack, GitHub, Linear, Sentry
2. Create **Slack Builder** → enable → smoke-test with a tiny ask
3. Create **PR Review** → enable → open a draft PR to smoke-test
4. Create **Linear Builder** → enable → create a small issue to smoke-test
5. Create **Sentry Builder** → enable → smoke-test with a test issue if needed

UI path: https://cursor.com/automations (not desktop Settings).
