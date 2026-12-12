#!/bin/bash
set -e

echo "=== E2E: Signup Flow ==="

# Navigate to signup
agent-browser open http://localhost:3000/signup
agent-browser wait --load networkidle
agent-browser screenshot tests/e2e/screenshots/signup-page.png

# Get interactive elements
agent-browser snapshot -i

# Fill signup form
agent-browser find label "Agency Name" fill "Test Agency"
agent-browser find label "Email" fill "test-$(date +%s)@example.com"
agent-browser find label "Password" fill "TestPassword123!"

# Fill slug and wait for availability check
agent-browser find label "Agency URL slug" fill "test-agency-$(date +%s)"
agent-browser wait 1000  # Wait for debounced slug check

# Take screenshot before submit
agent-browser screenshot tests/e2e/screenshots/signup-filled.png

# Submit the form
agent-browser find role button click --name "Create Account"

# Wait for redirect to dashboard
agent-browser wait --url "**/dashboard"
agent-browser wait --load networkidle

# Verify we're on the dashboard page
URL=$(agent-browser get url)
if [[ "$URL" == *"/dashboard"* ]]; then
  echo "PASS: Redirected to dashboard after signup"
else
  echo "FAIL: Expected /dashboard, got $URL"
  exit 1
fi

agent-browser screenshot tests/e2e/screenshots/signup-success.png
echo "=== Signup Flow: PASSED ==="
