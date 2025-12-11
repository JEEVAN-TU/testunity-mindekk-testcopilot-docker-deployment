'use client';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { ImportResult } from '../TestCaseImportModal';

interface ImportResultStepProps {
  result: ImportResult;
  onClose: () => void;
  onImportMore: () => void;
}

export const ImportResultStep: React.FC<ImportResultStepProps> = ({
  result,
  onClose,
  onImportMore,
}) => {
  const isSuccess = result.success && result.failedCount === 0;
  const isPartialSuccess = result.importedCount > 0 && result.failedCount > 0;
  const isFailure = result.importedCount === 0;

  const downloadErrorReport = () => {
    if (!result.errors || result.errors.length === 0) return;

    const errorReport = {
      summary: {
        totalAttempted: result.importedCount + result.failedCount,
        successful: result.importedCount,
        failed: result.failedCount,
        timestamp: new Date().toISOString(),
      },
      errors: result.errors,
    };

    const blob = new Blob([JSON.stringify(errorReport, null, 2)], {
      type: 'application/json',
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `import-errors-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getStatusIcon = () => {
    if (isSuccess) return <CheckCircle2 className="w-6 h-6 text-green-500" />;
    if (isPartialSuccess)
      return <AlertCircle className="w-6 h-6 text-yellow-500" />;
    return <XCircle className="w-6 h-6 text-red-500" />;
  };

  const getStatusTitle = () => {
    if (isSuccess) return 'Import Successful!';
    if (isPartialSuccess) return 'Import Partially Complete';
    return 'Import Failed';
  };

  const getStatusMessage = () => {
    if (isSuccess) {
      return `All ${result.importedCount} test cases were imported successfully.`;
    }
    if (isPartialSuccess) {
      return `${result.importedCount} test cases were imported successfully, but ${result.failedCount} failed.`;
    }
    return `Import failed. ${result.failedCount} test cases could not be imported.`;
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Status Header */}
      <div className="text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-lg bg-gray-50 flex items-center justify-center">
          {getStatusIcon()}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {getStatusTitle()}
          </h3>
          <p className="text-sm text-gray-600 max-w-md mx-auto">
            {getStatusMessage()}
          </p>
        </div>
      </div>

      {/* Summary Statistics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center hover:border-gray-300 transition-colors">
          <div className="w-8 h-8 mx-auto mb-2 rounded-md bg-green-50 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
          </div>
          <div className="text-xl font-semibold text-green-600 mb-1">
            {result.importedCount}
          </div>
          <div className="text-xs text-gray-500">Imported</div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center hover:border-gray-300 transition-colors">
          <div className="w-8 h-8 mx-auto mb-2 rounded-md bg-red-50 flex items-center justify-center">
            <XCircle className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-xl font-semibold text-red-600 mb-1">
            {result.failedCount}
          </div>
          <div className="text-xs text-gray-500">Failed</div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4 text-center hover:border-gray-300 transition-colors">
          <div className="w-8 h-8 mx-auto mb-2 rounded-md bg-gray-50 flex items-center justify-center">
            <span className="text-sm">📊</span>
          </div>
          <div className="text-xl font-semibold text-gray-900 mb-1">
            {result.importedCount + result.failedCount}
          </div>
          <div className="text-xs text-gray-500">Total</div>
        </div>
      </div>

      {/* Success Message */}
      {isSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="flex items-start space-x-2">
            <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-green-800">
                All test cases imported successfully!
              </p>
              <p className="text-xs text-green-700 mt-1">
                Your {result.importedCount} test cases are now available in your
                test suite.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Partial Success Message */}
      {isPartialSuccess && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-yellow-800">
                Import completed with some issues
              </p>
              <p className="text-xs text-yellow-700 mt-1">
                {result.importedCount} imported successfully,{' '}
                {result.failedCount} failed.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Error Details */}
      {result.errors && result.errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-2">
              <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800">
                  Error Details ({result.errors.length} errors)
                </p>
                <ScrollArea className="mt-2 max-h-48 overflow-hidden">
                  <ul className="text-xs text-red-700 space-y-1">
                    {result.errors.map((error, index) => (
                      <li key={index} className="break-words">
                        • {error}
                      </li>
                    ))}
                  </ul>
                </ScrollArea>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={downloadErrorReport}
              className="ml-3 flex items-center gap-1 text-red-600 border-red-300 hover:bg-red-100 h-8 px-3 text-xs"
            >
              <Download className="w-3 h-3" />
              Download
            </Button>
          </div>
        </div>
      )}

      {/* Failure Message */}
      {isFailure && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-start space-x-2">
            <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-red-800">
                Import failed completely
              </p>
              <p className="text-xs text-red-700 mt-1">
                None of the test cases could be imported. Common causes:
              </p>
              <ul className="text-xs text-red-700 mt-1 space-y-0.5 ml-3">
                <li>• Data validation errors</li>
                <li>• Network connectivity issues</li>
                <li>• Incorrect data formatting</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Next Steps */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <div className="flex items-start space-x-2">
          <div className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold mt-0.5">
            i
          </div>
          <div>
            <p className="text-sm font-medium text-blue-800">
              What&lsquo;s next?
            </p>
            <ul className="text-xs text-blue-700 mt-1 space-y-0.5">
              {isSuccess && (
                <>
                  <li>• View imported test cases in the table</li>
                  <li>• Review and organize test cases</li>
                  <li>• Start executing test runs</li>
                </>
              )}
              {isPartialSuccess && (
                <>
                  <li>• Review the error report</li>
                  <li>• Fix data issues and re-import</li>
                </>
              )}
              {isFailure && (
                <>
                  <li>• Download and review error report</li>
                  <li>• Check data format and try again</li>
                </>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white p-4 z-50">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row gap-3 justify-center">
          {(isPartialSuccess || isFailure) && (
            <Button
              onClick={onImportMore}
              variant="outline"
              className="flex items-center gap-2 h-9 px-4 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Try Again
            </Button>
          )}

          {isSuccess && (
            <Button
              onClick={onImportMore}
              variant="outline"
              className="flex items-center gap-2 h-9 px-4 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Import Another File
            </Button>
          )}

          <Button variant={'secondary'} onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
};
