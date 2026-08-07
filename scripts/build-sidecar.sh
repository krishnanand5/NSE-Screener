#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/server"

TARGETS=(
  "bun-darwin-arm64|nse-server-aarch64-apple-darwin"
  "bun-darwin-x64|nse-server-x86_64-apple-darwin"
  "bun-windows-x64|nse-server-x86_64-pc-windows-msvc.exe"
)

for entry in "${TARGETS[@]}"; do
  target="${entry%%|*}"
  triple="${entry##*|}"
  out="$ROOT/src-tauri/binaries/$triple"
  echo "==> building $target -> $out"
  bun build --compile --target="$target" --outfile="$out" src/index.ts
done

echo "sidecars built"
