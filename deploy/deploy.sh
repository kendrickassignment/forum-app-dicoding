#!/usr/bin/env bash
set -euo pipefail
root=/srv/forum
[[ $1 =~ ^[a-f0-9]{40}$ ]]
release=$(mktemp -d "$root/releases/$1.XXXXXX")
tar -xf - -C "$release"
cd "$release"
npm ci --include=dev
ln -s "$root/.env" .env
npm run migrate up
npm prune --omit=dev
previous=$(readlink "$root/releases/current" || true)
activate() {
  ln -s "$1" "$release.next" &&
    mv -Tf "$release.next" "$root/releases/current" &&
    sudo -n systemctl restart forum-api
}
if activate "$release" && curl -fsS --retry 8 --retry-connrefused --retry-delay 1 --max-time 5 http://127.0.0.1:5000/health; then
  exit 0
fi
if [[ -n "$previous" ]]; then
  activate "$previous"
fi
exit 1
