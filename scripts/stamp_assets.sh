#!/usr/bin/env bash
# Stamp a content hash onto the CSS/JS URLs in index.html, at deploy time.
#
# index.html refers to assets as e.g. js/app.js?v=dev. Cloudflare tells
# browsers to cache JS and CSS for 4 hours, so without a changing URL a
# returning visitor can run old JS against a new page and new data. This
# replaces every ?v=dev with ?v=<hash of all CSS and JS>, so the URLs change
# exactly when the code does (daily data-only deploys keep the same URLs and
# stay cached).
#
# Usage: scripts/stamp_assets.sh [site_dir]   (default: current directory)
# Prints the version to stdout. Edits index.html in place: run it on the
# deploy checkout, not your working copy.
set -euo pipefail
cd "${1:-.}"

# Every local stylesheet and script must carry the placeholder, or it would
# silently go out unversioned.
unversioned=$(grep -oE '(src|href)="(css|js)/[^"]+"' index.html | grep -v '?v=dev"' || true)
if [ -n "$unversioned" ]; then
  echo "index.html has assets without ?v=dev:" >&2
  echo "$unversioned" >&2
  exit 1
fi

if command -v sha256sum >/dev/null; then hash_cmd=(sha256sum); else hash_cmd=(shasum -a 256); fi
version=$(cat css/*.css js/*.js | "${hash_cmd[@]}" | cut -c1-10)
sed -i.bak "s/?v=dev\"/?v=${version}\"/g" index.html && rm -f index.html.bak
if grep -q '?v=dev' index.html; then
  echo "failed to stamp every asset" >&2
  exit 1
fi
echo "$version"
