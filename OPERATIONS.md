# Oracle Life Path - VPS Operations Guide

## Quick Reference

### Server Details
- **VPS IP**: 172.245.215.6
- **App URL**: http://172.245.215.6
- **Backend Port**: 3000 (proxied via Nginx)
- **Database**: SQLite at ~/apps/oracle-life-path/backend/oracle_life_path.db

---

## Service Commands

### Backend (PM2)
| Action | Command |
|--------|---------|
| Status | `pm2 status` |
| Start | `pm2 start oracle-backend` |
| Stop | `pm2 stop oracle-backend` |
| Restart | `pm2 restart oracle-backend` |
| Logs | `pm2 logs oracle-backend` |
| Logs (tail) | `pm2 logs oracle-backend --lines 50` |

### Nginx
| Action | Command |
|--------|---------|
| Status | `sudo systemctl status nginx` |
| Start | `sudo systemctl start nginx` |
| Stop | `sudo systemctl stop nginx` |
| Restart | `sudo systemctl restart nginx` |
| Reload config | `sudo systemctl reload nginx` |
| Test config | `sudo nginx -t` |

### Fail2Ban
| Action | Command |
|--------|---------|
| Status | `sudo systemctl status fail2ban` |
| Check banned IPs | `sudo fail2ban-client status sshd` |

---

## File Locations

| Item | Path |
|------|------|
| Application | `~/apps/oracle-life-path/` |
| Backend | `~/apps/oracle-life-path/backend/` |
| Frontend (built) | `~/apps/oracle-life-path/frontend/dist/` |
| Database | `~/apps/oracle-life-path/backend/oracle_life_path.db` |
| Environment file | `~/apps/oracle-life-path/backend/.env` |
| Nginx config | `/etc/nginx/sites-available/oracle-life-path` |
| Backup script | `~/scripts/backup-oracle.sh` |
| Backups | `~/backups/oracle-life-path/` |
| Backup log | `~/backups/backup.log` |
| PM2 logs | `~/.pm2/logs/` |

---

## Backup & Restore

### Manual Backup
```bash
~/scripts/backup-oracle.sh
```

### Automatic Backup
- Runs daily at 2:00 AM via cron
- Retains 7 days of backups
- Check: `crontab -l`

### Restore Procedure

1. **Stop the backend**
   ```bash
   pm2 stop oracle-backend
   ```

2. **Restore database**
   ```bash
   # List available backups
   ls -la ~/backups/oracle-life-path/

   # Restore specific backup (replace TIMESTAMP)
   cp ~/backups/oracle-life-path/db_TIMESTAMP.sqlite \
      ~/apps/oracle-life-path/backend/oracle_life_path.db
   chmod 600 ~/apps/oracle-life-path/backend/oracle_life_path.db
   ```

3. **Restore config (if needed)**
   ```bash
   cd /
   sudo tar -xzf ~/backups/oracle-life-path/config_TIMESTAMP.tar.gz
   ```

4. **Restart services**
   ```bash
   pm2 start oracle-backend
   sudo systemctl reload nginx
   ```

### Full Restore (fresh server)

1. Clone repo: `git clone https://github.com/actiondigitalmedia/oracle-life-path.git ~/apps/oracle-life-path`
2. Install dependencies: `cd backend && npm install && cd ../frontend && npm install && npm run build`
3. Restore database from backup
4. Restore .env file from backup
5. Start PM2: `pm2 start npm --name oracle-backend -- start`
6. Copy Nginx config and reload

---

## Troubleshooting

### Backend not responding
```bash
pm2 logs oracle-backend --lines 100
pm2 restart oracle-backend
```

### Nginx errors
```bash
sudo nginx -t                    # Test config
sudo tail -f /var/log/nginx/error.log
```

### Database locked
```bash
pm2 stop oracle-backend
# Wait a few seconds
pm2 start oracle-backend
```

### Check disk space
```bash
df -h
du -sh ~/backups/*
```

---

## SSL Setup (When Domain Ready)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

Certbot auto-renews via systemd timer.

---

## Incident: source wipe (2026-07-16)

Around **07:39 UTC**, many production sources under `~/apps/oracle-life-path` were deleted (`backend/index.js`, `llm.js`, frontend pages, engine data, memory-bank, etc.) while **PM2 kept running old in-memory code**. Live site did not fully crash until restart.

**Restore (2026-07-16):**
1. `git restore` of tracked deletions + checkpoint `20260714_090638` overlay
2. Replay of rich-profile work from agent transcript (auth, cultural zodiacs, Readings UI, llm.js)
3. Frontend rebuild + `pm2 restart oracle-backend`
4. New checkpoint: `~/backups/oracle-life-path-checkpoint-20260716_081358`

**Cultural data** for Ivan (user_id 3) was already in SQLite and survived. **Rich Jyotish LLM** stays empty until `deepseekapi` in `.env` is a valid key, then:

```bash
cd ~/apps/oracle-life-path/backend
node scripts/reenrich-user.js 3
pm2 restart oracle-backend --update-env
```

**Prevention:** see `AGENTS.md` “never wipe production sources”. Always checkpoint before destructive git ops.
