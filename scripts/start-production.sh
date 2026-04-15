#!/bin/sh
set -eu

if [ "${RUN_MIGRATIONS_ON_BOOT:-false}" = "true" ]; then
  echo "Running database migrations before boot..."
  node dist/src/database/run-migrations.js
fi

exec node dist/main.js
