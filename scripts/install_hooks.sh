#!/usr/bin/env bash
# install_hooks.sh — installs a pre-commit hook that runs the full test suite.
# Usage: ./scripts/install_hooks.sh

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOOK="$ROOT/.git/hooks/pre-commit"

cat > "$HOOK" << 'EOF'
#!/usr/bin/env bash
# Pre-commit hook: run tests before allowing a commit.
ROOT="$(git rev-parse --show-toplevel)"
"$ROOT/scripts/run_tests.sh"
EOF

chmod +x "$HOOK"
echo "Pre-commit hook installed at $HOOK"
echo "Run 'git commit' to verify it fires, or test directly: $ROOT/scripts/run_tests.sh"
