#!/bin/bash
set -euo pipefail
: "${FORUM_DATABASE_URL:?}" "${ACCESS_TOKEN_KEY:?}" "${REFRESH_TOKEN_KEY:?}"
port=${PORT:-10000}
revision=${RAILWAY_GIT_COMMIT_SHA:-$(tr -d '\r\n' < revision)}
[[ $port =~ ^[0-9]{1,5}$ && $revision =~ ^([a-f0-9]{40}|local)$ ]]
sed -e "s/__PORT__/$port/g" -e "s/__REVISION__/$revision/g" nginx.conf >/tmp/forum.conf
nginx -t -c /tmp/forum.conf
node wait-ready.mjs postgres
DATABASE_URL="$FORUM_DATABASE_URL" npm run migrate up
HOST=127.0.0.1 PORT=5000 node src/app.js &
api=$!
trap 'kill "$api" 2>/dev/null || true' EXIT
node wait-ready.mjs express
nginx -c /tmp/forum.conf -g 'daemon off;' &
proxy=$!
trap 'kill "$api" "$proxy" 2>/dev/null || true' EXIT
wait -n "$api" "$proxy"
exit 1
