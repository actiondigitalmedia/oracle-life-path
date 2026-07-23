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

## Loop overview

```
Slack request ──► Slack Builder ──► GitHub PR
                                         │
Linear issue ──► Linear Builder ─────────┤
                                         ▼
                              PR Review (comment)
                                         │
Jira (optional) ──webhook──► same Builder / triage
                                         │
You review PR ──► merge ──► you deploy VPS
```

## 1) Slack Builder (build from chat)

| Field | Value |
| --- | --- |
| Name | Oracle Life Path Slack Builder |
| Description | Slack-triggered agent that implements agreed feedback as a GitHub PR only |
| Trigger | New message in channel (pick channel in editor) |
| Tools | Open/update GitHub PRs; comment on PRs; reply in Slack thread |
| Instructions | Read AGENTS.md. Never delete production trees; never commit .env. Implement only what the Slack thread asks. Open a PR against actiondigitalmedia/oracle-life-path. Do not deploy, restart PM2, or edit the live VPS. Summarize risks (LLM cost, wipe history). Reply in the triggering Slack thread when done. |
| Repo | actiondigitalmedia/oracle-life-path (default branch) |
| To finish in editor | Connect Slack; pick channel; confirm GitHub write for cloud agents; save + enable |

Control: post in that channel → agent opens/updates a PR → you review → deploy manually.

## 2) PR Review (safety net)

| Field | Value |
| --- | --- |
| Name | Oracle Life Path PR Review |
| Description | When a PR opens, review for LLM/Dosha/deploy-safety regressions |
| Trigger | Pull request opened on actiondigitalmedia/oracle-life-path |
| Tools | Comment on PRs |
| Instructions | Review against AGENTS.md. Flag overwrite of backend/llm.js, Dosha/Dharma flow, Human Design tables without justification. Confirm secrets/.env not committed. Note VPS deploy steps. Post a concise PR comment. |
| To finish in editor | Confirm repo scope; enable PR comment; save |

## 3) Linear Builder (issue → PR)

| Field | Value |
| --- | --- |
| Name | Oracle Life Path Linear Builder |
| Description | When a Linear issue is created for Oracle Life Path, implement as a GitHub PR only |
| Trigger | Linear issue created (pick team/project in editor) |
| Tools | Open/update GitHub PRs; comment on PRs; Linear MCP if connected (update issue / link PR) |
| Instructions | Read AGENTS.md. Implement only the issue scope. Open a PR against actiondigitalmedia/oracle-life-path. Never SSH, PM2, or touch live VPS. Never commit .env. Comment on the PR with summary + risks. If Linear is connected, link the PR on the issue and move status to In Progress / In Review per team conventions. |
| Repo | actiondigitalmedia/oracle-life-path |
| To finish in editor | Connect Linear; pick team/project; confirm GitHub write; save |

Tip: Put oracle-life-path (or a project label) on issues so the agent ignores unrelated work.

## 4) Jira → same loop

Cursor Automations have no native Jira trigger in the editor today. Use one of:

**A — Recommended:** Jira Automation rule → create/mirror a Linear issue (or post a Slack message in the Builder channel) with the ticket summary + acceptance criteria. Slack/Linear Builder does the PR.

**B — Webhook:** Automations → trigger On an incoming HTTP webhook. In Jira Automation, on Issue Created/Updated, HTTP POST to the Cursor webhook URL with issue key, summary, description. Agent instructions: treat payload as the task; open a PR; reply by commenting on the PR (and optionally Slack if configured).

| Field | Value |
| --- | --- |
| Name | Oracle Life Path Jira Webhook Builder |
| Description | Jira webhook kicks a PR-only implementation agent |
| Trigger | Incoming HTTP webhook |
| Tools | Open/update GitHub PRs; comment on PRs |
| Instructions | Read AGENTS.md. Parse the webhook JSON for issue key, summary, description. Implement that scope only as a PR on actiondigitalmedia/oracle-life-path. Never deploy/SSH/PM2. Never commit .env. Title the PR with the Jira key. Comment summary + risks on the PR. |
| To finish in editor | Save to get webhook URL + auth; paste into Jira Automation HTTP request |

## GitHub permissions prerequisite

Cloud agents need write access to open branches/PRs. The VPS deploy key was historically read-only — that is fine for pull; cloud agents need a separate GitHub App / OAuth with PR write on actiondigitalmedia/oracle-life-path.

## Suggested create order (Agents Window)

1. Connect integrations: Slack, GitHub, Linear (Jira via webhook or mirror)
2. Create Slack Builder → enable → smoke-test with a tiny ask
3. Create PR Review → enable → open a draft PR to smoke-test
4. Create Linear Builder → enable → create a small issue to smoke-test
5. Optionally create Jira Webhook Builder + Jira Automation rule

When creating each one in Agents Window, say: use the automate skill and create automation from memory-bank/automations-complete-loop.md section N.

---

**To unlock VPS → GitHub push later:** repo Settings → Deploy keys → add/re-add with **write**:
`ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAILkqII0NKPG2FMlF1H9MXkL0k4z540jNSpiWdh+z6/3m oracle-life-path-deploy`
Then ping me and I'll push the full 2 com
