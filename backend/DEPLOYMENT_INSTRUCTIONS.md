# AI Test Case Generation - Deployment Instructions

## Changes Made

### Backend Improvements

1. **`src/api/services/aiTestService.ts`**
   - Added lazy OpenAI initialization with API key validation
   - Added request ID tracking for all requests
   - Enhanced error logging with detailed information
   - Specific error messages for different failure scenarios (missing key, invalid key, rate limits, etc.)
   - Logs API key presence (without exposing the actual key)

2. **`src/api/controllers/testCases/aiTestCases.controller.ts`**
   - Added request ID tracking
   - Added detailed request/response logging
   - Improved error responses with request IDs for tracking
   - Better error handling with context

3. **`src/types/aiTestCases.ts`**
   - Added `requestId` field to `AITestCaseResponse` interface

### Frontend Improvements

4. **`next.config.ts`**
   - Updated rewrite rule to use environment variable instead of hardcoded `localhost:3001`
   - Now uses `NEXT_PUBLIC_BACKEND_URL` or `NEXT_PUBLIC_BASE_URL` environment variable
   - Falls back to `localhost:3001` for local development

## Deployment Steps

### Backend Deployment

1. **Deploy the updated backend code to your server:**
   ```bash
   # On your server
   cd ~/jeevanbe/testcopilot-backend
   git pull  # or however you deploy
   npm install  # if dependencies changed
   npm run build
   pm2 restart tb-copilot-backend
   ```

2. **Verify the environment file exists:**
   ```bash
   # Ensure .env.development (or .env.production) has OPENAI_API_KEY
   cat .env.development | grep OPENAI_API_KEY
   ```

3. **Check logs after restart:**
   ```bash
   pm2 logs tb-copilot-backend --lines 50
   # You should see: "Server running in development mode"
   ```

### Frontend Deployment

1. **Set the backend URL environment variable:**
   
   **For Vercel/Amplify/Other platforms:**
   - Add environment variable: `NEXT_PUBLIC_BACKEND_URL`
   - Value should be your backend URL, e.g.:
     - `http://your-ec2-ip:3001` (if backend is on EC2)
     - `https://api.yourdomain.com` (if using a domain)
     - `https://your-backend-domain.com` (if using a subdomain)

   **For local development:**
   - No changes needed - it will default to `http://localhost:3001`

2. **Deploy the updated frontend code**

3. **Verify the rewrite is working:**
   - Check browser network tab when calling the endpoint
   - The request should go to your backend URL, not localhost

## Testing

### Test the endpoint directly on server:
```bash
curl -X POST http://localhost:3001/api/v1/ai/test-cases/generate \
  -H "Content-Type: application/json" \
  -d '{"title": "Test Login Functionality"}'
```

### Test from frontend:
1. Open the application
2. Try to generate a test case using the "Write with AI" feature
3. Check browser console for any errors
4. Check backend logs for detailed request information

## Logging

After deployment, you'll see detailed logs like:

**On successful request:**
```
[ctrl-1234567890-abc] Received request to generate AI test case
[ai-tc-1234567890-xyz] Starting AI test case generation
[ai-tc-1234567890-xyz] Calling OpenAI API
[ai-tc-1234567890-xyz] Successfully received AI response
[ctrl-1234567890-abc] Test case generation successful
```

**On error:**
```
[ai-tc-1234567890-xyz] Error generating test case with AI: {
  requestId: "...",
  error: "...",
  hasApiKey: true/false,
  apiKeyLength: 51,
  status: 401,
  ...
}
```

## Troubleshooting

### If you still get 500 errors:

1. **Check backend logs:**
   ```bash
   pm2 logs tb-copilot-backend --err --lines 100
   ```
   Look for the request ID in the error response and search for it in logs.

2. **Verify environment variable:**
   ```bash
   # On backend server
   echo $NODE_ENV
   cat .env.development | grep OPENAI_API_KEY
   ```

3. **Verify frontend environment variable:**
   - Check your deployment platform's environment variables
   - Ensure `NEXT_PUBLIC_BACKEND_URL` is set correctly
   - The URL should be accessible from the frontend server

4. **Test backend connectivity:**
   ```bash
   # From frontend server, test if it can reach backend
   curl http://your-backend-url:3001/api/v1/ai/test-cases/generate \
     -X POST \
     -H "Content-Type: application/json" \
     -d '{"title": "Test"}'
   ```

## Request ID Tracking

All requests now include a `requestId` in the response. Use this to:
- Track requests across logs
- Debug specific failures
- Correlate frontend errors with backend logs

Example response:
```json
{
  "success": true,
  "data": { ... },
  "requestId": "ctrl-1234567890-abc"
}
```

Or on error:
```json
{
  "success": false,
  "error": "Failed to generate test case. Please try again.",
  "requestId": "ai-tc-1234567890-xyz"
}
```

