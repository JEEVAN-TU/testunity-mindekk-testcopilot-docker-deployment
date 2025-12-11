'use client';

import Loader from '@/components/custom/loder';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import Logo from '@/components/ui/logo';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { openApiRequest } from '@/utils/api-resolver/api';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

type FormData = {
  password: string;
  confirmPassword: string;
};

// Create a client component that uses useSearchParams
function ResetPasswordForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [isTokenUsed, setIsTokenUsed] = useState(false);

  // Check if token is already used in this session
  useEffect(() => {
    const usedToken = sessionStorage.getItem('usedResetToken');
    const urlToken = searchParams.get('token');

    if (usedToken === urlToken) {
      setIsTokenUsed(true);
      toast.error('This password reset link has already been used');
      router.push('/login');
      return;
    }

    setToken(urlToken);
  }, [searchParams, router]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormData>();

  const password = watch('password');

  const onSubmit = async (data: FormData) => {
    if (!token) {
      toast.error(
        'Reset token is missing or invalid. Please request a new password reset link.'
      );
      return;
    }

    if (isTokenUsed) {
      toast.error('This password reset link has already been used');
      router.push('/login');
      return;
    }

    if (data.password !== data.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      setIsSubmitting(true);

      const response = await openApiRequest<{
        success: boolean;
        message?: string;
      }>({
        method: 'post',
        url: '/api/v1/user/resetPassword',
        headers: { 'Content-Type': 'application/json' },
        data: {
          token: token,
          newPassword: data.password,
        },
      });

      if (response.data.success) {
        // Mark token as used in session storage
        sessionStorage.setItem('usedResetToken', token);

        // Clear the token from URL without reloading the page
        window.history.replaceState({}, document.title, '/reset-password');

        toast.success(
          response.data.message || 'Password has been reset successfully'
        );

        // Redirect to login page after successful password reset
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to reset password. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <Logo />
      <div className="w-full min-w-[360px] max-w-md space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Reset Password</h2>
          <p className="mt-1 text-sm text-gray-600">
            Please enter your new password
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <Label
              htmlFor="password"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              New Password
            </Label>
            <PasswordInput
              id="password"
              placeholder="* * * * * *"
              {...register('password', {
                required: 'Password is required',
                minLength: {
                  value: 6,
                  message: 'Password must be at least 6 characters long',
                },
                maxLength: {
                  value: 64,
                  message: 'Password cannot exceed 64 characters',
                },
                validate: (value) => {
                  if (!/[A-Z]/.test(value)) {
                    return 'Include at least one uppercase letter (A-Z)';
                  }
                  if (!/[a-z]/.test(value)) {
                    return 'Include at least one lowercase letter (a-z)';
                  }
                  if (!/[0-9]/.test(value)) {
                    return 'Include at least one number (0-9)';
                  }
                  if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) {
                    return 'Include at least one special character (!@#$...)';
                  }
                  if (/\s/.test(value)) {
                    return 'No spaces allowed in the password';
                  }
                  return true;
                },
              })}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-500">
                {errors.password.message}
              </p>
            )}
          </div>

          <div>
            <Label
              htmlFor="confirmPassword"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Confirm Password
            </Label>
            <PasswordInput
              id="confirmPassword"
              placeholder="* * * * * *"
              {...register('confirmPassword', {
                required: 'Please confirm your password',
                validate: (value) =>
                  value === password || 'Passwords do not match',
              })}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-500">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant={'secondary'}
            className="w-full text-white font-semibold"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Updating...' : 'Update Password'}
          </Button>
        </form>

        <p className="text-center text-sm text-gray-600">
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

// Loading fallback component
function ResetPasswordLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="w-full min-w-[360px] max-w-md space-y-6 text-center">
        <Loader size="small" />
      </div>
    </div>
  );
}

// Main page component with Suspense boundary
export default function ResetPassword() {
  return (
    <Suspense fallback={<ResetPasswordLoading />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
