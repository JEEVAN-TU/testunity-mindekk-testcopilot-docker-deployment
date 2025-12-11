import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

interface UploadResult {
  url: string;
  key: string;
}

// Initialize S3 client with AWS SDK v3
const s3Client = new S3Client({
  credentials: {
    accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY || '',
  },
  region: process.env.NEXT_PUBLIC_AWS_REGION || 'us-east-1',
});

const isBrowser = typeof window !== 'undefined';

async function processImageInBrowser(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      reject(new Error('Could not create canvas context'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        canvas.width = img.width;
        canvas.height = img.height;

        ctx.drawImage(img, 0, 0);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Failed to create blob from canvas'));
            }
          },
          file.type || 'image/png',
          0.92
        );
      } catch (error) {
        console.error('Error processing image in browser:', error);
        reject(error);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };

    img.crossOrigin = 'anonymous';
    img.src = objectUrl;
  });
}

async function processImageOnServer(file: File): Promise<ArrayBuffer> {
  return file.arrayBuffer();
}

async function processImageFile(file: File): Promise<Blob | ArrayBuffer> {
  if (isBrowser) {
    return processImageInBrowser(file);
  }
  return processImageOnServer(file);
}

/**
 * Upload a single file or multiple files to S3 or backend API based on environment
 * - Accepts File or File[]
 * - In development, uses backend API by default (configurable via NEXT_PUBLIC_UPLOAD_METHOD)
 * - In production, uses direct S3 by default (configurable via NEXT_PUBLIC_UPLOAD_METHOD)
 */
export async function uploadFile(
  files: File | File[],
  options: { isImage?: boolean } = { isImage: true }
): Promise<UploadResult | UploadResult[]> {
  try {
    // Use backend API if explicitly set or in development (unless overridden)
    const useBackendApi =
      process.env.NEXT_PUBLIC_UPLOAD_METHOD === 'backend' ||
      (process.env.NODE_ENV === 'development' &&
        process.env.NEXT_PUBLIC_UPLOAD_METHOD !== 's3');

    if (useBackendApi) {
      console.log('Using backend API for file upload');
      const formData = new FormData();
      const filesArray = Array.isArray(files) ? files : [files];

      filesArray.forEach((file) => {
        console.log(
          `Adding file to form data: ${file.name} (${file.size} bytes, ${file.type})`
        );
        formData.append('files', file);
      });

      try {
        console.log('Sending upload request to /api/upload');
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
          // Don't set Content-Type header - let the browser set it with the correct boundary
          headers: {
            // 'Authorization': `Bearer ${getAuthToken()}`, // Uncomment if auth is required
          },
        });

        const responseText = await response.text();
        console.log('Upload response status:', response.status);
        console.log('Upload response:', responseText);

        if (!response.ok) {
          let errorMessage = 'Failed to upload file via backend';
          try {
            const errorData = JSON.parse(responseText);
            errorMessage = errorData.error || errorData.message || responseText;
          } catch {
            errorMessage = responseText || 'Unknown error occurred';
          }
          console.error('Upload failed:', errorMessage);
          throw new Error(errorMessage);
        }

        const result = JSON.parse(responseText);
        console.log('Upload successful, result:', result);

        if (!result.success) {
          throw new Error(result.message || 'Upload failed');
        }

        // Handle both the new response structure and the old one for backward compatibility
        const responseData = result.data || result;
        return filesArray.length === 1
          ? Array.isArray(responseData)
            ? responseData[0]
            : responseData
          : Array.isArray(responseData)
            ? responseData
            : [responseData];
      } catch (error) {
        console.error('Error during file upload:', error);
        throw new Error(
          `File upload failed: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }

    // Fall back to direct S3 upload
    // Validate required environment variables only when using direct S3 upload
    if (!process.env.NEXT_PUBLIC_AWS_BUCKET_NAME) {
      throw new Error(
        'AWS Bucket name is not configured. Please set NEXT_PUBLIC_AWS_BUCKET_NAME in your environment variables.'
      );
    }
    if (!process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID) {
      throw new Error(
        'AWS Access Key ID is not configured. Please set NEXT_PUBLIC_AWS_ACCESS_KEY_ID in your environment variables.'
      );
    }
    if (!process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY) {
      throw new Error(
        'AWS Secret Access Key is not configured. Please set NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY in your environment variables.'
      );
    }
    if (!process.env.NEXT_PUBLIC_AWS_REGION) {
      throw new Error(
        'AWS Region is not configured. Please set NEXT_PUBLIC_AWS_REGION in your environment variables.'
      );
    }

    const filesArray = Array.isArray(files) ? files : [files];
    const uploadPromises = filesArray.map(async (file) => {
      try {
        let buffer: Buffer;

        if (options.isImage && file.type.startsWith('image/')) {
          // Process image files
          const processedBlob = await processImageFile(file);
          const arrayBuffer =
            processedBlob instanceof Blob
              ? await processedBlob.arrayBuffer()
              : processedBlob;
          buffer = Buffer.from(arrayBuffer);
        } else {
          // Process non-image files directly
          const arrayBuffer = await file.arrayBuffer();
          buffer = Buffer.from(arrayBuffer);
        }

        const fileExtension =
          file.name.split('.').pop() || (options.isImage ? 'png' : 'bin');
        const key = `uploads/${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 15)}.${fileExtension}`;

        const params = {
          Bucket: process.env.NEXT_PUBLIC_AWS_BUCKET_NAME!,
          Key: key,
          Body: buffer,
          ContentType:
            file.type ||
            (options.isImage ? 'image/png' : 'application/octet-stream'),
        };

        await s3Client.send(new PutObjectCommand(params));

        // Construct the S3 URL
        const fileUrl = `https://${process.env.NEXT_PUBLIC_AWS_BUCKET_NAME}.s3.${process.env.NEXT_PUBLIC_AWS_REGION}.amazonaws.com/${key}`;

        // Return an object that matches what the ImportProgressStep expects
        return {
          url: fileUrl,
          key,
          name: file.name,
          size: file.size,
          type: file.type,
        };
      } catch (error) {
        console.error('Error processing file:', file.name, error);
        throw new Error(
          `Failed to process file: ${file.name}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    });

    const results = await Promise.all(uploadPromises);
    return filesArray.length === 1 ? results[0] : results;
  } catch (error) {
    console.error('Upload error:', error);
    throw new Error(
      `File upload failed: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

// Type declaration for File.arrayBuffer()
declare global {
  interface File {
    arrayBuffer(): Promise<ArrayBuffer>;
  }
}
