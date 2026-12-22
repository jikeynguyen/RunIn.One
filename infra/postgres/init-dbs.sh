#!/usr/bin/env bash
set -euo pipefail

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  CREATE EXTENSION IF NOT EXISTS vector;
  SELECT 'CREATE DATABASE nocobase' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'nocobase')\gexec
  SELECT 'CREATE DATABASE agenticos' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'agenticos')\gexec
EOSQL

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "agenticos" <<-EOSQL
  CREATE EXTENSION IF NOT EXISTS vector;
EOSQL
