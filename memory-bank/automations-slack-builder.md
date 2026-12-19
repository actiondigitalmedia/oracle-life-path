# Cursor Automations Draft — Slack PR-only Builder

Finish this in the **Agents Window → Automations**. This SSH session cannot open the Automations editor.

## Draft

| Field | Value |
|-------|--------|
| Name | Oracle Life Path Slack Builder |
| Description | Slack-triggered agent that implements agreed feedback as a GitHub PR only |
| Trigger | Slack message in chosen channel (pick in editor) |
| Tools | GitHub PR create/comment; no VPS SSH |
| Instructions | Read AGENTS.md. Never delete production trees; never commit `.env`. Implement only what the Slack thread asks. Open a PR against `actiondigitalmedia/oracle-life-path`. Do not deploy, restart PM2, or edit the live VPS. Summarize risks (LLM cost, wipe history). Reply in the Slack thread. |
| Repo | `actiondigitalmedia/oracle-life-path` |
| To finish in editor | Connect Slack; pick channel; confirm GitHub write access for the cloud agent; save + enable |

## How you control it

1. Open Cursor **Agents Window** → Automations
2. Create new automation using the table above
3. Connect Slack and pick the channel
4. Confirm the cloud agent can push branches / open PRs (repo write access — VPS deploy key was historically read-only)
5. Save and enable
6. Post in that Slack channel (e.g. “Expand Dosha balance advice per latest plan”) → agent opens/updates a PR → you review → VPS deploy stays manual (`git pull` + frontend build + `pm2 restart --update-env`) when you approve

## What this does NOT do

- No SSH to the VPS
- No PM2 restart
- No live edits under `/home/sunshine_awakenings1/apps/oracle-life-path`
- No `.env` commits

## Prerequisite

GitHub write access for cloud agents on `actiondigitalmedia/oracle-life-path`. If PRs cannot be pushed, fix repo permissions first.
