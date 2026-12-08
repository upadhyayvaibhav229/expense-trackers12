# Hostinger KVM VPS deployment

This deployment runs the Vite production build, Express API, and MongoDB with Docker Compose. The API and frontend are reachable only through the existing Nginx container. MongoDB has no published host port and stores its data in a named Docker volume.

## Prerequisites

- A Hostinger KVM VPS with Docker Engine and the Docker Compose plugin installed.
- DNS `A` record for `expense-tracker.vaibhavupadhyay.tech` pointing to the VPS public IPv4 address. Add an `AAAA` record only if the VPS has working public IPv6.
- The existing Nginx container publishes host ports 80 and 443 and can be connected to a user-defined Docker network.
- The Nginx container can read the certificate and key at `/etc/letsencrypt/live/expense-tracker.vaibhavupadhyay.tech/`. If certificates use another path, update the two TLS paths in `deploy/nginx/expense-tracker.conf`.

Allow inbound SSH (22), HTTP (80), and HTTPS (443) in the VPS firewall. Do not open MongoDB port 27017 or the API port 5000 to the public internet.

## Clone the repository and create production settings

```bash
sudo mkdir -p /opt/expense-trackers12
sudo chown "$USER":"$USER" /opt/expense-trackers12
git clone https://github.com/upadhyayvaibhav229/expense-trackers12.git /opt/expense-trackers12
cd /opt/expense-trackers12

cp .env.example .env
chmod 600 .env
sed -i "s|^MONGO_ROOT_PASSWORD=.*|MONGO_ROOT_PASSWORD=$(openssl rand -hex 32)|" .env
sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -hex 32)|" .env
```

The generated values are hexadecimal so they can be used safely in the MongoDB URI assembled by Compose. `MONGO_URI` in `.env` references the MongoDB settings above and Compose expands it when it starts the API. Keep `.env` private; never commit it.

Review the non-secret settings in `.env` before starting:

- `MONGO_ROOT_USERNAME`, `MONGO_ROOT_PASSWORD`, `MONGO_DATABASE`: credentials and database for the private MongoDB service.
- `JWT_SECRET`: signing secret for authentication tokens.
- `JWT_EXPIRES_IN`: token lifetime (default `1d`).
- `CLIENT_ORIGINS`: must include `https://expense-tracker.vaibhavupadhyay.tech`.
- `VITE_API_URL`: keep `/api` so the browser uses the same HTTPS origin.

The provided `.env.example` already contains production-safe values for the last three settings. Edit `.env` only if you intentionally need to change them.

## Connect the existing Nginx container

Create the shared network used by the app and the existing proxy:

```bash
docker network inspect expense-tracker-proxy >/dev/null 2>&1 || docker network create expense-tracker-proxy
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}'
```

Set `NGINX_CONTAINER` to the name shown for your existing Nginx container, then attach it to the shared network:

```bash
NGINX_CONTAINER=nginx-proxy
docker inspect --format '{{json .NetworkSettings.Networks}}' "$NGINX_CONTAINER"
docker network connect expense-tracker-proxy "$NGINX_CONTAINER"
```

If Docker reports that the container is already connected, leave it connected. Confirm the certificate files are visible inside the container:

```bash
docker exec "$NGINX_CONTAINER" test -r /etc/letsencrypt/live/expense-tracker.vaibhavupadhyay.tech/fullchain.pem
docker exec "$NGINX_CONTAINER" test -r /etc/letsencrypt/live/expense-tracker.vaibhavupadhyay.tech/privkey.pem
```

The Nginx container must have the host's `/etc/letsencrypt` directory mounted read-only at `/etc/letsencrypt`. If the certificate does not exist, obtain it using the VPS's existing certificate workflow before loading the HTTPS config. For a host with Certbot installed and DNS already pointed to the VPS, standalone issuance is:

```bash
docker stop "$NGINX_CONTAINER"
sudo certbot certonly --standalone --preferred-challenges http -d expense-tracker.vaibhavupadhyay.tech
docker start "$NGINX_CONTAINER"
```

Standalone issuance temporarily stops the proxy, and the container must mount `/etc/letsencrypt` for the resulting certificate to be readable. If your Nginx container is managed by another Compose project, add the shared network and certificate mount to that project's configuration so they persist when that container is recreated.

Install the virtual host configuration. `docker inspect` shows whether `/etc/nginx/conf.d` is bind-mounted; use the corresponding host directory for a persistent install. `docker cp` is a quick install into the current container but will not survive its recreation.

```bash
docker inspect --format '{{range .Mounts}}{{println .Source "->" .Destination}}{{end}}' "$NGINX_CONTAINER"
docker cp deploy/nginx/expense-tracker.conf "$NGINX_CONTAINER:/etc/nginx/conf.d/expense-tracker.conf"
docker exec "$NGINX_CONTAINER" nginx -t
docker exec "$NGINX_CONTAINER" nginx -s reload
```

The config proxies `/api/` to the API container and all other paths to the frontend. The frontend serves the SPA fallback, so direct navigation to `/login` works. It also forwards standard client and HTTPS headers and supports WebSocket upgrades.

## Start the stack

```bash
cd /opt/expense-trackers12
docker compose up -d --build
docker compose ps
```

Compose builds production images; it does not run Vite's or Nodemon's development servers. MongoDB is available only on the private `app_internal` network, and its data persists in the `mongodb_data` volume.

## Schedule recurring transactions

The recurring processor can run as a one-off command inside the backend container. Add this to the VPS user's crontab with `crontab -e` to check for due transactions daily at 00:10 UTC:

```cron
CRON_TZ=UTC
10 0 * * * cd /opt/expense-trackers12 && docker compose exec -T backend npm run job:recurring >> "$HOME/expense-tracker-recurring.log" 2>&1
```

The processor catches up missed occurrences and prevents duplicate entries if it overlaps with the login-time check. Confirm the command manually with `docker compose exec -T backend npm run job:recurring` before adding it to cron. This daily schedule can make a due occurrence appear up to 24 hours later.

## Verify health

```bash
docker compose ps
docker compose exec -T backend node -e "require('http').get('http://127.0.0.1:5000/api/health',r=>{console.log(r.statusCode);process.exit(r.statusCode===200?0:1)}).on('error',e=>{console.error(e.message);process.exit(1)})"
curl -fsS https://expense-tracker.vaibhavupadhyay.tech/api/health
curl -fsSI https://expense-tracker.vaibhavupadhyay.tech/login
```

The health endpoint should return `{"status":"ok"}` and `/login` should return an HTTP success response. In `docker compose ps`, the MongoDB, backend, and frontend services should report healthy.

## View logs

```bash
docker compose logs --tail=100 backend frontend mongodb
docker compose logs -f backend
```

## Update the application

```bash
cd /opt/expense-trackers12
git pull --ff-only origin main
docker compose up -d --build --remove-orphans
docker compose ps
```

Keep the production `.env` in place during updates. Review logs and repeat the health checks after each deployment.

## Back up MongoDB

Create a compressed archive on the VPS. The command reads MongoDB credentials from the MongoDB container environment, not from shell history:

```bash
cd /opt/expense-trackers12
mkdir -p backups
docker compose exec -T mongodb sh -c 'mongodump --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --db "$MONGO_DATABASE" --archive --gzip' > "backups/mongo-$(date +%F-%H%M%S).archive.gz"
```

Copy backups off the VPS and restrict access to them; they contain personal financial data. To restore an archive, stop the API first and run:

```bash
docker compose stop backend
docker compose exec -T mongodb sh -c 'mongorestore --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --db "$MONGO_DATABASE" --archive --gzip --drop' < backups/your-backup.archive.gz
docker compose start backend
```

## Troubleshooting

- `docker compose config --quiet` validates the Compose configuration without starting containers.
- `docker compose logs backend mongodb` shows connection and database startup errors.
- If the frontend loads but API calls fail, confirm the existing Nginx container is attached to `expense-tracker-proxy`, its config has been reloaded, and `CLIENT_ORIGINS` matches the site's HTTPS origin.
- If Nginx returns 502 after a stack update, run `docker exec "$NGINX_CONTAINER" nginx -t` and reload Nginx. The deployment config uses Docker DNS so service IP changes are resolved again.
