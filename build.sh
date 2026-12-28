#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
version=$(python3 - "$@" <<'PY'
import re, sys, tomllib
v = sys.argv[1].removeprefix('v') if len(sys.argv)>1 else tomllib.load(open("market/Cargo.toml","rb"))["package"]["version"]
if not re.fullmatch(r'(?:0|[1-9][0-9]{0,4})(?:\.(?:0|[1-9][0-9]{0,4})){2}',v) or max(map(int,v.split('.'))) > 65535:
    sys.exit("Expected X.Y.Z, e.g. 2.2.0")
print(v)
PY
)
export CARGO_TARGET_X86_64_PC_WINDOWS_GNU_LINKER=x86_64-w64-mingw32-gcc-posix
export STALZONE_VERSION="$version"
export STALZONE_REPOSITORY="${STALZONE_REPOSITORY:-${GITHUB_REPOSITORY:-}}"
target=x86_64-pc-windows-gnu
dir="$PWD/dist"
mkdir -p "$dir"
out="$dir/StalzoneMarket-Update-$version.zip"
portable="StalzoneLauncher-Win64-$version.zip"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
(cd market && node test.cjs && cargo test --locked && cargo build --locked --release --target "$target" -j4)
cargo run --manifest-path launcher/Cargo.toml --release --locked --bin pack -- "$version" "market/target/$target/release/zone-market.exe" WebView2Loader.dll NOTES.txt "$out"
export MARKET_ZIP="$out"
(
  cd launcher
  cargo test --locked
  cargo test --locked -- --ignored
  cargo build --release --locked --target "$target" --bin market-launcher -j4
)
makensis -V2 "-DVERSION=$version" installer.nsi
mkdir "$stage/portable"
cp "launcher/target/$target/release/market-launcher.exe" "$stage/portable/StalzoneLauncher.exe"
cp market/README-RU.txt "$stage/portable"
cp -R licenses "$stage/portable/Licenses"
(cd "$stage/portable" && zip -rq "$stage/$portable" .)
mv "$stage/$portable" "$dir/$portable"
(cd "$dir" && sha256sum StalzoneMarket-Setup.exe "$portable" "$(basename "$out")" > SHA256SUMS.txt)
