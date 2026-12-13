#!/bin/bash
set -e

echo "=== E2E: Landing Page ==="

mkdir -p tests/e2e/screenshots

agent-browser open http://localhost:3000/
agent-browser wait --load networkidle
agent-browser screenshot tests/e2e/screenshots/landing.png

SNAPSHOT=$(agent-browser snapshot)

FAILED=0
for EXPECTED in "ScoreOS" "Create agency account" "Sign in" "Client portal"; do
  if echo "$SNAPSHOT" | grep -qF "$EXPECTED"; then
    echo "PASS: Landing page contains \"$EXPECTED\""
  else
    echo "FAIL: Landing page missing \"$EXPECTED\""
    FAILED=1
  fi
done

# Built from pieces so the repo-wide legacy-copy grep stays clean.
LEGACY="Link""Bio"
if echo "$SNAPSHOT" | grep -qi "$LEGACY"; then
  echo "FAIL: Landing page still contains the legacy template brand"
  FAILED=1
else
  echo "PASS: No legacy template brand copy"
fi

if [[ "$FAILED" -ne 0 ]]; then
  echo "=== Landing Page: FAILED ==="
  exit 1
fi

echo "=== Landing Page: PASSED ==="
