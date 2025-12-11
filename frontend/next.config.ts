import type { NextConfig } from 'next';

// Security headers configuration
const securityHeaders = [
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-XSS-Protection',
    value: '1; mode=block',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
];

// Load environment variables - using only NEXT_PUBLIC_ prefixed variables
const AWS_ACCESS_KEY_ID = process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID;
const AWS_SECRET_ACCESS_KEY = process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY;
const AWS_REGION = process.env.NEXT_PUBLIC_AWS_REGION;
const AWS_BUCKET_NAME = process.env.NEXT_PUBLIC_AWS_BUCKET_NAME;

// Validate required environment variables
const requiredEnvVars = {
  NEXT_PUBLIC_AWS_ACCESS_KEY_ID: AWS_ACCESS_KEY_ID,
  NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY: AWS_SECRET_ACCESS_KEY,
  NEXT_PUBLIC_AWS_REGION: AWS_REGION,
  NEXT_PUBLIC_AWS_BUCKET_NAME: AWS_BUCKET_NAME,
  AWS_S3_BUCKET: AWS_BUCKET_NAME, // Keep for backward compatibility if needed
};

const missingVars = Object.entries(requiredEnvVars)
  .filter((entry) => !entry[1])
  .map(([key]) => key);

if (missingVars.length > 0 && process.env.NODE_ENV !== 'production') {
  console.warn(
    `Warning: Missing required environment variables: ${missingVars.join(', ')}`
  );
}

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'figma-alpha-api.s3.us-west-2.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: 'testbuddy-bucket.s3.ap-south-1.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: 'i.pravatar.cc',
      },
    ],
  },
  async headers() {
    return [
      // Security headers for all routes
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      // CORS headers for API routes
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
          { key: 'Access-Control-Allow-Origin', value: '*' },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET,OPTIONS,PATCH,DELETE,POST,PUT',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value:
              'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version',
          },
        ],
      },
    ];
  },
  async rewrites() {
    // Use environment variable for backend URL, fallback to localhost for development
    const backendUrl =
      process.env.NEXT_PUBLIC_BACKEND_URL ||
      process.env.NEXT_PUBLIC_BASE_URL ||
      'http://localhost:3001';

    return [
      {
        source: '/api/v1/:path*',
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
  // Enable React Strict Mode
  reactStrictMode: true,

  // Enable production browser source maps
  productionBrowserSourceMaps: false,
  // Disable ETag generation
  generateEtags: false,
  // Enable compression
  compress: true,
};

export default nextConfig;
