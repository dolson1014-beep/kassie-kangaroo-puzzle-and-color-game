#!/usr/bin/env bash
# Zip the built site for a Netlify drag-and-drop deploy.
set -e
cd "$(dirname "$0")"
out="${1:-hoppin-party-netlify.zip}"
rm -f "$out"
(cd party/netlify && zip -qr -X "../../$out" . -x '.*')
echo "Wrote $out"
