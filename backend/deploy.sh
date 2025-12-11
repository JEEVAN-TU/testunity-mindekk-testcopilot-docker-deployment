#!/bin/bash

# Deployment script for TestCopilot Backend
# This script deploys the latest changes to the server

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Starting deployment to server...${NC}"

# Configuration - Update these with your server details
SERVER_HOST="${EC2_HOST:-your-server-ip}"
SERVER_USER="${EC2_USER:-ubuntu}"
SERVER_KEY="${EC2_KEY_PATH:-~/.ssh/id_rsa}"
PROJECT_DIR="~/jeevanbe"
PM2_PROCESS_NAME="tb-copilot-dev"

# Check if SSH key exists
if [ ! -f "$SERVER_KEY" ] && [ "$SERVER_KEY" != "~/.ssh/id_rsa" ]; then
    echo -e "${RED}❌ SSH key not found at: $SERVER_KEY${NC}"
    echo -e "${YELLOW}Please set EC2_KEY_PATH environment variable or update SERVER_KEY in this script${NC}"
    exit 1
fi

# Build locally first to catch any errors
echo -e "${YELLOW}📦 Building project locally...${NC}"
npm run build || {
    echo -e "${RED}❌ Build failed! Please fix errors before deploying.${NC}"
    exit 1
}

echo -e "${GREEN}✅ Local build successful${NC}"

# Deploy to server
echo -e "${YELLOW}📤 Deploying to server...${NC}"

ssh -o StrictHostKeyChecking=no -i "$SERVER_KEY" "$SERVER_USER@$SERVER_HOST" << 'ENDSSH'
set -e

echo '🚀 Starting deployment on server...'

# Project directory
PROJECT_DIR=~/jeevanbe

# Navigate to project directory
echo "📂 Navigating to: $PROJECT_DIR"
cd "$PROJECT_DIR" || {
    echo "❌ Failed to navigate to $PROJECT_DIR"
    exit 1
}

# Fetch latest from remote
echo '📥 Fetching latest code from remote...'
git fetch origin development || {
    echo '❌ Failed to fetch from remote!'
    exit 1
}

# Reset to match remote exactly (discards local changes)
echo '🔄 Resetting to remote branch...'
git reset --hard origin/development || {
    echo '❌ Failed to reset to remote branch!'
    exit 1
}

# Pull latest changes
echo '📥 Pulling latest changes...'
git pull origin development || {
    echo '❌ Failed to pull latest changes!'
    exit 1
}

# Install dependencies
echo '📦 Installing dependencies...'
npm install || {
    echo '❌ Failed to install dependencies!'
    exit 1
}

# Build the project
echo '🔨 Building project...'
npm run build || {
    echo '⚠️  Build failed, but continuing...'
}

# Verify .env file has OPENAI_API_KEY
echo '🔍 Checking environment configuration...'
if [ -f .env.development ]; then
    if grep -q "OPENAI_API_KEY=" .env.development; then
        echo '✅ OPENAI_API_KEY found in .env.development'
    else
        echo '⚠️  WARNING: OPENAI_API_KEY not found in .env.development'
    fi
else
    echo '⚠️  WARNING: .env.development file not found'
fi

# Restart PM2
echo '🔄 Restarting application with PM2...'
if pm2 list | grep -q tb-copilot-dev; then
    pm2 restart tb-copilot-dev
    echo '✅ PM2 process restarted'
else
    echo '⚠️  PM2 process not found, starting new process...'
    pm2 start npm --name "tb-copilot-dev" -- start || {
        echo '❌ Failed to start PM2 process!'
        exit 1
    }
fi

# Show status
echo '📊 Deployment status:'
pm2 status

# Show recent logs
echo ''
echo '📋 Recent logs (last 20 lines):'
pm2 logs tb-copilot-dev --lines 20 --nostream

echo '✅ Deployment completed successfully!'
ENDSSH

echo -e "${GREEN}✅ Deployment completed!${NC}"
echo -e "${BLUE}💡 Check server logs with: ssh $SERVER_USER@$SERVER_HOST 'pm2 logs tb-copilot-dev'${NC}"

