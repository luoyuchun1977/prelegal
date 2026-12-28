#!/usr/bin/env bash
set -e
docker compose -f "$(dirname "$0")/../compose.yaml" up --build --force-recreate --detach --wait
echo "Prelegal is running at http://localhost:8000"
