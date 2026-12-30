#!/usr/bin/env bash
# Acquire the exact LDraw archive already required by the independent CAD gates.
# Usage: acquire-pinned-ldraw.sh PIN_JSON OUTPUT_ZIP [official-first|artifact-first]
set -euo pipefail
pin="${1:?pin JSON required}"
out="${2:?output archive required}"
mode="${3:-official-first}"
case "$mode" in official-first|artifact-first) ;; *) echo "invalid acquisition mode" >&2; exit 2;; esac
expected="$(jq -er '.archive_sha256 | select(test("^[0-9a-f]{64}$"))' "$pin")"
release="$(jq -er '.release' "$pin")"
official='https://library.ldraw.org/library/updates/complete.zip'
dir="$(mktemp -d)"
trap 'rm -rf "$dir"' EXIT
verify() {
  test -s "$1" && printf '%s  %s\n' "$expected" "$1" | sha256sum -c - && unzip -tq "$1"
}
download_official() {
  local attempt actual
  local -a headers
  for attempt in 1 2 3 4; do
    rm -f "$dir/library.zip"
    headers=()
    if (( attempt % 2 == 0 )); then headers+=(--header 'Cache-Control: no-cache' --header 'Accept-Encoding: identity'); fi
    if curl --fail --location --retry 2 --retry-all-errors --connect-timeout 20 --max-time 180 --silent --show-error "${headers[@]}" "$official" -o "$dir/library.zip"; then
      actual="$(sha256sum "$dir/library.zip" | cut -d' ' -f1)"
      echo "LDraw official attempt=$attempt sha256=$actual expected=$expected"
      if test "$actual" = "$expected" && verify "$dir/library.zip"; then return 0; fi
    fi
    rm -f "$dir/library.zip"
  done
  return 1
}
download_artifact() {
  # Fixed authenticated acquisition of the official, already pinned 2026-11 archive.
  # A future pin cannot silently reuse this fallback; official fetch must satisfy that new pin.
  local token="${GH_TOKEN:-${GITHUB_TOKEN:-}}" api='https://api.github.com/repos/MaviUK/technic-design-lab/actions/artifacts/18214216040'
  local digest='1be814a9513a4a10cafb15ff0dd0486dca95408331b0d302eabd1bf83729c9d7'
  test "$release" = 2026-11 && test "$expected" = 5aa29ab0e89f8956922eb3ccee8bdc98b99c1b51f2766ca3419315b9ad210241 && test -n "$token" || return 1
  rm -f "$dir/library.zip" "$dir/artifact.zip" "$dir/artifact.json" "$dir/metadata.json"
  curl --fail --retry 2 --retry-all-errors --connect-timeout 20 --max-time 60 --silent --show-error --header "Authorization: Bearer $token" --header 'Accept: application/vnd.github+json' "$api" -o "$dir/artifact.json" || return 1
  jq -e --arg digest "sha256:$digest" '
    .id == 18214216040 and .name == "pinned-ldraw-2026-11-exact-acquisition" and .expired == false and .digest == $digest and
    .workflow_run.id == 52685576530 and .workflow_run.repository_id == 1503250968 and .workflow_run.head_repository_id == 1503250968 and
    .workflow_run.head_sha == "ab1d92658bf4f0da5c74e5ca0b4a8f1cd73aecbf"
  ' "$dir/artifact.json" >/dev/null || return 1
  curl --fail --location --retry 2 --retry-all-errors --connect-timeout 20 --max-time 180 --silent --show-error --header "Authorization: Bearer $token" --header 'Accept: application/vnd.github+json' "$api/zip" -o "$dir/artifact.zip" || return 1
  printf '%s  %s\n' "$digest" "$dir/artifact.zip" | sha256sum -c - || return 1
  unzip -p "$dir/artifact.zip" metadata.json > "$dir/metadata.json" || return 1
  jq -e --arg release "$release" --arg sha "$expected" --arg url "$official" '.release == $release and .archive_sha256 == $sha and .official_url == $url and .size_bytes == 137100624 and .verified_exact_pinned_bytes == true' "$dir/metadata.json" >/dev/null || return 1
  unzip -p "$dir/artifact.zip" library.zip > "$dir/library.zip" || return 1
  verify "$dir/library.zip" || return 1
  echo "LDraw authenticated verified artifact 18214216040 (original official archive)"
}
if test "$mode" = artifact-first; then
  if ! download_artifact && ! download_official; then echo 'No exact pinned LDraw archive acquired' >&2; exit 1; fi
else
  if ! download_official && ! download_artifact; then echo 'No exact pinned LDraw archive acquired' >&2; exit 1; fi
fi
# Verify again at the boundary; failed or mismatched bytes never replace the output.
verify "$dir/library.zip"
destination="$(dirname "$out")"
mkdir -p "$destination"
stage="$(mktemp "$destination/.ldraw-verified.XXXXXXXX")"
trap 'rm -rf "$dir"; rm -f "$stage"' EXIT
cp "$dir/library.zip" "$stage"
verify "$stage"
mv -f "$stage" "$out"
echo "Verified exact LDraw $release: $expected"
