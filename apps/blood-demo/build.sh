#!/usr/bin/env bash
# Build the blood-demo static site into dist/.
#
# Uses the pinned Blood compiler below. Set BLOOD=/path/to/blood to use an
# existing install; otherwise a matching `blood` on PATH is used, or the
# official release tarball is downloaded into target/toolchain/ and
# SHA-256 verified. Needs clang + wasm-ld (LLVM 16+) for the wasm32 island.
set -euo pipefail

cd "$(dirname "$0")"

BLOOD_VERSION="0.0.25"

blood_version() {
  "$1" --version 2>/dev/null | awk '{print $2}'
}

resolve_blood() {
  if [ -n "${BLOOD:-}" ]; then
    echo "$BLOOD"
    return
  fi
  if command -v blood >/dev/null 2>&1 && [ "$(blood_version blood)" = "$BLOOD_VERSION" ]; then
    command -v blood
    return
  fi
  local os arch asset sha
  case "$(uname -s)-$(uname -m)" in
    Linux-x86_64)
      asset="blood-${BLOOD_VERSION}-linux-x86_64.tar.gz"
      sha="0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84"
      ;;
    Linux-aarch64 | Linux-arm64)
      asset="blood-${BLOOD_VERSION}-linux-arm64.tar.gz"
      sha="68a0dd09f4386ee8a39c4120857e015fc94afa1830ca98341bb7a0fb294b2249"
      ;;
    Darwin-arm64)
      asset="blood-${BLOOD_VERSION}-macos-arm64.tar.gz"
      sha="d480f13c805a11a829297fd5dcc9cb0cef71fbcbbacae87725dd3edaabdbe566"
      ;;
    *)
      echo "blood-demo: no pinned Blood tarball for $(uname -s)-$(uname -m); install Blood ${BLOOD_VERSION} and set BLOOD=/path/to/blood" >&2
      exit 1
      ;;
  esac
  local dir="target/toolchain/blood-${BLOOD_VERSION}"
  if [ ! -x "$dir/blood" ]; then
    mkdir -p "$dir"
    echo "blood-demo: downloading Blood ${BLOOD_VERSION} (${asset})" >&2
    curl -fsSL "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VERSION}/${asset}" -o "$dir/${asset}"
    if command -v sha256sum >/dev/null 2>&1; then
      echo "${sha}  $dir/${asset}" | sha256sum -c - >/dev/null
    else
      echo "${sha}  $dir/${asset}" | shasum -a 256 -c - >/dev/null
    fi
    tar -xzf "$dir/${asset}" -C "$dir"
  fi
  echo "$PWD/$dir/blood"
}

BLOOD_BIN="$(resolve_blood)"
echo "blood-demo: using $("$BLOOD_BIN" --version) at $BLOOD_BIN"

# Keep the compiler cache/db outside the checkout (Blood requires it) and
# separate from other Blood work on the same machine.
export BLOOD_CACHE_DIR="${BLOOD_CACHE_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/blood-demo/cache}"
mkdir -p "$BLOOD_CACHE_DIR" target
chmod go-w "$BLOOD_CACHE_DIR" 2>/dev/null || true
DB=(--db "${BLOOD_DB:-${XDG_CACHE_HOME:-$HOME/.cache}/blood-demo/db}")

"$BLOOD_BIN" "${DB[@]}" check --all-errors
"$BLOOD_BIN" "${DB[@]}" lint
"$BLOOD_BIN" "${DB[@]}" test --engine native
"$BLOOD_BIN" "${DB[@]}" build treats.root -o target/treats.wasm --emit cdylib --target wasm32-unknown-unknown --opt z
"$BLOOD_BIN" "${DB[@]}" build site.main -o target/site-build
./target/site-build dist
echo "blood-demo: built dist/ - serve it with: python3 -m http.server 4173 --directory apps/blood-demo/dist"
