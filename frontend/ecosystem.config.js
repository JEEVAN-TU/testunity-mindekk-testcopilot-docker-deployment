/* eslint-disable @typescript-eslint/no-require-imports */
const path = require('path');

/**
 * PM2 Ecosystem Configuration for testcopilot-frontend
 *
 * IMPORTANT: The application MUST be built before starting with PM2.
 * Run 'npm run build' or 'yarn build' before starting.
 *
 * For server deployment, set PM2_APP_DIR environment variable:
 *   PM2_APP_DIR=/var/www/testcopilot-frontend/testcopilot-frontend pm2 start ecosystem.config.js
 *
 * For local development, it will use the current directory automatically.
 */
module.exports = {
  apps: [
    {
      name: 'testcopilot-frontend',
      script: 'node_modules/.bin/next',
      args: 'start -H 0.0.0.0',
      instances: 1,
      exec_mode: 'fork',
      cwd: process.env.PM2_APP_DIR || path.resolve(__dirname),
      env: {
        PORT: 3000,
        NODE_ENV: 'production',
        NODE_OPTIONS: '--max-old-space-size=512', // Increase memory limit to 512MB
        // Note: AWS configuration should come from .env.production file
        // The deployment workflow automatically creates .env.production with:
        // - NEXT_PUBLIC_AWS_ACCESS_KEY_ID
        // - NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY
        // - NEXT_PUBLIC_AWS_REGION
        // - NEXT_PUBLIC_AWS_BUCKET_NAME
        // Next.js automatically loads .env.production in production mode
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      autorestart: true,
      watch: false,
    },
  ],
};
