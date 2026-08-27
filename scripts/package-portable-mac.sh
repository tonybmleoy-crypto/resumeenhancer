#!/bin/bash
# Builds a self-contained, double-click-to-run copy of the app for macOS
# (both Apple Silicon and Intel). Produces dist/ResumeApp-portable-mac.tar.gz.
#
# Run from Git Bash on Windows, or any POSIX shell. Requires: npm, curl, tar.
# NOTE: this cannot be tested on an actual Mac from this environment — it's
# built to the documented conventions (official signed Node.js binaries,
# npm registry tarballs for the darwin-* native packages) but has not been
# run end-to-end on real hardware. If a friend hits an issue, iterate here.

set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

NODE_VERSION="24.15.0"
SHARP_VERSION="0.35.3"
SHARP_LIBVIPS_VERSION="1.3.2"
CANVAS_VERSION="1.0.8"

echo "1/6 Building production bundle..."
npm run build

STANDALONE="$ROOT/.next/standalone"
BUILD="$ROOT/.mac-build"
rm -rf "$BUILD"
mkdir -p "$BUILD"

echo "2/6 Copying static assets..."
mkdir -p "$STANDALONE/.next"
cp -r "$ROOT/.next/static" "$STANDALONE/.next/static"
[ -d "$ROOT/public" ] && cp -r "$ROOT/public" "$STANDALONE/public"

echo "3/6 Filling gaps left by Next's file tracing (same list the Windows build uses)..."
DEV_ONLY="$ROOT/scripts/dev-only-packages.txt"
for pkg in $(ls "$ROOT/node_modules"); do
  if [ ! -e "$STANDALONE/node_modules/$pkg" ] && ! grep -qxF "$pkg" "$DEV_ONLY"; then
    mkdir -p "$(dirname "$STANDALONE/node_modules/$pkg")"
    cp -r "$ROOT/node_modules/$pkg" "$STANDALONE/node_modules/$pkg"
  fi
done

echo "3b/6 Patching Turbopack hashed-external aliases..."
find "$ROOT/.next/server" -name "*.nft.json" 2>/dev/null | while read -r f; do
  { grep -oE '"[^"]*node_modules/(@[a-zA-Z0-9._-]+/[a-zA-Z0-9._-]+|[a-zA-Z0-9._-]+)-[a-f0-9]{16}"' "$f" || true; } | \
  sed -E 's#.*node_modules/##; s/"$//' | while read -r alias; do
    base="$(echo "$alias" | sed -E 's/-[a-f0-9]{16}$//')"
    src="$STANDALONE/node_modules/$base"
    dst="$STANDALONE/node_modules/$alias"
    if [ -d "$src" ] && [ ! -e "$dst" ]; then
      cp -r "$src" "$dst"
    fi
  done
done

# Copy the fully patched standalone output into the mac build workspace.
cp -r "$STANDALONE/." "$BUILD/"

echo "4/6 Adding macOS-native binaries (sharp, @napi-rs/canvas — arm64 + x64)..."
CACHE="$ROOT/.cache/mac-native"
mkdir -p "$CACHE"
fetch_pkg() {
  local scope_pkg="$1" version="$2"
  local basename="${scope_pkg#*/}"
  local tgz="$CACHE/${basename}-${version}.tgz"
  [ -f "$tgz" ] || curl -sL -o "$tgz" "https://registry.npmjs.org/${scope_pkg}/-/${basename}-${version}.tgz"
  local dest="$BUILD/node_modules/$scope_pkg"
  rm -rf "$dest"
  mkdir -p "$(dirname "$dest")"
  local tmp="$CACHE/extract-${basename}-${version}"
  rm -rf "$tmp"; mkdir -p "$tmp"
  tar -xzf "$tgz" -C "$tmp"
  mv "$tmp/package" "$dest"
  rm -rf "$tmp"
}
fetch_pkg "@img/sharp-darwin-arm64" "$SHARP_VERSION"
fetch_pkg "@img/sharp-darwin-x64" "$SHARP_VERSION"
fetch_pkg "@img/sharp-libvips-darwin-arm64" "$SHARP_LIBVIPS_VERSION"
fetch_pkg "@img/sharp-libvips-darwin-x64" "$SHARP_LIBVIPS_VERSION"
fetch_pkg "@napi-rs/canvas-darwin-arm64" "$CANVAS_VERSION"
fetch_pkg "@napi-rs/canvas-darwin-x64" "$CANVAS_VERSION"
# Windows-only natives are dead weight in a mac-only package.
rm -rf "$BUILD/node_modules/@img/sharp-win32-x64" "$BUILD/node_modules/@napi-rs/canvas-win32-x64-msvc"

echo "5/6 Fetching portable Node.js runtimes (arm64 + x64)..."
for arch in arm64 x64; do
  cached="$CACHE/node-v$NODE_VERSION-darwin-$arch.tar.gz"
  [ -f "$cached" ] || curl -sL -o "$cached" "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-darwin-$arch.tar.gz"
  tmp="$CACHE/extract-node-$arch"
  rm -rf "$tmp"; mkdir -p "$tmp"
  tar -xzf "$cached" -C "$tmp"
  mkdir -p "$BUILD/node-mac/$arch"
  cp "$tmp/node-v$NODE_VERSION-darwin-$arch/bin/node" "$BUILD/node-mac/$arch/node"
  rm -rf "$tmp"
done

cp "$ROOT/portable-assets/Start.command" "$BUILD/Start.command"
cp "$ROOT/portable-assets/README-mac.txt" "$BUILD/README.txt"
chmod +x "$BUILD/Start.command" "$BUILD/node-mac/arm64/node" "$BUILD/node-mac/x64/node"

echo "6/6 Archiving (tar preserves the executable bits zip on Windows would drop)..."
DIST="$ROOT/dist"
mkdir -p "$DIST"
OUT_TAR="$DIST/ResumeApp-portable-mac.tar"
OUT="$DIST/ResumeApp-portable-mac.tar.gz"
rm -f "$OUT_TAR" "$OUT"
(cd "$BUILD" && tar -cf "$OUT_TAR" --mode='755' Start.command node-mac && \
                tar -rf "$OUT_TAR" .next node_modules package.json public server.js src README.txt)
gzip -9 "$OUT_TAR"

rm -rf "$BUILD"
echo ""
echo "Done: $OUT"
