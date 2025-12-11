'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Logo from '@/components/ui/logo';
import { openApiRequest } from '@/utils/api-resolver/api';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import ResetInstructionSent from './resetInstructionSent';

// Define the form data type
type FormData = {
  email: string;
};

export default function RecoverPasswordPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetLinkSent, setResetLinkSent] = useState(false);

  // Initialize React Hook Form
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>();

  // Handle form submission
  const onSubmit = async (data: FormData) => {
    try {
      setIsSubmitting(true);
      const response = await openApiRequest<{
        success: boolean;
        message?: string;
        user?: {
          isVerified: boolean;
        };
      }>({
        method: 'post',
        url: '/api/v1/user/forgotPassword',
        headers: { 'Content-Type': 'application/json' },
        data: { email: data.email },
      });

      if (response.data.success) {
        console.log(response);
        const isUserVerified = response?.data?.user?.isVerified;

        if (isUserVerified) {
          toast.success(
            response.data.message ||
              'Password reset link has been sent to your email'
          );
          setResetLinkSent(true);
        } else {
          toast.error(
            response.data.message ||
              'Please verify your email to reset your password'
          );
        }
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to send reset link. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show the ResetInstructionSent component if the reset link was sent successfully
  if (resetLinkSent) {
    return <ResetInstructionSent />;
  }

  // Otherwise show the form
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <Logo />
      <div className="w-full max-w-[360px] space-y-6 text-left">
        <div>
          <h2
            className="font-display text-display-sm font-semibold leading-display-sm"
            style={{
              fontFamily: 'var(--font-family-display)',
              letterSpacing: '0%',
              color: '#181D27',
            }}
          >
            Recover Password
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Please enter your email to recover password
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="text-left">
            <Label className="mb-3 text-gray-600" htmlFor="email">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email"
              className={`mt-1 w-full ${errors.email ? 'border-red-500' : ''}`}
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Invalid email address',
                },
              })}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-500">
                {errors.email.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant={'secondary'}
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Sending...' : 'Reset Password'}
          </Button>
        </form>

        <p className="text-sm text-gray-600 text-center">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-medium hover:underline"
            style={{ color: '#6841C6' }}
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
