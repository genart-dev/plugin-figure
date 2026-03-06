#!/usr/bin/env bash
# Render figure plugin test images using the genart CLI.
# Usage: bash test-renders/render.sh
#
# Prerequisites:
#   cd ~/genart-dev/cli && npm link   (makes `genart` available globally)
#   — or use: node ~/genart-dev/cli/dist/index.js render ...

set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"

CLI="${GENART_CLI:-node $HOME/genart-dev/cli/dist/index.js}"

echo "Rendering figure-layers..."
$CLI render "$DIR/figure-layers.genart" -o "$DIR/figure-layers.png"

echo "Done. Output in $DIR/"
