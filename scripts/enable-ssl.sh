#!/usr/bin/env bash
set -euo pipefail

DOMAIN="${1:-thh.runin.one}"
APP_DIR="/opt/runin-one-platform"
NGINX_SITE="/etc/nginx/sites-available/runin-one"
ENV_FILE="${APP_DIR}/.env"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run with sudo: sudo $0 ${DOMAIN}" >&2
  exit 1
fi

sed -i "s/^    server_name .*/    server_name ${DOMAIN} 10.10.50.100;/" "${NGINX_SITE}"
nginx -t
systemctl reload nginx

certbot --nginx -d "${DOMAIN}" --non-interactive --agree-tos --register-unsafely-without-email --redirect

python3 - "${ENV_FILE}" "${DOMAIN}" <<'PY'
import sys
path, domain = sys.argv[1], sys.argv[2]
with open(path, "r", encoding="utf-8") as f:
    lines = f.read().splitlines()
updates = {
    "COOKIE_SECURE": "true",
    "PUBLIC_BASE_URL": f"https://{domain}",
    "NOCOBASE_PUBLIC_URL": f"https://{domain}/main",
    "CORS_ORIGINS": f"https://{domain},http://10.10.50.100",
}
out = []
seen = set()
for line in lines:
    if "=" in line and not line.lstrip().startswith("#"):
        k = line.split("=", 1)[0].strip()
        if k in updates:
            out.append(f"{k}={updates[k]}")
            seen.add(k)
            continue
    out.append(line)
for k, v in updates.items():
    if k not in seen:
        out.append(f"{k}={v}")
with open(path, "w", encoding="utf-8") as f:
    f.write("\n".join(out) + "\n")
PY

cd "${APP_DIR}"
docker compose -f infra/docker-compose.prod.yml --env-file .env up -d bff-gateway
echo "HTTPS enabled for https://${DOMAIN}"
