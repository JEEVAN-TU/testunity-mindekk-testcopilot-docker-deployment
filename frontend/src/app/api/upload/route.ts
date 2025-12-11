// src/app/api/upload/route.ts
export const runtime = 'nodejs'; // IMPORTANT: ensure node runtime so aws-sdk & Buffer work

import { S3 } from 'aws-sdk';
import { NextResponse } from 'next/server';
import { getAwsConfig } from '@/lib/server-config';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// Constants
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/json',
];
const MAX_FILES_PER_REQUEST = 5;

// Initialize rate limiter if UPSTASH_REDIS_REST_URL is available
const ratelimit = process.env.UPSTASH_REDIS_REST_URL
  ? new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 requests per minute
    })
  : null;

// Initialize S3 lazily to avoid build-time errors
let s3: S3 | null = null;

function getS3Client(): S3 {
  if (!s3) {
    const awsConfig = getAwsConfig();
    s3 = new S3({
      accessKeyId: awsConfig.accessKeyId,
      secretAccessKey: awsConfig.secretAccessKey,
      region: awsConfig.region,
    });
  }
  return s3;
}

// Helper to validate file
function validateFile(file: File) {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      `File ${file.name} exceeds maximum size of ${MAX_FILE_SIZE / 1024 / 1024}MB`
    );
  }

  if (
    ALLOWED_FILE_TYPES.length > 0 &&
    !ALLOWED_FILE_TYPES.includes(file.type)
  ) {
    throw new Error(
      `File type ${file.type} is not allowed. Allowed types: ${ALLOWED_FILE_TYPES.join(', ')}`
    );
  }
}

export async function POST(request: Request) {
  // Apply rate limiting if configured
  if (ratelimit) {
    const identifier = request.headers.get('x-forwarded-for') || 'anonymous';
    const result = await ratelimit.limit(identifier);

    if (!result.success) {
      return jsonWithCors(
        {
          success: false,
          error: 'Too many requests',
          message: 'Rate limit exceeded. Please try again later.',
        },
        429
      );
    }
  }

  try {
    console.log('Received upload request');

    // Verify authentication (temporarily disabled for testing)
    // const authHeader = request.headers.get('authorization');
    // if (!authHeader) {
    //   return NextResponse.json(
    //     { error: 'Unauthorized - No token provided' },
    //     { status: 401 }
    //   );
    // }

    // Check content type before parsing FormData
    const contentType = request.headers.get('content-type');
    if (!contentType || !contentType.includes('multipart/form-data')) {
      console.error('Invalid content type:', contentType);
      return jsonWithCors(
        {
          success: false,
          error: 'Invalid content type',
          message: 'Request must be multipart/form-data',
          code: 'INVALID_CONTENT_TYPE',
        },
        400
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch (error) {
      console.error('Failed to parse FormData:', error);
      return jsonWithCors(
        {
          success: false,
          error: 'Failed to parse FormData',
          message:
            error instanceof Error
              ? error.message
              : 'Invalid request body format',
          code: 'FORM_DATA_PARSE_ERROR',
        },
        400
      );
    }
    const files = formData.getAll('files') as File[];

    if (!files || files.length === 0) {
      console.log('No files found in form data');
      return jsonWithCors(
        {
          success: false,
          error: 'No files provided',
          code: 'NO_FILES',
        },
        400
      );
    }

    if (files.length > MAX_FILES_PER_REQUEST) {
      return jsonWithCors(
        {
          success: false,
          error: `Too many files. Maximum ${MAX_FILES_PER_REQUEST} files per request`,
          code: 'TOO_MANY_FILES',
        },
        400
      );
    }

    // Get AWS config
    const { bucket } = getAwsConfig();

    // Process each file
    const uploadPromises = files.map(async (file, index) => {
      try {
        console.log(
          `Processing file ${index + 1}/${files.length}: ${file.name} (${file.type}, ${file.size} bytes)`
        );

        // Validate file
        validateFile(file);

        // Generate a secure file name
        const originalName = file.name.replace(/[^\w\d\.\-]/g, '_');
        const ext = originalName.split('.').pop()?.toLowerCase() || 'bin';
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(2, 10);
        const key = `uploads/${timestamp}-${randomString}.${ext}`;

        // Convert file to buffer
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        console.log(`Uploading to S3: ${bucket}/${key}`);

        const params = {
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: file.type || 'application/octet-stream',
          ACL: 'private',
          Metadata: {
            originalName: file.name,
            size: file.size.toString(),
            uploadedAt: new Date().toISOString(),
            mimeType: file.type || 'application/octet-stream',
          },
          // Server-side encryption
          ServerSideEncryption: 'AES256',
        };

        const result = await getS3Client().upload(params).promise();
        console.log(`Upload successful: ${result.Location}`);

        return {
          url: result.Location,
          key: result.Key,
          name: file.name,
          size: file.size,
          type: file.type,
        };
      } catch (fileError) {
        console.error(`Error processing file ${file.name}:`, fileError);
        throw fileError;
      }
    });

    const results = await Promise.all(uploadPromises);
    console.log(`Successfully processed ${results.length} files`);

    // Always return an array of results for consistency
    const responseData = {
      success: true,
      data: results.length === 1 ? results[0] : results,
      count: results.length,
    };

    return jsonWithCors(responseData, 200);
  } catch (error) {
    console.error('Upload error:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred';
    return jsonWithCors(
      {
        success: false,
        error: 'File upload failed',
        message: errorMessage,
        details:
          process.env.NODE_ENV === 'development' ? errorMessage : undefined,
      },
      500
    );
  }
}

// Add CORS headers
export function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers':
        'Content-Type, Authorization, X-Forwarded-For',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    },
  });
}

// Environment validation happens lazily when getS3Client() is called
// This prevents build-time errors when env vars aren't available

function jsonWithCors<T = unknown>(data: T, status: number) {
  return new NextResponse(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers':
        'Content-Type, Authorization, X-Forwarded-For',
    },
  });
}
