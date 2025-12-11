# Deployment Guide - OpenAI API Key Fix

## What Was Fixed

The LLM service now falls back to environment variables if API keys are not stored in the AI config:
- OpenAI: Falls back to `process.env.OPENAI_API_KEY`
- Anthropic: Falls back to `process.env.ANTHROPIC_API_KEY`
- Google Gemini: Falls back to `process.env.GOOGLE_API_KEY`

## Deployment Options

### Option 1: Deploy via SSH (Recommended for immediate deployment)

If you have SSH access to the server, run this command:

```bash
# From your local machine
cd /Users/testunity/Documents/TESTUNITY/TC/testcopilot-backend

# Copy the deployment script to server and run it
scp deploy-server.sh ubuntu@YOUR_SERVER_IP:~/deploy-server.sh
ssh ubuntu@YOUR_SERVER_IP "chmod +x ~/deploy-server.sh && ~/deploy-server.sh"
```

Or use the automated deploy script:

```bash
# Set your server details
export EC2_HOST="your-server-ip-or-domain"
export EC2_USER="ubuntu"
export EC2_KEY_PATH="~/.ssh/your-key.pem"

# Run deployment
./deploy.sh
```

### Option 2: Deploy directly on the server

SSH into your server and run:

```bash
cd ~/jeevanbe
git pull origin development
npm install
npm run build
pm2 restart tb-copilot-dev
```

### Option 3: Use GitHub Actions (Automatic)

1. Commit and push the changes:
```bash
git add .
git commit -m "Fix: Add environment variable fallback for OpenAI API key"
git push origin development
```

2. GitHub Actions will automatically deploy to the server.

### Option 4: Manual Server Deployment

1. **SSH into your server:**
   ```bash
   ssh ubuntu@YOUR_SERVER_IP
   ```

2. **Navigate to project directory:**
   ```bash
   cd ~/jeevanbe
   ```

3. **Pull latest changes:**
   ```bash
   git fetch origin development
   git reset --hard origin/development
   git pull origin development
   ```

4. **Install dependencies:**
   ```bash
   npm install
   ```

5. **Build the project:**
   ```bash
   npm run build
   ```

6. **Verify environment variable:**
   ```bash
   # Check if OPENAI_API_KEY is set
   grep OPENAI_API_KEY .env.development
   ```

7. **Restart PM2:**
   ```bash
   pm2 restart tb-copilot-dev
   ```

8. **Check logs:**
   ```bash
   pm2 logs tb-copilot-dev --lines 50
   ```

## Verify Deployment

After deployment, check the logs to ensure the fix is working:

```bash
pm2 logs tb-copilot-dev --lines 100
```

You should no longer see "OpenAI API key not configured" errors.

## Important Notes

1. **Environment Variable**: Make sure `OPENAI_API_KEY` is set in `.env.development` on the server
2. **PM2 Process**: The process name is `tb-copilot-dev` (as seen in error logs)
3. **Project Directory**: The server project is at `~/jeevanbe` (from error logs: `/home/ubuntu/jeevanbe/`)

## Troubleshooting

If you still see errors:

1. **Check environment variable:**
   ```bash
   ssh ubuntu@YOUR_SERVER_IP "cd ~/jeevanbe && grep OPENAI_API_KEY .env.development"
   ```

2. **Verify the code was updated:**
   ```bash
   ssh ubuntu@YOUR_SERVER_IP "cd ~/jeevanbe && grep 'process.env.OPENAI_API_KEY' src/api/utils/llmService.ts"
   ```

3. **Check PM2 is using the built code:**
   ```bash
   ssh ubuntu@YOUR_SERVER_IP "cd ~/jeevanbe && pm2 describe tb-copilot-dev"
   ```

