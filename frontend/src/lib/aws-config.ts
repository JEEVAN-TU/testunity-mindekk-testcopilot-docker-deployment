// This file handles AWS configuration for the frontend

// Client-side configuration using only NEXT_PUBLIC_ prefixed variables
export const awsConfig = {
  accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY,
  region: process.env.NEXT_PUBLIC_AWS_REGION,
  bucket: process.env.NEXT_PUBLIC_AWS_BUCKET_NAME,
};

// Only validate in non-production environments
if (process.env.NODE_ENV !== 'production') {
  const missing = [
    !awsConfig.accessKeyId && 'NEXT_PUBLIC_AWS_ACCESS_KEY_ID',
    !awsConfig.secretAccessKey && 'NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY',
    !awsConfig.region && 'NEXT_PUBLIC_AWS_REGION',
    !awsConfig.bucket && 'NEXT_PUBLIC_AWS_BUCKET_NAME',
  ].filter(Boolean);

  if (missing.length > 0) {
    console.warn(`Warning: Missing AWS configuration: ${missing.join(', ')}`);
  }
}

export default awsConfig;
