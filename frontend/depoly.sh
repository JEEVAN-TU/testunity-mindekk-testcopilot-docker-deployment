#!/bin/bash

# Exit on any error
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}Starting deployment...${NC}"

# Pull latest code
echo -e "${YELLOW}Pulling latest code from repository...${NC}"
git pull origin develop || {
  echo -e "${RED}Failed to pull latest code!${NC}"
  exit 1
}

# Install dependencies (without frozen-lockfile to allow lockfile updates)
echo -e "${YELLOW}Installing dependencies...${NC}"
yarn install || {
  echo -e "${RED}Failed to install dependencies!${NC}"
  exit 1
}

# Build the application
echo -e "${YELLOW}Building Next.js application...${NC}"
NODE_OPTIONS="--max-old-space-size=2048" yarn build || {
  echo -e "${RED}Failed to build application!${NC}"
  exit 1
}

# Restart PM2
echo -e "${YELLOW}Restarting application with PM2...${NC}"
if pm2 list | grep -q testcopilot-frontend; then
  pm2 restart ecosystem.config.js
else
  pm2 start ecosystem.config.js
fi

# Save PM2 process list
pm2 save

echo -e "${GREEN}Deployment completed successfully!${NC}"