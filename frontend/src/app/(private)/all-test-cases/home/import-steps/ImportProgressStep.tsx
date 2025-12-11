'use client';

import { closeApiRequest } from '@/utils/api-resolver/api';
import { uploadFile } from '@/utils/s3Upload';
import { getUserIdWithFallback } from '@/utils/userUtils';
import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ImportResult, MappedRow } from '../TestCaseImportModal';

interface ImportProgressStepProps {
  mappedRows: MappedRow[];
  onComplete: (result: ImportResult) => void;
  filename?: string;
}

interface ProgressState {
  total: number;
  processed: number;
  successful: number;
  failed: number;
  isComplete: boolean;
  errors: string[];
}

// Helper function to convert mappedRows to JSON file and upload to S3
export const uploadTestCasesToS3 = async (
  mappedRows: MappedRow[]
): Promise<string> => {
  console.log('📤 Data being uploaded to S3:', mappedRows);

  // Debug: Check for preconditions field in first few rows
  if (mappedRows.length > 0) {
    console.log('🔍 First row keys:', Object.keys(mappedRows[0]));
    console.log(
      '🔍 First row preconditions field:',
      mappedRows[0].preconditions
    );
    console.log('🔍 First row preCondition field:', mappedRows[0].preCondition);
    console.log(
      '🔍 First row "pre-condition" field:',
      mappedRows[0]['pre-condition']
    );
    console.log(
      '🔍 First row "Pre-Condition" field:',
      mappedRows[0]['Pre-Condition']
    );
  }

  // Convert data to JSON
  const jsonData = JSON.stringify(mappedRows, null, 2);
  console.log('📄 JSON data to upload:', jsonData);

  const jsonBlob = new Blob([jsonData], { type: 'application/json' });
  const jsonFile = new File(
    [jsonBlob],
    `test-cases-import-${Date.now()}.json`,
    {
      type: 'application/json',
    }
  );

  // Upload to S3 as a non-image file
  const uploadResult = await uploadFile(jsonFile, { isImage: false });
  const fileUrl = Array.isArray(uploadResult)
    ? uploadResult[0]?.url
    : uploadResult?.url;

  if (!fileUrl) {
    throw new Error('Failed to get file URL after upload');
  }

  console.log('✅ File uploaded to S3:', fileUrl);
  return fileUrl;
};

export const ImportProgressStep: React.FC<ImportProgressStepProps> = ({
  mappedRows,
  onComplete,
  filename,
}) => {
  const [progress, setProgress] = useState<ProgressState>({
    total: 0,
    processed: 0,
    successful: 0,
    failed: 0,
    isComplete: false,
    errors: [],
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const hasStartedImport = useRef(false);
  const startTimeRef = useRef<number | null>(null);

  const getFileExtension = (filename: string): string => {
    const extension = filename.split('.').pop()?.toLowerCase();
    return extension || 'unknown';
  };

  const startImport = useCallback(async () => {
    // Prevent multiple executions
    if (hasStartedImport.current) {
      return;
    }
    hasStartedImport.current = true;
    setIsProcessing(true);
    startTimeRef.current = Date.now();

    const validRows = mappedRows.filter((row) => row.title && row.description);

    console.log('🚀 Starting import with mappedRows:', mappedRows);
    console.log('✅ Valid rows for import:', validRows);

    setProgress({
      total: validRows.length,
      processed: 0,
      successful: 0,
      failed: 0,
      isComplete: false,
      errors: [],
    });

    const allErrors: string[] = [];
    let uploadedFileUrl: string | null = null;

    try {
      // Step 1: Prepare data for upload
      setProgress((prev) => ({
        ...prev,
        processed: Math.floor(prev.total * 0.3), // 30% progress for file preparation
      }));

      console.log('Uploading JSON file to S3...');

      // Step 2: Upload JSON file to S3
      uploadedFileUrl = await uploadTestCasesToS3(validRows);

      console.log('File uploaded successfully:', uploadedFileUrl);

      // Step 3: Update progress to show file upload complete
      setProgress((prev) => ({
        ...prev,
        processed: Math.floor(prev.total * 0.6), // 60% progress for S3 upload
      }));

      // Get user ID
      const userId = await getUserIdWithFallback();
      if (!userId) {
        throw new Error('User not authenticated');
      }

      setProgress((prev) => ({
        ...prev,
        processed: Math.floor(prev.total * 0.8), // 80% progress for API call
      }));

      const apiResponse = await closeApiRequest<{ message: string }>({
        method: 'post',
        url: '/api/v1/testCases/importTestCasesV2',
        data: {
          userId: userId,
          jsonUrl: uploadedFileUrl,
          sourceType: filename ? getFileExtension(filename) : 'unknown',
        },
      });

      console.log('API Response:', apiResponse);

      // Step 5: Update final progress based on API response
      setProgress((prev) => ({
        ...prev,
        processed: prev.total,
        successful: validRows.length,
        failed: 0,
        errors: [],
        isComplete: true,
      }));

      console.log('✅ Import process completed successfully');
      console.log('📝 API Message:', apiResponse.message);

      // Call completion callback
      onComplete({
        success: true,
        importedCount: validRows.length,
        failedCount: 0,
        errors: undefined,
      });
    } catch (err: unknown) {
      // Define interfaces for better type safety
      interface AxiosErrorResponse {
        data: unknown;
        status: number;
        statusText: string;
        headers: Record<string, string>;
      }

      interface AxiosErrorConfig {
        url?: string;
        method?: string;
        data?: unknown;
        headers?: Record<string, string>;
      }

      interface AxiosErrorLike {
        response?: AxiosErrorResponse;
        config?: AxiosErrorConfig;
        message?: string;
        stack?: string;
      }

      // Type guard to check if error is an AxiosError
      const isAxiosError = (e: unknown): e is AxiosErrorLike => {
        return (
          !!e &&
          typeof e === 'object' &&
          'response' in e &&
          e.response !== null &&
          typeof e.response === 'object'
        );
      };

      // Type guard for standard Error
      const isError = (e: unknown): e is Error => {
        return e instanceof Error;
      };

      // Log detailed error information
      if (isAxiosError(err)) {
        console.error('Import failed with details:', {
          message: isError(err) ? err.message : 'Unknown error',
          response: err.response?.data,
          status: err.response?.status,
          statusText: err.response?.statusText,
          config: {
            url: err.config?.url,
            method: err.config?.method,
            data: err.config?.data,
          },
        });
      } else {
        console.error(
          'Import failed with error:',
          isError(err) ? err.message : 'Unknown error',
          isError(err) ? err.stack : ''
        );
      }

      let errorMessage = 'Import failed: ';

      // Extract more detailed error information if available
      if (isAxiosError(err) && err.response?.data) {
        const responseData = err.response.data;

        // Type guard to check if object has a message property
        const hasMessage = (obj: unknown): obj is { message: string } => {
          return (
            !!obj &&
            typeof obj === 'object' &&
            'message' in obj &&
            typeof (obj as { message: unknown }).message === 'string'
          );
        };

        // Type guard to check if object has an error property
        const hasError = (obj: unknown): obj is { error: string } => {
          return (
            !!obj &&
            typeof obj === 'object' &&
            'error' in obj &&
            typeof (obj as { error: unknown }).error === 'string'
          );
        };

        if (typeof responseData === 'string') {
          errorMessage += responseData;
        } else if (hasMessage(responseData)) {
          errorMessage += responseData.message;
        } else if (hasError(responseData)) {
          errorMessage += responseData.error;
        } else if (responseData && typeof responseData === 'object') {
          errorMessage += JSON.stringify(responseData);
        } else {
          errorMessage += 'An unknown error occurred';
        }
      } else if (isError(err)) {
        errorMessage += err.message;
      } else {
        errorMessage += 'An unknown error occurred';
      }

      allErrors.push(errorMessage);

      setProgress((prev) => ({
        ...prev,
        processed: prev.total,
        failed: prev.total,
        errors: allErrors,
        isComplete: true,
      }));

      // Call completion callback with error
      onComplete({
        success: false,
        importedCount: 0,
        failedCount: validRows.length,
        errors: allErrors,
      });
    } finally {
      setIsProcessing(false);
    }
  }, [mappedRows, onComplete, filename]);

  useEffect(() => {
    startImport();
  }, [startImport]); // Include startImport in dependencies

  const getProgressPercentage = () => {
    if (progress.total === 0) return 0;
    return Math.round((progress.processed / progress.total) * 100);
  };

  const getEstimatedTimeRemaining = () => {
    // Don't show estimation if we haven't started or already completed
    if (progress.processed === 0 || !startTimeRef.current) {
      return 'Calculating...';
    }

    if (progress.isComplete) {
      return 'Finishing up...';
    }

    const elapsedTime = Math.max(1, Date.now() - startTimeRef.current);

    // Calculate items per millisecond, with a minimum processing time of 1ms per item to avoid division by zero
    const itemsProcessed = Math.max(1, progress.processed);
    const itemsPerMs = itemsProcessed / Math.max(1, elapsedTime);
    const remainingItems = Math.max(0, progress.total - progress.processed);
    const estimatedMs = remainingItems / itemsPerMs;

    // Always show time remaining, even if it's less than a second
    const totalSeconds = Math.ceil(estimatedMs / 1000);

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    // Format the time components
    const timeParts: string[] = [];
    if (hours > 0) {
      timeParts.push(`${hours}h`);
    }
    if (minutes > 0 || hours > 0) {
      timeParts.push(`${minutes}m`);
    }
    timeParts.push(`${seconds}s`);

    return timeParts.join(' ');
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Importing Your Test Cases
        </h3>
        <p className="text-sm text-gray-600 max-w-md mx-auto">
          We&lsquo;re preparing your test cases file and uploading it securely.
          Please keep this window open.
        </p>
      </div>

      {/* Main Progress */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-[#7F56D9]/10 flex items-center justify-center">
                {isProcessing ? (
                  <Loader2 className="w-4 h-4 text-[#7F56D9] animate-spin" />
                ) : progress.isComplete ? (
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                ) : (
                  <Clock className="w-4 h-4 text-[#7F56D9]" />
                )}
              </div>
              <div>
                <h4 className="font-medium text-gray-900 text-sm">
                  Import Progress
                </h4>
                <p className="text-xs text-gray-600">
                  {isProcessing
                    ? 'Processing...'
                    : progress.isComplete
                      ? 'Completed!'
                      : 'Starting...'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xl font-semibold text-[#7F56D9]">
                {getProgressPercentage()}%
              </div>
              <div className="text-xs text-gray-500">Complete</div>
            </div>
          </div>

          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-[#7F56D9] h-2 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${getProgressPercentage()}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-sm text-gray-700">
            <span className="font-medium text-xs">
              {progress.processed} of {progress.total} test cases
            </span>
            <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-full text-xs text-gray-600 border border-gray-200">
              <Clock className="w-3 h-3 text-gray-500" />
              <span>{getEstimatedTimeRemaining()}</span>
            </div>
          </div>
        </div>
      </div>
      {/* Errors */}
      {progress.errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-start space-x-2">
            <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-3 h-3 text-red-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-red-900 mb-2 text-sm">
                Import Errors ({progress.errors.length})
              </p>
              <div className="max-h-24 overflow-y-auto bg-white/50 rounded-md p-2">
                <ul className="text-red-700 space-y-1">
                  {progress.errors.slice(0, 5).map((error, index) => (
                    <li
                      key={index}
                      className="break-words flex items-start gap-1 text-xs"
                    >
                      <span className="w-1 h-1 rounded-full bg-red-500 mt-1.5 flex-shrink-0"></span>
                      {error}
                    </li>
                  ))}
                  {progress.errors.length > 5 && (
                    <li className="italic text-red-600 text-xs">
                      + {progress.errors.length - 5} additional errors...
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Import Status Info */}
      <div className="bg-[#7F56D9]/5 border border-[#7F56D9]/20 rounded-lg p-3">
        <div className="flex items-start space-x-2">
          <div className="w-6 h-6 rounded-lg bg-[#7F56D9]/10 flex items-center justify-center flex-shrink-0">
            {isProcessing ? (
              <Loader2 className="w-3 h-3 text-[#7F56D9] animate-spin" />
            ) : progress.isComplete ? (
              <span className="text-green-600 text-xs">✅</span>
            ) : (
              <span className="text-[#7F56D9] text-xs">ℹ️</span>
            )}
          </div>
          <div className="flex-1">
            <p className="font-medium text-gray-900 mb-2 text-sm">
              Import Summary
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-gray-700">Status:</p>
                <ul className="text-xs text-gray-600 space-y-0.5 ml-2">
                  <li>• Total test cases: {progress.total}</li>
                  <li>• Successfully processed: {progress.successful}</li>
                  {progress.failed > 0 && <li>• Failed: {progress.failed}</li>}
                </ul>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-gray-700">Important:</p>
                <ul className="text-xs text-gray-600 space-y-0.5 ml-2">
                  <li>• Please keep this window open</li>
                  <li>• Import will continue in background</li>
                  {progress.isComplete && (
                    <li>• You can now close this window</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
