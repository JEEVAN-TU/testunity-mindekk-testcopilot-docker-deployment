'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { openApiRequest } from '@/utils/api-resolver/api';
import Cookies from 'js-cookie';
import {
  AlertCircle,
  FileText,
  Loader2,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAtom } from 'jotai';
import {
  textTestCaseAtom,
  TextTestCase,
} from '@/context/textAtoms/textTestCaseAtom';

// Security constants
const MAX_REQUIREMENTS_LENGTH = 5000; // 5000 characters
const MAX_FLOW_LENGTH = 2000; // 2000 characters
const MIN_REQUIREMENTS_LENGTH = 50; // Minimum 50 characters
const MAX_WORDS = 1000; // Maximum words

// Utility function to count words
const countWords = (text: string): number => {
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length;
};

// Sanitize input to prevent XSS - Remove HTML tags and dangerous characters
const sanitizeInput = (input: string): string => {
  return input
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+\s*=/gi, '') // Remove event handlers like onclick=
    .replace(/<script/gi, '') // Extra protection against script tags
    .trim();
};

export default function TextToTestCase() {
  const router = useRouter();
  const [requirements, setRequirements] = useState('');
  const [userFlow, setUserFlow] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errors, setErrors] = useState<{
    requirements?: string;
    userFlow?: string;
  }>({});
  const [, setTextTestCases] = useAtom(textTestCaseAtom);

  const requirementsWordCount = countWords(requirements);
  const userFlowWordCount = countWords(userFlow);

  // Validate requirements input
  const validateRequirements = (text: string): string | null => {
    if (!text.trim()) {
      return 'Requirements are required';
    }
    if (text.length < MIN_REQUIREMENTS_LENGTH) {
      return `Requirements must be at least ${MIN_REQUIREMENTS_LENGTH} characters`;
    }
    if (text.length > MAX_REQUIREMENTS_LENGTH) {
      return `Requirements cannot exceed ${MAX_REQUIREMENTS_LENGTH} characters`;
    }
    if (countWords(text) > MAX_WORDS) {
      return `Requirements cannot exceed ${MAX_WORDS} words`;
    }
    // Check for suspicious patterns (potential scripts)
    const suspiciousPatterns = /<script|javascript:|onerror=|onclick=/i;
    if (suspiciousPatterns.test(text)) {
      return 'Invalid content detected. Please remove any script-like content';
    }
    return null;
  };

  // Validate user flow input
  const validateUserFlow = (text: string): string | null => {
    if (text.length > MAX_FLOW_LENGTH) {
      return `User flow cannot exceed ${MAX_FLOW_LENGTH} characters`;
    }
    if (text.trim() && countWords(text) > MAX_WORDS / 2) {
      return `User flow cannot exceed ${MAX_WORDS / 2} words`;
    }
    // Check for suspicious patterns
    const suspiciousPatterns = /<script|javascript:|onerror=|onclick=/i;
    if (suspiciousPatterns.test(text)) {
      return 'Invalid content detected. Please remove any script-like content';
    }
    return null;
  };

  const handleRequirementsChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const value = e.target.value;
    // Block input if exceeds max length
    if (value.length <= MAX_REQUIREMENTS_LENGTH) {
      setRequirements(value);
      if (errors.requirements) {
        const error = validateRequirements(value);
        setErrors((prev) => ({ ...prev, requirements: error || undefined }));
      }
    }
  };

  const handleUserFlowChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    // Block input if exceeds max length
    if (value.length <= MAX_FLOW_LENGTH) {
      setUserFlow(value);
      if (errors.userFlow) {
        const error = validateUserFlow(value);
        setErrors((prev) => ({ ...prev, userFlow: error || undefined }));
      }
    }
  };

  const handleGenerate = async () => {
    // Validate inputs
    const requirementsError = validateRequirements(requirements);
    const userFlowError = validateUserFlow(userFlow);

    if (requirementsError || userFlowError) {
      setErrors({
        requirements: requirementsError || undefined,
        userFlow: userFlowError || undefined,
      });
      toast.error('Please fix the validation errors');
      return;
    }

    setIsGenerating(true);

    try {
      // Get user info
      const userCookie = Cookies.get('user');
      if (!userCookie) {
        toast.error('User authentication error. Please log in again.');
        router.push('/login');
        return;
      }

      const user = JSON.parse(userCookie);

      // Sanitize inputs before sending
      const sanitizedRequirements = sanitizeInput(requirements);
      const sanitizedUserFlow = sanitizeInput(userFlow);

      // API call to generate test cases
      const response = await openApiRequest<{
        success: boolean;
        testCases: TextTestCase[];
        message: string;
      }>({
        method: 'post',
        url: '/api/v1/text/generateTestCasesFromText',
        data: {
          userId: user._id,
          requirements: sanitizedRequirements,
          userFlow: sanitizedUserFlow || undefined,
          metadata: {
            wordCount: requirementsWordCount,
            hasUserFlow: !!sanitizedUserFlow,
          },
        },
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.status === 200 && response.data?.testCases) {
        // Save test cases to atom
        setTextTestCases({ testCases: response.data.testCases });
        toast.success('Test cases generated successfully!');
        // Navigate to results page
        router.push('/text-test-case-result');
      } else {
        toast.error(response.data?.message || 'Failed to generate test cases');
      }
    } catch (error: unknown) {
      console.error('Error generating test cases:', error);
      toast.error('An error occurred while generating test cases');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50">
      {/* Header */}
      <div className="border-b bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center gap-3">
            {/* Back Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/all-test-cases')}
              className="mr-2 hover:bg-gray-100"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>

            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Generate Test Cases from Text
              </h1>
              <p className="text-sm text-gray-600">
                Provide text requirements or descriptions to generate
                comprehensive test cases
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8">
        <Card className="shadow-lg">
          <CardContent className="p-6">
            {/* Security Notice */}
            <Alert className="mb-6 border-purple-200 bg-purple-50">
              <AlertCircle className="h-4 w-4 text-purple-600" />
              <AlertDescription className="text-sm text-purple-900">
                <strong>Note:</strong> Maximum{' '}
                {MAX_REQUIREMENTS_LENGTH.toLocaleString()} characters (
                {MAX_WORDS} words) for requirements. Your input is automatically
                sanitized for security.
              </AlertDescription>
            </Alert>

            {/* Requirements Input */}
            <div className="mb-6">
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Requirements or Description
                <span className="text-red-500 ml-1">*</span>
              </label>
              <Textarea
                value={requirements}
                onChange={handleRequirementsChange}
                placeholder="Enter your requirements, user stories, or feature descriptions...

Example:
- User login functionality with email and password
- Password must be at least 8 characters
- Show error message for invalid credentials
- Redirect to dashboard after successful login"
                className={`min-h-[200px] resize-none ${
                  errors.requirements ? 'border-red-500 focus:ring-red-500' : ''
                }`}
                disabled={isGenerating}
              />
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-4 text-xs">
                  <span
                    className={`${
                      requirements.length > MAX_REQUIREMENTS_LENGTH * 0.9
                        ? 'text-red-600 font-semibold'
                        : 'text-gray-500'
                    }`}
                  >
                    {requirements.length.toLocaleString()} /{' '}
                    {MAX_REQUIREMENTS_LENGTH.toLocaleString()} characters
                  </span>
                  <span
                    className={`${
                      requirementsWordCount > MAX_WORDS * 0.9
                        ? 'text-red-600 font-semibold'
                        : 'text-gray-500'
                    }`}
                  >
                    {requirementsWordCount} / {MAX_WORDS} words
                  </span>
                </div>
                {errors.requirements && (
                  <span className="text-xs text-red-600">
                    {errors.requirements}
                  </span>
                )}
              </div>
            </div>

            {/* User Flow Input (Optional) */}
            <div className="mb-6">
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                User Flow Description
                <span className="ml-1 text-sm font-normal text-gray-500">
                  (Optional)
                </span>
              </label>
              <Textarea
                value={userFlow}
                onChange={handleUserFlowChange}
                placeholder="Describe the user journey or flow context to help generate more accurate test cases...

Example:
1. User navigates to login page
2. User enters email and password
3. User clicks login button
4. System validates credentials
5. User is redirected to dashboard"
                className={`min-h-[120px] resize-none ${
                  errors.userFlow ? 'border-red-500 focus:ring-red-500' : ''
                }`}
                disabled={isGenerating}
              />
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-4 text-xs">
                  <span
                    className={`${
                      userFlow.length > MAX_FLOW_LENGTH * 0.9
                        ? 'text-red-600 font-semibold'
                        : 'text-gray-500'
                    }`}
                  >
                    {userFlow.length.toLocaleString()} /{' '}
                    {MAX_FLOW_LENGTH.toLocaleString()} characters
                  </span>
                  <span
                    className={`${
                      userFlowWordCount > (MAX_WORDS / 2) * 0.9
                        ? 'text-red-600 font-semibold'
                        : 'text-gray-500'
                    }`}
                  >
                    {userFlowWordCount} / {MAX_WORDS / 2} words
                  </span>
                </div>
                {errors.userFlow && (
                  <span className="text-xs text-red-600">
                    {errors.userFlow}
                  </span>
                )}
              </div>
            </div>

            {/* Tips Section */}
            <div className="mb-6 mt-6 rounded-lg border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-800">
                <span className="text-lg">💡</span>
                Tips for Better Results:
              </h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-start gap-2">
                  <span className="text-purple-600 font-bold mt-0.5">•</span>
                  <span>Be specific and detailed in your requirements</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-600 font-bold mt-0.5">•</span>
                  <span>
                    Include expected behaviors, error conditions, and edge cases
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-600 font-bold mt-0.5">•</span>
                  <span>
                    Use clear, structured language (bullet points work great)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-600 font-bold mt-0.5">•</span>
                  <span>
                    Add user flow description for context-aware test cases
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-purple-600 font-bold mt-0.5">•</span>
                  <span>
                    Minimum {MIN_REQUIREMENTS_LENGTH} characters required for
                    meaningful test cases
                  </span>
                </li>
              </ul>
            </div>

            {/* Generate Button */}
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => router.back()}
                disabled={isGenerating}
              >
                Cancel
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={
                  isGenerating || !requirements.trim() || !!errors.requirements
                }
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Test Cases...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Test Cases
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
