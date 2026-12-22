#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/infra"

echo "[1/3] Resetting synthetic test/demo activity while keeping core seed intact..."
docker compose --env-file ../.env exec -T postgres psql -U "${POSTGRES_USER:-runin}" -d "${POSTGRES_DB:-runin}" -c "
DELETE FROM chat_messages;
DELETE FROM chat_threads;
DELETE FROM token_usage_logs;
DELETE FROM listening_messages WHERE conversation_id IN (SELECT id FROM listening_conversations WHERE external_thread_id LIKE 'pytest-%');
DELETE FROM listening_conversations WHERE external_thread_id LIKE 'pytest-%';
DELETE FROM quotes WHERE request_id IN (SELECT id FROM service_requests WHERE idempotency_key NOT LIKE 'seed-%' OR idempotency_key IS NULL);
DELETE FROM approval_records WHERE request_id IN (SELECT id FROM service_requests WHERE idempotency_key NOT LIKE 'seed-%' OR idempotency_key IS NULL);
DELETE FROM service_requests WHERE idempotency_key NOT LIKE 'seed-%' OR idempotency_key IS NULL;
"

echo "[2/3] Re-running backend bootstrap & NocoBase 2-way sync..."
docker compose --env-file ../.env restart bff-gateway
sleep 3

echo "[3/3] Checking platform health..."
curl -sf http://127.0.0.1:8100/api/v1/health
echo ""
echo "Demo environment is clean and ready."
