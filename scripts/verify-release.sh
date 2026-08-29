#!/usr/bin/env sh
# scripts/verify-release.sh
#
# Verify a downloaded release artefact against an expected SHA-256
# checksum. Designed for POSIX shell so it runs on macOS, Linux, and
# Git Bash without depending on PowerShell.
#
# Usage:
#   ./scripts/verify-release.sh <path-to-release-zip> [expected-sha256]
#
# Exit codes:
#   0  OK
#   1  FAIL (hash mismatch or missing file)
#   2  usage error
#
# The expected hash may be supplied as the second argument. When it is
# omitted, the script prints the computed hash and exits 0 so the
# release maintainer can copy it into the README.

set -eu

usage() {
  cat <<'EOF'
verify-release.sh — verify a release artefact's SHA-256

USAGE
  verify-release.sh <path-to-release-zip> [expected-sha256]

EXAMPLES
  # Compute only (prints hash, exits 0)
  verify-release.sh ./release/OMEGA-PROTOCOL-Web-Play-v1.0.0.zip

  # Verify against an expected hash
  verify-release.sh ./release/OMEGA-PROTOCOL-Web-Play-v1.0.0.zip \
    9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08

  # Bulk verify a directory containing SHA256SUMS.txt
  verify-release.sh ./dist
EOF
}

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then
  usage >&2
  exit 2
fi

TARGET="$1"
EXPECTED="${2:-}"

if [ ! -e "$TARGET" ]; then
  echo "FAIL: $TARGET not found" >&2
  exit 1
fi

# Pick an available SHA-256 command without depending on coreutils.
if command -v sha256sum >/dev/null 2>&1; then
  if [ -d "$TARGET" ] && [ -f "$TARGET/SHA256SUMS.txt" ]; then
    echo "Verifying $TARGET/SHA256SUMS.txt ..."
    (cd "$TARGET" && sha256sum -c SHA256SUMS.txt)
    exit $?
  fi
  HASH=$(sha256sum "$TARGET" | awk '{print $1}')
elif command -v shasum >/dev/null 2>&1; then
  HASH=$(shasum -a 256 "$TARGET" | awk '{print $1}')
elif command -v openssl >/dev/null 2>&1; then
  HASH=$(openssl dgst -sha256 "$TARGET" | awk '{print $NF}')
else
  echo "FAIL: no SHA-256 tool found (need sha256sum / shasum / openssl)" >&2
  exit 1
fi

if [ -z "$EXPECTED" ]; then
  echo "SHA-256 ($TARGET): $HASH"
  echo "OK (no expected hash supplied; pass one as 2nd arg to enforce)."
  exit 0
fi

if [ "$HASH" = "$EXPECTED" ]; then
  echo "OK: $TARGET"
  echo "  expected: $EXPECTED"
  echo "  actual:   $HASH"
  exit 0
fi

echo "FAIL: hash mismatch for $TARGET" >&2
echo "  expected: $EXPECTED" >&2
echo "  actual:   $HASH" >&2
exit 1
