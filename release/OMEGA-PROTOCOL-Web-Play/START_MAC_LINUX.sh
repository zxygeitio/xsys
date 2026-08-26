#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
PORT="${PORT:-8787}"
printf '\nOMEGA PROTOCOL local play server\nOpening http://localhost:%s\n\n' "$PORT"
if command -v python3 >/dev/null 2>&1; then
  python3 -m http.server "$PORT"
elif command -v python >/dev/null 2>&1; then
  python -m http.server "$PORT"
else
  printf 'Python 3 was not found. Install Python or deploy this folder to a static host.\n' >&2
  exit 1
fi
