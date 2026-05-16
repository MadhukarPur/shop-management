#!/usr/bin/env bash
# run_tests.sh — run backend and frontend test suites.
# Usage: ./scripts/run_tests.sh [--backend-only] [--frontend-only]
#
# Exit code is 0 only when both suites pass.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT/backend"
FRONTEND_DIR="$ROOT/frontend"

BACKEND=true
FRONTEND=true

for arg in "$@"; do
  case "$arg" in
    --backend-only)  FRONTEND=false ;;
    --frontend-only) BACKEND=false ;;
    --help|-h)
      echo "Usage: $0 [--backend-only] [--frontend-only]"
      exit 0
      ;;
  esac
done

PASS=0
FAIL=0

print_header() {
  echo ""
  echo "═══════════════════════════════════════════"
  echo "  $1"
  echo "═══════════════════════════════════════════"
}

# ── Backend ────────────────────────────────────────────────────────────────────
if $BACKEND; then
  print_header "Backend — pytest"

  if [ ! -f "$BACKEND_DIR/venv/bin/activate" ]; then
    echo "ERROR: backend venv not found at $BACKEND_DIR/venv"
    echo "       Run: cd backend && python -m venv venv && source venv/bin/activate && pip install -r requirements.txt"
    FAIL=$((FAIL + 1))
  else
    cd "$BACKEND_DIR"
    source venv/bin/activate

    if ! python -m pytest -q --tb=short 2>&1; then
      echo ""
      echo "✗ Backend tests FAILED"
      FAIL=$((FAIL + 1))
    else
      echo ""
      echo "✓ Backend tests PASSED"
      PASS=$((PASS + 1))
    fi

    deactivate
  fi
fi

# ── Frontend ───────────────────────────────────────────────────────────────────
if $FRONTEND; then
  print_header "Frontend — vitest"

  if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
    echo "ERROR: node_modules not found. Run: cd frontend && npm install"
    FAIL=$((FAIL + 1))
  else
    cd "$FRONTEND_DIR"

    if ! npm run test -- --run 2>&1; then
      echo ""
      echo "✗ Frontend tests FAILED"
      FAIL=$((FAIL + 1))
    else
      echo ""
      echo "✓ Frontend tests PASSED"
      PASS=$((PASS + 1))
    fi
  fi
fi

# ── Summary ────────────────────────────────────────────────────────────────────
echo ""
echo "═══════════════════════════════════════════"
echo "  Results: $PASS passed, $FAIL failed"
echo "═══════════════════════════════════════════"

[ $FAIL -eq 0 ]
