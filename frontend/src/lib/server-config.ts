// Server-side configuration (runs only on the server)

// This function will be called from API routes to get the AWS configuration
// It will throw an error if any required environment variables are missing

export function getAwsConfig() {
  const requiredVars = {
    awsAccessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID,
    awsSecretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY,
    awsRegion: process.env.NEXT_PUBLIC_AWS_REGION,
    awsBucketName: process.env.NEXT_PUBLIC_AWS_BUCKET_NAME,
  };

  const missingVars = Object.entries(requiredVars)
    .filter(({ 1: value }) => !value)
    .map(([key]) => key);

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}`
    );
  }

  return {
    accessKeyId: requiredVars.awsAccessKeyId!,
    secretAccessKey: requiredVars.awsSecretAccessKey!,
    region: requiredVars.awsRegion!,
    bucket: requiredVars.awsBucketName!,
  };
}
