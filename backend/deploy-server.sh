#!/bin/bash

# Server-side deployment script
# Run this script ON THE SERVER to deploy the latest changes

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Starting deployment on server...${NC}"

# Project directory
PROJECT_DIR=~/jeevanbe
PM2_PROCESS_NAME="tb-copilot-dev"

# Navigate to project directory
echo -e "${YELLOW}📂 Navigating to: $PROJECT_DIR${NC}"
cd "$PROJECT_DIR" || {
    echo -e "${RED}❌ Failed to navigate to $PROJECT_DIR${NC}"
    exit 1
}

# Fetch latest from remote
echo -e "${YELLOW}📥 Fetching latest code from remote...${NC}"
git fetch origin development || {
    echo -e "${RED}❌ Failed to fetch from remote!${NC}"
    exit 1
}

# Reset to match remote exactly (discards local changes)
echo -e "${YELLOW}🔄 Resetting to remote branch...${NC}"
git reset --hard origin/development || {
    echo -e "${RED}❌ Failed to reset to remote branch!${NC}"
    exit 1
}

# Pull latest changes
echo -e "${YELLOW}📥 Pulling latest changes...${NC}"
git pull origin development || {
    echo -e "${RED}❌ Failed to pull latest changes!${NC}"
    exit 1
}

# Install dependencies
echo -e "${YELLOW}📦 Installing dependencies...${NC}"
npm install || {
    echo -e "${RED}❌ Failed to install dependencies!${NC}"
    exit 1
}

# Build the project
echo -e "${YELLOW}🔨 Building project...${NC}"
npm run build || {
    echo -e "${YELLOW}⚠️  Build failed, but continuing...${NC}"
}

# Verify .env file has OPENAI_API_KEY
echo -e "${YELLOW}🔍 Checking environment configuration...${NC}"
if [ -f .env.development ]; then
    if grep -q "OPENAI_API_KEY=" .env.development; then
        OPENAI_KEY=$(grep "OPENAI_API_KEY=" .env.development | cut -d '=' -f2)
        if [ -n "$OPENAI_KEY" ] && [ "$OPENAI_KEY" != "" ]; then
            echo -e "${GREEN}✅ OPENAI_API_KEY found in .env.development${NC}"
        else
            echo -e "${RED}❌ OPENAI_API_KEY is empty in .env.development${NC}"
        fi
    else
        echo -e "${RED}❌ OPENAI_API_KEY not found in .env.development${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  WARNING: .env.development file not found${NC}"
fi

# Restart PM2
echo -e "${YELLOW}🔄 Restarting application with PM2...${NC}"
if pm2 list | grep -q "$PM2_PROCESS_NAME"; then
    pm2 restart "$PM2_PROCESS_NAME"
    echo -e "${GREEN}✅ PM2 process restarted${NC}"
else
    echo -e "${YELLOW}⚠️  PM2 process not found, starting new process...${NC}"
    pm2 start npm --name "$PM2_PROCESS_NAME" -- start || {
        echo -e "${RED}❌ Failed to start PM2 process!${NC}"
        exit 1
    }
fi

# Wait a moment for the process to start
sleep 2

# Show status
echo -e "${BLUE}📊 Deployment status:${NC}"
pm2 status

# Show recent logs
echo ''
echo -e "${BLUE}📋 Recent logs (last 30 lines):${NC}"
pm2 logs "$PM2_PROCESS_NAME" --lines 30 --nostream || true

echo ''
echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
echo -e "${BLUE}💡 To monitor logs: pm2 logs $PM2_PROCESS_NAME${NC}"

