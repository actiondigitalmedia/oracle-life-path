# Cursor Automations Draft — PR Review

Finish this in the **Agents Window** (Automations UI). This chat cannot open the Automations editor unless that handoff tool is available.

## Draft

| Field | Value |
|-------|-------|
| Name | Oracle Life Path PR Review |
| Description | When a PR is opened on oracle-life-path, review for regressions to LLM, Dosha, and deploy safety |
| Trigger | Pull request opened on `actiondigitalmedia/oracle-life-path` |
| Tools | Comment on PRs |
| Instructions | Review the PR against AGENTS.md. Flag any overwrite of `backend/llm.js`, Dosha pages, or Human Design tables without justification. Confirm `.env` / secrets are not committed. Summarize deploy steps needed for the VPS. Post a concise PR comment. |
| Resolved settings | Repo: `actiondigitalmedia/oracle-life-path` |
| To finish in editor | Select repo if not prefilled; enable PR comment action; save |

## How to create it

1. Open Cursor **Agents Window**
2. Click **Try Automations** / Automations
3. Create new automation using the table above
4. Save and enable

## What this does NOT do

It will not restart PM2 or update `www.oraclelifepath.org`. Deploy remains a separate VPS step.
