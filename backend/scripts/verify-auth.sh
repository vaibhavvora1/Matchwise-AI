#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-https://matchwise-ai-latest.onrender.com}"
STAMP="$(date +%s)"
TEST_USERNAME="verify_${STAMP}"
TEST_EMAIL="Verify_${STAMP}@Example.COM"
TEST_PASSWORD="TestPass_${STAMP}!"
COOKIE_JAR="$(mktemp)"
trap 'rm -f "$COOKIE_JAR"' EXIT

echo "1) Registering user at $BASE_URL/api/auth/register..."
REGISTER_RES="$(curl -sS -w "\n%{http_code}" -c "$COOKIE_JAR" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"${TEST_USERNAME}\",\"email\":\"${TEST_EMAIL}\",\"password\":\"${TEST_PASSWORD}\"}" \
  "${BASE_URL}/api/auth/register")"
REGISTER_CODE="$(echo "$REGISTER_RES" | tail -n1)"
REGISTER_BODY="$(echo "$REGISTER_RES" | sed '$d')"
echo "   HTTP $REGISTER_CODE: $REGISTER_BODY"
[ "$REGISTER_CODE" = "201" ] || { echo "Register failed"; exit 1; }

echo "2) Logging in (testing lowercase/mixed-case normalization) at $BASE_URL/api/auth/login..."
LOGIN_RES="$(curl -sS -w "\n%{http_code}" -c "$COOKIE_JAR" -b "$COOKIE_JAR" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"  ${TEST_EMAIL}  \",\"password\":\"${TEST_PASSWORD}\"}" \
  "${BASE_URL}/api/auth/login")"
LOGIN_CODE="$(echo "$LOGIN_RES" | tail -n1)"
LOGIN_BODY="$(echo "$LOGIN_RES" | sed '$d')"
echo "   HTTP $LOGIN_CODE"
[ "$LOGIN_CODE" = "200" ] || { echo "Login failed: $LOGIN_BODY"; exit 1; }

echo "3) Refreshing access token at $BASE_URL/api/auth/refresh..."
REFRESH_RES="$(curl -sS -w "\n%{http_code}" -c "$COOKIE_JAR" -b "$COOKIE_JAR" \
  -X POST "${BASE_URL}/api/auth/refresh")"
REFRESH_CODE="$(echo "$REFRESH_RES" | tail -n1)"
REFRESH_BODY="$(echo "$REFRESH_RES" | sed '$d')"
echo "   HTTP $REFRESH_CODE"
[ "$REFRESH_CODE" = "200" ] || { echo "Refresh failed: $REFRESH_BODY"; exit 1; }

ACCESS_TOKEN="$(node -e "const d=JSON.parse(process.argv[1]);process.stdout.write(d.accessToken||'');" "$REFRESH_BODY")"
[ -n "$ACCESS_TOKEN" ] || { echo "Missing accessToken in refresh response"; exit 1; }

echo "4) Calling protected route $BASE_URL/api/user/profile..."
PROFILE_RES="$(curl -sS -w "\n%{http_code}" -b "$COOKIE_JAR" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  "${BASE_URL}/api/user/profile")"
PROFILE_CODE="$(echo "$PROFILE_RES" | tail -n1)"
PROFILE_BODY="$(echo "$PROFILE_RES" | sed '$d')"
echo "   HTTP $PROFILE_CODE: $PROFILE_BODY"
[ "$PROFILE_CODE" = "200" ] || { echo "Protected route failed"; exit 1; }

echo "Auth flow verification passed."
