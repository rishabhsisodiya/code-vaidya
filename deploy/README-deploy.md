# Deploying Code Vaidya to the VPS

One-time setup, then `./deploy/deploy.sh` for every release. Rishabh runs all of this; nothing here is automated.

Paths used below: the repo is cloned to `/opt/code-vaidya` and the env file lives at `/etc/code-vaidya/.env`. Change them if you like, but then set `CV_ENV_FILE` when running `deploy.sh`.

## 0. Prerequisites on the VPS
- Node 22 LTS, at least 22.18 (`nvm install 22 && nvm alias default 22`)
- Docker with the compose plugin
- Nginx, certbot with the Nginx plugin (`apt install nginx certbot python3-certbot-nginx`)
- PM2: `npm i -g pm2`, then `pm2 startup` (run the command it prints) so the apps start after a reboot
- PM2 log rotation, the same thing Code Vaidya will later check on client servers: `pm2 install pm2-logrotate`
- Read access from the VPS to the private repo `rishabhsisodiya/code-vaidya` (a deploy key works well)

## 1. DNS
Add an `A` record: `codevaidya.riroteglobal.com` → the VPS IPv4 (plus `AAAA` if the VPS has IPv6). Check it with `dig +short codevaidya.riroteglobal.com` before step 3.

## 2. Code and env file
Do this before starting Postgres, because the compose file reads its credentials from the env file.
```bash
sudo mkdir -p /opt/code-vaidya && sudo chown "$USER" /opt/code-vaidya
git clone git@github.com:rishabhsisodiya/code-vaidya.git /opt/code-vaidya

sudo mkdir -p /etc/code-vaidya
sudo cp /opt/code-vaidya/.env.example /etc/code-vaidya/.env
sudo chown "$USER" /etc/code-vaidya/.env && chmod 600 /etc/code-vaidya/.env
```
Edit `/etc/code-vaidya/.env`:
| Variable | Production value |
|---|---|
| `NODE_ENV` | `production` |
| `LOG_LEVEL` | `info` (debug and trace are refused in production) |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | uncomment; use a long random password (`openssl rand -hex 24`) |
| `DATABASE_URL` | `postgresql://<user>:<password>@127.0.0.1:5432/<db>`, using the same values |
| `WORKSPACE_ID` | `node -e "console.log(crypto.randomUUID())"`, generated once and never changed |
| `API_PORT` / `WEB_PORT` | `4000` / `3000`. If you change them, change the `upstream` blocks in the Nginx file too |
| `PUBLIC_BASE_URL` | `https://codevaidya.riroteglobal.com` |
| `API_BASE_URL` | `http://127.0.0.1:4000` |

## 3. Postgres (Docker, Postgres only, no MinIO)
```bash
cd /opt/code-vaidya
docker compose --env-file /etc/code-vaidya/.env -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps     # wait for "healthy"
```
Postgres listens on `127.0.0.1:5432` only. Its data lives in the `pgdata` Docker volume.

## 4. Nginx and TLS
```bash
sudo cp /opt/code-vaidya/deploy/nginx/codevaidya.riroteglobal.com.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/codevaidya.riroteglobal.com.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d codevaidya.riroteglobal.com
```
Certbot adds the HTTPS server block and the redirect, and sets up auto-renewal (check it with `sudo certbot renew --dry-run`).

## 5. First deploy and seed
```bash
cd /opt/code-vaidya
./deploy/deploy.sh                      # install, build, migrate, start cv-api, cv-worker, cv-web
CV_ENV_FILE=/etc/code-vaidya/.env npm run db:seed    # once: creates the "Rirote Global" workspace
pm2 restart cv-worker                   # so the first heartbeat runs right away, now that the workspace exists
```

## 6. Check it
- `curl https://codevaidya.riroteglobal.com/v1/health` returns `"status":"ok","db":"ok"`
- `https://codevaidya.riroteglobal.com` shows the empty dashboard; `/status` shows the API healthy and the worker heartbeat
- `pm2 ls` shows `cv-api`, `cv-worker` and `cv-web` online; `pm2 logs cv-worker` shows `heartbeat`

## Every later release
```bash
cd /opt/code-vaidya && ./deploy/deploy.sh
```
It pulls, runs `npm ci`, builds, runs `prisma migrate deploy`, reloads PM2 with the new commit SHA (shown by `/v1/health`), and exits non-zero if the API is not healthy within 20 s.

## Rollback
```bash
cd /opt/code-vaidya
git checkout <previous-sha>
npm ci && npm run build
GIT_COMMIT=$(git rev-parse --short HEAD) pm2 startOrReload deploy/ecosystem.config.cjs --update-env
```
Migrations are not rolled back automatically. If a release added one, check it before rolling back.
