'use client';

import { DeleteDialog } from '@/components/custom/deleteDialog';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getUserIdWithFallback } from '@/utils/userUtils';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

interface PasswordFormData {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface PasswordResetResponse {
  success: boolean;
  message: string;
}

export default function AccountSettingsTab() {
  const [isLoading, setIsLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<PasswordFormData>();

  const newPassword = watch('newPassword');

  // Fetch user ID on component mount
  useEffect(() => {
    const fetchUserId = async () => {
      try {
        const id = await getUserIdWithFallback();
        setUserId(id);
      } catch (error) {
        console.error('Failed to fetch user ID:', error);
        toast.error('Failed to load user information');
      }
    };

    fetchUserId();
  }, []);

  const handleDeleteAccount = async () => {
    if (!userId) {
      toast.error('User ID not found. Please refresh the page and try again.');
      return;
    }

    setIsDeleting(true);
    try {
      // Call the delete account API
      const response = await closeApiRequest<PasswordResetResponse>({
        method: 'delete',
        url: `/api/v1/user/deleteAccount/${userId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.success) {
        toast.success(response.message || 'Account deleted successfully');
        setIsDeleteDialogOpen(false);

        // TODO: Redirect to login page or handle post-deletion logic
        // Example: window.location.href = '/login';
      } else {
        toast.error(response.message || 'Failed to delete account');
      }
    } catch (error: unknown) {
      console.error('Delete account error:', error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Failed to delete account. Please try again.';
      toast.error(errorMessage);
    } finally {
      setIsDeleting(false);
    }
  };

  const onSubmit = async (data: PasswordFormData) => {
    // Client-side validation (backup to form validation)
    if (data.newPassword !== data.confirmPassword) {
      toast.error('New password and confirm password do not match');
      return;
    }

    if (!userId) {
      toast.error('User ID not found. Please refresh the page and try again.');
      return;
    }

    setIsLoading(true);
    try {
      // Call the password reset API
      const response = await closeApiRequest<PasswordResetResponse>({
        method: 'post',
        url: `/api/v1/user/resetUserPassword/${userId}`,
        headers: { 'Content-Type': 'application/json' },
        data: {
          currentPassword: data.oldPassword,
          newPassword: data.newPassword,
        },
      });

      if (response.success) {
        toast.success(response.message || 'Password updated successfully');
        reset(); // Clear the form
      } else {
        toast.error(response.message || 'Failed to update password');
      }
    } catch (error: unknown) {
      console.error('Password update error:', error);

      // Handle specific error messages from the API
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Failed to update password. Please try again.';
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full px-6">
      <div className="rounded-2xl border border-gray-200 p-8 shadow-sm bg-white w-full">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Change Password
          </h2>
          <p className="text-gray-500 text-sm">
            Update your password to keep your account secure
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-xs">
          {/* Show loading state */}
          {isLoading && (
            <div className="text-sm text-blue-600 bg-blue-50 p-3 rounded-lg border border-blue-200">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                Updating your password...
              </div>
            </div>
          )}
          {/* Old Password */}
          <div className="space-y-2">
            <label
              htmlFor="oldPassword"
              className="text-sm font-medium text-gray-900"
            >
              Old Password
            </label>
            <PasswordInput
              id="oldPassword"
              placeholder="Enter your current password"
              {...register('oldPassword', {
                required: 'Old password is required',
                minLength: {
                  value: 6,
                  message: 'Password must be at least 6 characters',
                },
              })}
              className={errors.oldPassword ? 'border-red-500' : ''}
              disabled={isLoading}
            />
            {errors.oldPassword && (
              <p className="text-sm text-red-500">
                {errors.oldPassword.message}
              </p>
            )}
          </div>

          {/* New Password */}
          <div className="space-y-2">
            <label
              htmlFor="newPassword"
              className="text-sm font-medium text-gray-900"
            >
              New Password
            </label>
            <PasswordInput
              id="newPassword"
              placeholder="Enter your new password"
              {...register('newPassword', {
                required: 'New password is required',
                minLength: {
                  value: 8,
                  message: 'New password must be at least 8 characters',
                },
                pattern: {
                  value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                  message:
                    'Password must contain at least one uppercase letter, one lowercase letter, and one number',
                },
              })}
              className={errors.newPassword ? 'border-red-500' : ''}
              disabled={isLoading}
            />
            {errors.newPassword && (
              <p className="text-sm text-red-500">
                {errors.newPassword.message}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-2">
            <label
              htmlFor="confirmPassword"
              className="text-sm font-medium text-gray-900"
            >
              Confirm Password
            </label>
            <PasswordInput
              id="confirmPassword"
              placeholder="Confirm your new password"
              {...register('confirmPassword', {
                required: 'Please confirm your new password',
                validate: {
                  matchesNewPassword: (value) =>
                    value === newPassword || 'Passwords do not match',
                  notEmpty: (value) =>
                    value.trim() !== '' || 'Confirm password cannot be empty',
                },
              })}
              className={errors.confirmPassword ? 'border-red-500' : ''}
              disabled={isLoading}
            />
            {errors.confirmPassword && (
              <p className="text-sm text-red-500">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {/* Update Button */}
          <div className="pt-4">
            <Button
              type="submit"
              variant="secondary"
              disabled={isLoading}
              className="w-full"
            >
              {isLoading ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </form>

        {/* Delete Account Section */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <div className="mb-6">
            <h3 className="text-xl font-semibold mb-2">Delete Account</h3>
            <p className="text-gray-500 text-sm">
              Want to delete your account permanently?
            </p>
          </div>

          <div className="max-w-xs">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(true)}
              className="w-full text-red-500 hover:text-red-600 hover:border-red-300"
            >
              Delete Account
            </Button>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Dialog */}
      <DeleteDialog
        openDeleteModal={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onDelete={handleDeleteAccount}
        title="Delete Account"
        description="This action cannot be undone. All your data will be permanently deleted."
        isLoading={isDeleting}
        isIconVisible={true}
      />
    </div>
  );
}
