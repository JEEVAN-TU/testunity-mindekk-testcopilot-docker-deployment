import { DeleteDialog } from '@/components/custom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TabsContent } from '@/components/ui/tabs';
import { TagInput } from '@/components/ui/tagInput';
import { Textarea } from '@/components/ui/textarea';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { isCurrentUserProjectAdmin } from '@/utils/permissions';
import { uploadFile } from '@/utils/s3Upload';
import { getCurrentProjectId, setCurrentProjectId } from '@/utils/userUtils';
import { Loader2, Upload } from 'lucide-react';
import Image from 'next/image';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

// Define the testing types
const testingTypes = [
  'Functional',
  'UI',
  'API',
  'Performance',
  'Security',
  'Integration',
  'Unit',
  'Regression',
  'Exploratory',
  'Compatibility',
];

// Define the project data interface
interface ProjectData {
  _id: string;
  title: string;
  testingType: string[];
  description?: string;
  avatar?: string;
  status: string;
  createdBy:
    | {
        _id: string;
        name: string;
        email: string;
      }
    | string;
  invitedAt: string;
  createdAt: string;
  updatedAt: string;
}

// Define the form data structure
interface ProjectFormData {
  title: string;
  testingType: string[];
  description: string;
  avatar?: string;
}

// Define the API response interface
interface UpdateProjectResponse {
  success: boolean;
  message: string;
  data: ProjectData;
}

interface DeleteProjectResponse {
  success: boolean;
  message: string;
  affectedUsers: {
    userId: string;
    currentProjectId: string;
  }[];
}

export default function ProjectTab() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [projectData, setProjectData] = useState<ProjectData | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [openDeleteModal, setOpenDeleteModal] = useState<boolean>(false);
  const [isLoadingDelete, setIsLoadingDelete] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // Initialize React Hook Form
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProjectFormData>({
    defaultValues: {
      title: '',
      testingType: [],
      description: '',
      avatar: '',
    },
  });

  // Fetch project data on component mount
  useEffect(() => {
    const getProjectData = async () => {
      try {
        const projectId = getCurrentProjectId();

        if (!projectId) {
          toast.error('Project ID not found');
          setIsLoading(false);
          return;
        }

        const response = await closeApiRequest<ProjectData>({
          method: 'get',
          url: `/api/v1/projects/getProjectById/${projectId}`,
          headers: { 'Content-Type': 'application/json' },
        });

        setProjectData(response);

        // Set avatar URL if available
        if (response.avatar) {
          setAvatarUrl(response.avatar);
        }

        // Reset form with fetched data
        reset({
          title: response.title,
          testingType: response.testingType || [],
          description: response.description || '',
          avatar: response.avatar || '',
        });
      } catch (error) {
        console.error('Error fetching project data:', error);
        toast.error('Failed to load project data');
      } finally {
        setIsLoading(false);
      }
    };

    getProjectData();
  }, [reset]);

  // Check admin permissions on component mount
  useEffect(() => {
    const checkAdminPermission = async () => {
      const adminStatus = await isCurrentUserProjectAdmin();
      setIsAdmin(adminStatus);
    };

    checkAdminPermission();
  }, []);

  // Core upload logic shared by file input and drag-drop
  const processAvatarFile = async (file: File) => {
    if (isUploading) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Only image files are allowed');
      return;
    }

    // Validate image dimensions
    const isValidSize = await new Promise<boolean>((resolve) => {
      const img = document.createElement('img');
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        if (img.width > 1920 || img.height > 1080) {
          toast.error(
            `Image ${img.width}x${img.height}px exceeds max 1920x1080px`
          );
          resolve(false);
        } else {
          resolve(true);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        toast.error('Failed to read image');
        resolve(false);
      };
      img.src = url;
    });

    if (!isValidSize) return;

    try {
      setIsUploading(true);

      // Show a temporary preview
      const reader: FileReader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        setAvatarUrl(result);
      };
      reader.readAsDataURL(file);

      // Upload to S3
      const result = await uploadFile(file);

      if (result && 'url' in result) {
        // Check if the URL is from the allowed S3 bucket
        if (result.url.includes('testbuddy-bucket.s3')) {
          setAvatarUrl(result.url);
          setValue('avatar', result.url, { shouldDirty: true });
          toast.success('Avatar uploaded successfully');
        } else {
          console.warn('Image URL not from allowed domain:', result.url);
          toast.warning('Image uploaded but may not display correctly');
          setValue('avatar', result.url, { shouldDirty: true });
        }
      } else {
        toast.error('Failed to upload avatar');
      }
    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast.error('Failed to upload avatar');
    } finally {
      setIsUploading(false);
    }
  };

  // Handle avatar upload (file input)
  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processAvatarFile(file);
  };

  // Trigger file input click
  const triggerFileInput = () => {
    if (!isUploading) {
      fileInputRef.current?.click();
    }
  };

  // Drag-and-drop handlers
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUploading) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (isUploading) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processAvatarFile(file);
  };

  // Handle avatar removal (clear current avatar)
  const handleRemoveAvatar = () => {
    if (isUploading) return;
    setAvatarUrl('');
    setValue('avatar', '', { shouldDirty: true });
    toast.success('Avatar removed. Click "Save Changes" to apply.');
  };

  // Handle form submission
  const onSubmit = async (data: ProjectFormData) => {
    setIsSaving(true);

    try {
      const projectId = getCurrentProjectId();

      if (!projectId) {
        toast.error('Project ID not found');
        setIsSaving(false);
        return;
      }

      const response = await closeApiRequest<UpdateProjectResponse>({
        method: 'patch',
        url: `/api/v1/projects/updateProject/${projectId}`,
        headers: { 'Content-Type': 'application/json' },
        data: {
          title: data.title,
          testingType: data.testingType,
          description: data.description,
          avatar: data.avatar,
        },
      });

      if (response.success) {
        toast.success(response.message || 'Project updated successfully');
        // Update local project data
        setProjectData(response.data);

        // Update avatar URL if it changed
        if (response.data.avatar) {
          setAvatarUrl(response.data.avatar);
        }

        // Reset form with updated data to mark it as not dirty
        reset({
          title: response.data.title,
          testingType: response.data.testingType || [],
          description: response.data.description || '',
          avatar: response.data.avatar || '',
        });
      } else {
        toast.error(response.message || 'Failed to update project');
      }
    } catch (error) {
      console.error('Error updating project:', error);
      toast.error('An error occurred while updating the project');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle project deletion
  const handleDeleteProject = async () => {
    try {
      setIsLoadingDelete(true);
      const projectId = getCurrentProjectId();

      if (!projectId) {
        toast.error('Project ID not found');
        setIsLoadingDelete(false);
        setOpenDeleteModal(false);
        return;
      }

      // Double-check permissions before making the API call
      if (!isAdmin) {
        toast.error('You do not have permission to delete this project');
        setIsLoadingDelete(false);
        setOpenDeleteModal(false);
        return;
      }

      const response = await closeApiRequest<DeleteProjectResponse>({
        method: 'delete',
        url: `/api/v1/projects/deleteProject/${projectId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.success) {
        toast.success('Project deleted successfully');
        setOpenDeleteModal(false);
        setCurrentProjectId(response?.affectedUsers[0]?.currentProjectId);
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1000);
      } else {
        toast.error(response.message || 'Failed to delete project');
        setIsLoadingDelete(false);
        setOpenDeleteModal(false);
      }
    } catch (error) {
      console.error('Error deleting project:', error);
      toast.error('An error occurred while deleting the project');
      setIsLoadingDelete(false);
      setOpenDeleteModal(false);
    }
  };

  return (
    <TabsContent value="project-settings" className="flex justify-center py-6">
      <Card className="w-full max-w-md border border-b-neutral-300">
        {isLoading ? (
          <CardContent className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
          </CardContent>
        ) : (
          <CardContent className="space-y-4 pt-6">
            <h2 className="text-lg font-semibold">Project Settings</h2>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Avatar Upload */}
              <div
                className={`text-center border rounded-md p-4 border-dashed flex flex-col items-center justify-center ${
                  !isUploading ? 'cursor-pointer' : ''
                } ${isDragOver ? 'ring-2 ring-purple-300 bg-purple-50' : ''}`}
                onClick={triggerFileInput}
                onDragOver={handleDragOver}
                onDragEnter={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <Input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/svg+xml,image/png,image/jpeg,image/gif"
                  onChange={handleAvatarChange}
                  disabled={isUploading}
                />

                {isUploading ? (
                  <div className="flex flex-col items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-purple-600 mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Uploading...
                    </p>
                  </div>
                ) : avatarUrl ? (
                  <div className="relative w-16 h-16 mb-2">
                    <Image
                      src={
                        avatarUrl.startsWith('data:')
                          ? avatarUrl
                          : avatarUrl.includes('testbuddy-bucket.s3')
                            ? avatarUrl
                            : '/icon/upload-icon.svg'
                      }
                      alt="Project avatar"
                      width={64}
                      height={64}
                      className="rounded-full object-cover w-full h-full"
                      onError={(e) => {
                        // Fallback to default icon if image fails to load
                        const target = e.target as HTMLImageElement;
                        target.src = '/icon/upload-icon.svg';
                      }}
                    />
                  </div>
                ) : (
                  <div className="flex justify-center mb-2">
                    <Upload className="h-6 w-6 text-gray-400" />
                  </div>
                )}

                {/* Remove avatar action */}
                {avatarUrl && !isUploading && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation(); // prevent triggering file input
                      handleRemoveAvatar();
                    }}
                    className="mb-2"
                  >
                    Remove
                  </Button>
                )}

                {!isUploading && (
                  <>
                    <p className="text-sm text-muted-foreground">
                      {avatarUrl
                        ? 'Click to change avatar'
                        : 'Click to upload or drag and drop'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      SVG, PNG, JPG or GIF (max. 1920x1080px)
                    </p>
                  </>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs" htmlFor="title">
                  Project Name
                </Label>
                <Input
                  id="title"
                  placeholder="eg. TestBuddy"
                  {...register('title', {
                    required: 'Project name is required',
                  })}
                />
                {errors.title && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div>
                <Label className="font-family-body leading-sm mb-1 text-xs tracking-normal">
                  Testing Types
                </Label>
                <Controller
                  name="testingType"
                  control={control}
                  rules={{
                    validate: (value) =>
                      value.length > 0 ||
                      'Please select at least one testing type',
                  }}
                  render={({ field }) => (
                    <TagInput
                      className="mt-1 border focus-within:ring-1 focus-within:ring-[#C2A8F7]"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Add testing types..."
                      predefinedTags={testingTypes}
                    />
                  )}
                />
                {errors.testingType && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.testingType.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs" htmlFor="description">
                  Description
                </Label>
                <Textarea
                  id="description"
                  placeholder="Enter a description..."
                  {...register('description')}
                />
              </div>

              <Button
                type="submit"
                variant={'secondary'}
                className="w-full"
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

              {isAdmin && (
                <div className="text-center">
                  <Button
                    type="button"
                    className="text-red-600 hover:underline text-sm"
                    onClick={() => setOpenDeleteModal(true)}
                    disabled={isSaving || isUploading}
                    variant={'link'}
                  >
                    Delete Project
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        )}
      </Card>
      <DeleteDialog
        openDeleteModal={openDeleteModal}
        onOpenChange={setOpenDeleteModal}
        onDelete={handleDeleteProject}
        title="Delete Project"
        description={`Are you sure you want to delete "${projectData?.title || 'this project'}"? This action cannot be undone.`}
        isLoading={isLoadingDelete}
      />
    </TabsContent>
  );
}
