# Roadmap: DeepSeek re-enrich

When `deepseekapi` in `backend/.env` is valid (no more 401 in `pm2 logs`):

```bash
cd ~/apps/oracle-life-path/backend
node scripts/reenrich-user.js 3   # Ivan
# optional: other user ids
pm2 restart oracle-backend --update-env
```

Then hard-refresh Readings — Jyotish rich text, cultural woven reading, and Master Profile should populate.
