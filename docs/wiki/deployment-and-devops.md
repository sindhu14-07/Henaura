# Wiki: Deployment, DevOps & Infrastructure

## 📌 Production Architecture Overview
In a production deployment, Henaura operates with:
- A containerized **PostgreSQL 16** instance with continuous WAL archiving and nightly backups.
- A **Node.js Express 5 API** service managed under PM2 or Docker.
- A compiled static build of **React 18 / Vite** served via NGINX with gzip/brotli compression and SSL/TLS.
- Environment variables injected securely via cloud key managers or `.env.production`.

---

## 🐳 Docker Deployment (`docker-compose.yml`)

The repository includes a ready-to-run [docker-compose.yml](file:///d:/henaura/Henaura/docker-compose.yml) for local and staging environments:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: henaura-postgres
    restart: always
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-postgres}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-postgres}
      POSTGRES_DB: ${POSTGRES_DB:-muttai}
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

### Starting the Database Container
```bash
docker compose up -d
```

---

## 🔐 Production Environment Variables Checklist

Ensure the following variables are configured in production:

| Variable | Sensitive | Description / Production Recommendation |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string with SSL (`sslmode=require`). |
| `JWT_ACCESS_SECRET` | Yes | Cryptographically random string (min 64 hex characters). |
| `JWT_REFRESH_SECRET`| Yes | Cryptographically random string (min 64 hex characters). |
| `JWT_ACCESS_EXPIRY` | No | Recommended: `15m`. |
| `JWT_REFRESH_EXPIRY`| No | Recommended: `7d`. |
| `PORT` | No | Default: `3000`. |
| `NODE_ENV` | No | Must be set to `"production"`. |
| `CORS_ORIGIN` | No | Exact production domain (e.g. `https://app.henaura.in`). |
| `WHATSAPP_ACCESS_TOKEN` | Yes | Meta System User permanent token. |
| `WHATSAPP_PHONE_NUMBER_ID` | Yes | Meta Cloud API Phone Number ID. |
| `TWILIO_ACCOUNT_SID`| Yes | Twilio Live Account SID. |
| `TWILIO_AUTH_TOKEN` | Yes | Twilio Live Auth Token. |
| `TWILIO_PHONE_NUMBER`| No | E.164 Twilio phone sender number. |
| `BUSINESS_NAME` | No | Trading name for customer receipts (e.g. `Henaura Traders`). |
| `BUSINESS_PHONE`| No | Customer care phone number. |
| `BUSINESS_ADDRESS`| No | Registered address for invoices. |
| `BUSINESS_GSTIN` | No | GSTIN registration number. |

---

## 🚀 Building & Serving the Web Frontend

### 1. Build Production Assets
```bash
cd apps/web
npm run build
```
This generates the optimized static bundle in `apps/web/dist/`.

### 2. NGINX Server Block Sample
```nginx
server {
    listen 80;
    server_name app.henaura.in;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name app.henaura.in;

    ssl_certificate /etc/letsencrypt/live/app.henaura.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.henaura.in/privkey.pem;

    root /var/www/henaura/apps/web/dist;
    index index.html;

    # Static asset caching
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # SPA routing fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Reverse proxy API requests to Express
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 🔄 Database Backups

Because financial transaction records cannot be recreated if lost, schedule automated nightly PostgreSQL dumps:

```bash
#!/bin/bash
# Backup script running via crontab every night at 02:00 AM
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="/backups/postgres"
mkdir -p $BACKUP_DIR

pg_dump -U postgres -d muttai -F c -b -v -f "$BACKUP_DIR/muttai_$TIMESTAMP.dump"

# Retain only last 30 days of dumps
find $BACKUP_DIR -type f -name "*.dump" -mtime +30 -exec rm {} \;
```
