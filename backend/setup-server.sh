#!/bin/bash

# Server Setup Script for TestCopilot Backend
# Run this script ONCE on your EC2 server to set up the directory structure

set -e

echo "🚀 Setting up TestCopilot Backend on server..."

# Configuration
REPO_URL="https://github.com/your-org/testcopilot-backend.git"  # Update with your actual repo URL
BRANCH="development"
PROJECT_DIR=~/jeevanbe

# Create project directory if it doesn't exist
if [ ! -d "$PROJECT_DIR" ]; then
  echo "📁 Creating project directory: $PROJECT_DIR"
  mkdir -p "$PROJECT_DIR"
fi

# Check if repository already exists
if [ -d "$PROJECT_DIR/.git" ]; then
  echo "✅ Repository already exists at $PROJECT_DIR"
  echo "📥 Updating repository..."
  cd "$PROJECT_DIR"
  git fetch origin
  git checkout "$BRANCH"
  git pull origin "$BRANCH"
else
  # Clone the repository directly into PROJECT_DIR
  echo "📦 Cloning repository to $PROJECT_DIR..."
  git clone -b "$BRANCH" "$REPO_URL" "$PROJECT_DIR" || {
    echo "❌ Failed to clone repository!"
    echo "   Please update REPO_URL in this script with your actual repository URL"
    exit 1
  }
fi

# Navigate to project directory
cd "$PROJECT_DIR"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build the project
echo "🔨 Building project..."
npm run build --if-present || {
  echo "⚠️  Build step skipped (may not be configured)"
}

# Set up PM2 (if not already running)
if ! command -v pm2 &> /dev/null; then
  echo "📦 Installing PM2 globally..."
  npm install -g pm2
fi

# Check if PM2 process exists
if pm2 list | grep -q tb-copilot-dev; then
  echo "✅ PM2 process already exists"
  pm2 restart tb-copilot-dev
else
  echo "🚀 Starting PM2 process..."
  pm2 start npm --name "tb-copilot-dev" -- start
  pm2 save
fi

echo "✅ Server setup completed successfully!"
echo ""
echo "📊 Current PM2 status:"
pm2 status

