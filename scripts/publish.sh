#!/bin/zsh
# Build, sign and publish both lists on the maintainer's machine. Keep the keys out of CI.
#   KEY=<official PEM> REVIEWED_KEY=<reviewed-list PEM> [AGENT_HUB_DIR=../agent-hub] zsh scripts/publish.sh
set -euo pipefail
cd "${0:A:h}/.."
: "${KEY:?set KEY to the official list Ed25519 private key file}"
: "${REVIEWED_KEY:?set REVIEWED_KEY to the reviewed list Ed25519 private key file}"
HUB="${AGENT_HUB_DIR:-../agent-hub}"
[[ -z "$(git status --porcelain)" ]] || { echo "Commit the manifests first."; exit 1; }
git fetch -q origin main && [[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] || { echo "Push main first."; exit 1; }
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT
node "$HUB/scripts/registry-build.mjs" --manifests-dir manifests --known-dir known --out-dir "$OUT" --key-file "$KEY" --generated-at now
node "$HUB/scripts/registry-build.mjs" --verify --out-dir "$OUT" --key-file "$HUB/registry/publisher-key.txt"
node "$HUB/scripts/reviewed-build.mjs" --reviewed-dir reviewed --out-dir "$OUT" --key-file "$REVIEWED_KEY"
node "$HUB/scripts/reviewed-build.mjs" --verify --out-dir "$OUT"
# Every released AgentHub must still read this list (see scripts/hub-compat.mjs; ACCEPT_UNREADABLE for known stranded versions).
node scripts/hub-compat.mjs "$HUB" "$OUT/index.json"
TAG="list-$(date -u +%Y%m%d-%H%M%S)"
APPS="$(node -e "const i=require('$OUT/index.json');console.log(i.apps.map(e=>e.manifest.id+' '+e.manifest.version).join('\n'))")"
gh release create "$TAG" "$OUT/index.json" "$OUT/index.json.sig" "$OUT/reviewed.json" "$OUT/reviewed.json.sig" \
  --repo Trac-Systems/agent-hub-apps --target main \
  --title "$TAG" --notes "Apps in this list:"$'\n'"$(print -r -- "$APPS" | sed 's/^/- /')" --latest
echo "Published $TAG"
