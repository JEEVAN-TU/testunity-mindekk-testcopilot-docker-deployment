#!/bin/bash

# Test script to check if the backend API is working
# Usage: ./test-api.sh

BASE_URL="http://localhost:3001"
ENDPOINT="/api/v1/testCases/createManualTestCase"

echo "Testing Backend API..."
echo "======================"
echo ""

# Test 1: Check if server is running
echo "1. Checking if server is running..."
if curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/v1/testCases" | grep -q "200\|401\|403\|404"; then
    echo "   ✓ Server is responding"
else
    echo "   ✗ Server is not responding"
    exit 1
fi

echo ""

# Test 2: Test the createManualTestCase endpoint (will fail without auth, but shows if endpoint exists)
echo "2. Testing createManualTestCase endpoint..."
echo "   Sending POST request to $BASE_URL$ENDPOINT"
echo ""

RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$BASE_URL$ENDPOINT" \
  -H "Content-Type: application/json" \
  -H "project-id: 68df50bbb301aa0e1e525e8b" \
  -d '{
    "title": "Test Case",
    "description": "Test Description",
    "status": "toDo",
    "state": "new",
    "automationStatus": "NOT_AUTOMATED",
    "priority": "high",
    "typeOfTestCase": "SMOKE",
    "preCondition": "Test precondition",
    "steps": [{"stepDescription": "Step 1"}],
    "expectedResult": ["Expected result"],
    "createdBy": "68df503ab301aa0e1e525e82"
  }')

HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE" | cut -d: -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE/d')

echo "   Response HTTP Code: $HTTP_CODE"
echo "   Response Body:"
echo "$BODY" | jq . 2>/dev/null || echo "$BODY"
echo ""

if [ "$HTTP_CODE" = "401" ] || [ "$HTTP_CODE" = "403" ]; then
    echo "   ✓ Endpoint exists (authentication required)"
elif [ "$HTTP_CODE" = "500" ]; then
    echo "   ⚠ Endpoint exists but has server error"
    echo "   Check server logs for details"
elif [ "$HTTP_CODE" = "400" ]; then
    echo "   ✓ Endpoint exists (validation error expected without proper auth)"
else
    echo "   Response code: $HTTP_CODE"
fi

echo ""
echo "======================"
echo "Test complete!"
echo ""
echo "To check server logs, look at the terminal where nodemon is running"
echo "Common issues:"
echo "  - If you see 'generateNextTestCaseId is not defined', the server needs to restart"
echo "  - If you see authentication errors, that's expected without a valid token"
echo "  - If you see 500 errors, check the server console for the actual error message"






