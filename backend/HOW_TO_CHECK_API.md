# How to Check if Backend API is Working

## Quick Checks

### 1. Check if Server is Running
```bash
# Check if port 3001 is in use
lsof -ti:3001

# Or check if the process is running
ps aux | grep "ts-node.*index.ts" | grep -v grep
```

### 2. Check Server Logs
The server logs are in the terminal where you ran `npm run dev` or `nodemon`. Look for:
- `Server running on http://localhost:3001` - Server started successfully
- `[createManualTestCase] Request received:` - Endpoint is being called
- Error messages with stack traces - Shows what went wrong

### 3. Test the Endpoint Directly

#### Option A: Using the test script
```bash
cd TC/testcopilot-backend
./test-api.sh
```

#### Option B: Using curl
```bash
curl -X POST http://localhost:3001/api/v1/testCases/createManualTestCase \
  -H "Content-Type: application/json" \
  -H "project-id: 68df50bbb301aa0e1e525e8b" \
  -H "Authorization: Bearer YOUR_TOKEN" \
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
  }'
```

### 4. Common Issues and Solutions

#### Issue: "generateNextTestCaseId is not defined"
**Solution:** The server needs to restart to pick up code changes.
```bash
# If using nodemon, it should auto-restart. If not:
# 1. Stop the server (Ctrl+C)
# 2. Restart: npm run dev
```

#### Issue: Port 3001 already in use
**Solution:** Kill the process using the port
```bash
lsof -ti:3001 | xargs kill -9
```

#### Issue: 500 Internal Server Error
**Check:**
1. Look at server console logs for the actual error
2. Check if database is connected
3. Verify environment variables are set correctly
4. Check if the code changes were saved and server restarted

#### Issue: 401 Unauthorized
**Solution:** This is expected - you need a valid authentication token. The endpoint exists and is working.

### 5. Verify Code Changes Are Loaded

Check if the fix is in place:
```bash
# Check the import statement
grep "generateNextTestCaseId" TC/testcopilot-backend/src/api/controllers/testCases/testCases.controller.ts

# Should show:
# import { generateNextTestCaseId, generateNextTestCaseIds } from "../../services/testCases.service";
# testCaseId = await generateNextTestCaseId(projectId);
```

### 6. Check Database Connection

The server logs will show if database connection failed:
- Look for: `MongoServerError` or `MongooseError`
- Check `.env.development` file for correct MongoDB connection string

### 7. Real-time Monitoring

To see requests in real-time, check the server console. The `createManualTestCase` function logs:
- Request received with projectId, createdBy, title
- Any errors during test case ID generation
- Final success or error response

## Expected Behavior

When working correctly:
1. Server starts and shows: `Server running on http://localhost:3001`
2. Database connects successfully
3. POST request to `/api/v1/testCases/createManualTestCase` returns:
   - **200/201**: Success with test case data
   - **400**: Validation error (check request body)
   - **401**: Authentication required (expected without token)
   - **500**: Server error (check logs for details)

## Debugging Steps

1. **Check server is running**: `lsof -ti:3001`
2. **Check server logs**: Look at the terminal running nodemon
3. **Test endpoint**: Use curl or the test script
4. **Verify code**: Check that imports and function calls are correct
5. **Check database**: Verify MongoDB connection in logs
6. **Restart server**: If code changes aren't reflected






