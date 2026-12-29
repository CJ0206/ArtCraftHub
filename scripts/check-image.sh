#!/bin/sh
# Starts the built image the way docker-compose.yml does and checks that it works.
# Usage: scripts/check-image.sh <image> <expected version>
set -eu
image=$1; version=$2; name=artcraft-hub-check
cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; }
trap cleanup EXIT
cleanup
docker run -d --name "$name" --init --read-only --tmpfs /tmp --security-opt no-new-privileges:true \
  -e ADMIN_TOKEN=check-image-token -e UPDATE_INTERVAL_HOURS=0 -v /data -p 127.0.0.1:18086:8080 "$image" >/dev/null
url=http://127.0.0.1:18086
i=0
until curl -fsS "$url/healthz" >/dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -ge 30 ]; then echo "::error::The container did not start."; docker logs "$name"; exit 1; fi
  sleep 1
done
fail() { echo "::error::$1"; docker logs "$name"; exit 1; }
curl -fsS "$url/api/apps" | grep -q "\"version\":\"$version\"" || fail "The container does not report version $version."
for f in / /_hub/app.js /_hub/app.css /_hub/bridge.js /_hub/quiet.js /_hub/theme-init.js; do
  curl -fsS -o /dev/null "$url$f" || fail "The container does not serve $f."
done
curl -fsS -o /dev/null -H 'Authorization: Bearer check-image-token' "$url/api/admin/apps" || fail "Admin sign-in does not work."
echo "Container check passed for $version."
