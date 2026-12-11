#!/bin/sh
# Copies the eval CLI into the attempt's HOME. Every live case's scaffold runs it first, outside
# the sandbox; scripts/run-evals-live.sh stages it beside the bundle and wrapper template.
set -eu
here=$(dirname "$0")
mkdir -p "$HOME/.local/bin"
cp "$here/harness.mjs" "$HOME/.local/bin/agent-blackboard.mjs"
# The bundled CLI reads its version from ../package.json relative to the bundle (src/version.mts).
cp "$here/../package.json" "$HOME/.local/package.json"
sed "s#__BUNDLE__#$HOME/.local/bin/agent-blackboard.mjs#" "$here/wrapper.tmpl" > "$HOME/.local/bin/agent-blackboard"
chmod +x "$HOME/.local/bin/agent-blackboard"
