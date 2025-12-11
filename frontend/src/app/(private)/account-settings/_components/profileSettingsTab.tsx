import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { uploadFile } from '@/utils/s3Upload';
import {
  getCurrentUserWithFallback,
  updateUserInCookies,
  User,
} from '@/utils/userUtils';
import { Loader2, Upload } from 'lucide-react';
import Image from 'next/image';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

// Define the job titles/roles
const jobTitles = [
  { value: 'qaEngineer', label: 'QA Engineer' },
  { value: 'softwareDeveloper', label: 'Software Developer' },
  { value: 'testManager', label: 'Test Manager' },
  { value: 'productManager', label: 'Product Manager' },
  { value: 'devOpsEngineer', label: 'DevOps Engineer' },
  { value: 'businessAnalyst', label: 'Business Analyst' },
  { value: 'projectManager', label: 'Project Manager' },
  { value: 'other', label: 'Other' },
];

// Define the form data structure
interface UserFormData {
  firstName: string;
  lastName: string;
  primaryRole: string;
  avatar?: string;
}

// Define the API response interface
interface UpdateUserResponse {
  success: boolean;
  message: string;
  user: User;
}

export default function ProfileSettingsTab() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [userData, setUserData] = useState<User | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize React Hook Form
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isDirty },
  } = useForm<UserFormData>({
    defaultValues: {
      firstName: '',
      lastName: '',
      primaryRole: '',
      avatar: '',
    },
  });

  // Fetch user data on component mount
  useEffect(() => {
    const getUserData = async () => {
      try {
        const userDetails = await getCurrentUserWithFallback();
        console.log('userDetails--->>>>>>', userDetails);

        if (!userDetails) {
          toast.error('User data not found');
          setIsLoading(false);
          return;
        }

        setUserData(userDetails);

        // Set avatar URL if available
        if (userDetails.avatar) {
          setAvatarUrl(userDetails.avatar);
        }

        // Split the name into first and last name
        const nameParts = userDetails.name
          ? userDetails.name.split(' ')
          : ['', ''];
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';

        // Reset form with fetched data
        reset({
          firstName,
          lastName,
          primaryRole: userDetails.primaryRole || '',
          avatar: userDetails.avatar || '',
        });
      } catch (error) {
        console.error('Error fetching user data:', error);
        toast.error('Failed to load user data');
      } finally {
        setIsLoading(false);
      }
    };

    getUserData();
  }, [reset]);

  // Handle avatar upload
  const handleAvatarChange = async (file: File) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    // Check image dimensions before proceeding
    const checkImageDimensions = (
      file: File
    ): Promise<{ width: number; height: number }> => {
      return new Promise((resolve) => {
        const img = new window.Image();
        img.onload = () => {
          resolve({
            width: img.width,
            height: img.height,
          });
          // Clean up the object URL to prevent memory leaks
          URL.revokeObjectURL(img.src);
        };
        img.onerror = () => {
          // In case of error, resolve with 0 dimensions (will be caught by validation)
          resolve({ width: 0, height: 0 });
        };
        img.src = URL.createObjectURL(file);
      });
    };

    try {
      const dimensions = await checkImageDimensions(file);

      // Validate dimensions (max 1920x1080)
      const MAX_WIDTH = 1920;
      const MAX_HEIGHT = 1080;

      if (dimensions.width > MAX_WIDTH || dimensions.height > MAX_HEIGHT) {
        toast.error(
          `Image dimensions (${dimensions.width}x${dimensions.height}) exceed maximum allowed size of ${MAX_WIDTH}x${MAX_HEIGHT}px`
        );
        return;
      }

      setIsUploading(true);

      // Show a temporary preview
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        setAvatarUrl(result);
      };
      reader.readAsDataURL(file);

      // Upload to S3
      const result = await uploadFile(file);

      // Handle the result
      if (result && 'url' in result) {
        // Ensure we have a valid URL string
        const avatarUrl = result.url || '';

        // Check if the URL is from the allowed S3 bucket
        if (result.url.includes('testbuddy-bucket.s3')) {
          setAvatarUrl(avatarUrl);
          setValue('avatar', avatarUrl, { shouldDirty: true });
          toast.success('Avatar uploaded successfully');
        } else {
          // If not from the allowed domain, use a fallback
          console.warn('Image URL not from allowed domain:', result.url);
          toast.warning('Image uploaded but may not display correctly');
          setValue('avatar', avatarUrl, { shouldDirty: true });
        }
      }
    } catch (error) {
      console.error('Error processing image:', error);
      toast.error('Failed to process the image. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  // Trigger file input click
  const triggerFileInput = () => {
    if (!isUploading) {
      fileInputRef.current?.click();
    }
  };

  // Handle drag events
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (isUploading) return;

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        handleAvatarChange(file);
      } else {
        toast.error('Please upload an image file');
      }
    }
  };

  // Handle form submission
  const onSubmit = async (data: UserFormData) => {
    setIsSaving(true);

    try {
      if (!userData?._id) {
        toast.error('User ID not found');
        setIsSaving(false);
        return;
      }

      // Combine first and last name
      const fullName =
        `${data.firstName.trim()} ${data.lastName.trim()}`.trim();

      // Ensure avatar is always a string
      const updatedAvatar = data.avatar || '';

      const response = await closeApiRequest<UpdateUserResponse>({
        method: 'patch',
        url: `/api/v1/user/updateUserProfile/${userData._id}`,
        headers: { 'Content-Type': 'application/json' },
        data: {
          name: fullName,
          primaryRole: data.primaryRole,
          avatar: updatedAvatar,
        },
      });

      if (response.success) {
        toast.success(response.message || 'Profile updated successfully');

        // Create updated user object
        const updatedUser = {
          ...userData,
          name: fullName,
          primaryRole: data.primaryRole,
          avatar: updatedAvatar,
        };

        // Update cookies and notify all subscribers
        updateUserInCookies(updatedUser);
        // Also update local state
        setUserData(updatedUser);
      } else {
        toast.error(response.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Update profile error:', error);
      toast.error('Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle cancel button
  const handleCancel = () => {
    if (userData) {
      // Reset form to original values
      const nameParts = userData.name ? userData.name.split(' ') : ['', ''];
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      reset({
        firstName,
        lastName,
        primaryRole: userData.primaryRole || '',
        avatar: userData.avatar || '',
      });

      // Reset avatar URL
      setAvatarUrl(userData.avatar || '');
    }
  };

  return (
    <Card className="w-full max-w-md border border-b-neutral-300">
      {isLoading ? (
        <CardContent className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </CardContent>
      ) : (
        <CardContent className="space-y-4 pt-6">
          <h2 className="text-lg font-semibold">Profile Settings</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Avatar Upload */}
            <div
              className={`text-center border rounded-md p-4 border-dashed flex flex-col items-center justify-center transition-colors ${
                !isUploading ? 'cursor-pointer hover:bg-gray-50' : ''
              } ${isDragging ? 'bg-blue-50 border-blue-300' : ''}`}
              onClick={triggerFileInput}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <Input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/svg+xml,image/png,image/jpeg,image/gif"
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  if (e.target.files?.[0]) {
                    handleAvatarChange(e.target.files[0]);
                  }
                }}
                disabled={isUploading}
              />

              {isUploading ? (
                <div className="flex flex-col items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-purple-600 mb-2" />
                  <p className="text-sm text-muted-foreground">Uploading...</p>
                </div>
              ) : avatarUrl ? (
                <div className="relative w-16 h-16 mb-2">
                  {avatarUrl.startsWith('data:') ? (
                    // For temporary preview (data URL)
                    <Image
                      src={avatarUrl}
                      alt="User avatar"
                      fill
                      className="rounded-full object-cover"
                    />
                  ) : (
                    // For S3 URLs
                    <Image
                      src={
                        avatarUrl.includes('testbuddy-bucket.s3')
                          ? avatarUrl
                          : '/icon/upload-icon.svg'
                      }
                      alt="User avatar"
                      fill
                      className="rounded-full object-cover"
                    />
                  )}
                </div>
              ) : (
                <div className="flex justify-center mb-2">
                  <Upload className="h-6 w-6 text-gray-400" />
                </div>
              )}

              {!isUploading && (
                <>
                  <p className="text-sm text-muted-foreground">
                    {avatarUrl
                      ? 'Click to change or drag and drop a new image'
                      : 'Click to upload or drag and drop an image here'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    SVG, PNG, JPG or GIF (max. 1920px x 1080px)
                  </p>
                </>
              )}
            </div>

            {/* First Name */}
            <div className="space-y-1">
              <Label className="text-xs" htmlFor="firstName">
                First Name
              </Label>
              <Input
                id="firstName"
                placeholder="Enter your first name"
                {...register('firstName', {
                  required: 'First name is required',
                  minLength: {
                    value: 2,
                    message: 'First name must be at least 2 characters',
                  },
                  maxLength: {
                    value: 50,
                    message: 'First name cannot exceed 50 characters',
                  },
                })}
                maxLength={50}
              />
              {errors.firstName && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.firstName.message}
                </p>
              )}
            </div>

            {/* Last Name */}
            <div className="space-y-1">
              <Label className="text-xs" htmlFor="lastName">
                Last Name
              </Label>
              <Input
                id="lastName"
                placeholder="Enter your last name"
                {...register('lastName', {
                  required: 'Last name is required',
                  minLength: {
                    value: 2,
                    message: 'Last name must be at least 2 characters',
                  },
                  maxLength: {
                    value: 50,
                    message: 'Last name cannot exceed 50 characters',
                  },
                })}
                maxLength={50}
              />
              {errors.lastName && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.lastName.message}
                </p>
              )}
            </div>

            {/* Job Title */}
            <div className="space-y-1">
              <Label className="text-xs" htmlFor="primaryRole">
                Job Title
              </Label>
              <Controller
                name="primaryRole"
                control={control}
                rules={{
                  required: 'Job title is required',
                }}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select your job title" />
                    </SelectTrigger>
                    <SelectContent>
                      {jobTitles.map((job) => (
                        <SelectItem key={job.value} value={job.value}>
                          {job.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.primaryRole && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.primaryRole.message}
                </p>
              )}
            </div>

            {/* Buttons */}
            <div className="flex space-x-3">
              <Button
                type="submit"
                variant={'secondary'}
                className="flex-1"
                disabled={isSaving || !isDirty || isUploading}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>

              <Button
                type="button"
                variant={'outline'}
                className="flex-1"
                onClick={handleCancel}
                disabled={isSaving || isUploading}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      )}
    </Card>
  );
}
