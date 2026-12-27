#!/usr/bin/env bash
# Build the Netlify site into party/netlify (and a plain copy into party/preview),
# then render the app icons. Needs python3, node, the packages in legacy/ (npm ci) and Playwright.
set -e
cd "$(dirname "$0")"
[ -d legacy/node_modules ] || (cd legacy && npm ci)
python3 party/build.py "$PWD"
node k/icon-party.js "$PWD/party/netlify" >/dev/null
rm -f party/netlify/icons/icon.svg
echo "Site ready in party/netlify"
