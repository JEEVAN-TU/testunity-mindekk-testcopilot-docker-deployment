import { CustomModal } from '@/components/custom/CustomModal';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { TagInput } from '@/components/ui/tagInput';
import { Textarea } from '@/components/ui/textarea';
import { PREDEFINED_TAGS } from '@/constant/commonConstent';
import { openApiRequest } from '@/utils/api-resolver/api';
import { isCurrentUserProjectAdmin } from '@/utils/permissions';
import { uploadFile } from '@/utils/s3Upload';
import { getCurrentProjectId } from '@/utils/userUtils';
import { format } from 'date-fns';
import Cookies from 'js-cookie';
import {
  AlertCircleIcon,
  CalendarIcon,
  FileIcon,
  Trash2Icon,
  UploadIcon,
} from 'lucide-react';
import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

const ALLOWED_FILE_TYPES = [
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/pdf',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export type TestPlanResponse = {
  success: boolean;
  data: {
    testPlanId: string;
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    status: 'active' | 'inactive' | string;
    tags: string[];
    attachments: string[];
    createdBy: {
      _id: string;
      name: string;
      email: string;
    };
    _id: string;
    createdAt: string;
    updatedAt: string;
    __v: number;
  };
};

interface FileWithPreview extends File {
  preview?: string;
}

interface FormData {
  title: string;
  startDate?: Date | string;
  endDate?: Date | string;
  description?: string;
  tags: string[];
  files: File[];
}

interface User {
  _id: string;
  email: string;
  name: string;
  primaryRole?: string;
  roles?: string[];
  [key: string]: unknown; // For other properties we might not need to type
}

interface CreateTestPlanCustomProps {
  editedData?: TestPlanResponse['data'];
  isEdit: boolean;
  setIsOpen: (isOpen: boolean) => void;
  isOpen: boolean;
  onSuccess?: () => void;
  hasCreatePermission?: boolean;
}

export default function CreateTestPlanModal({
  editedData,
  isEdit,
  setIsOpen,
  isOpen,
  onSuccess,
  hasCreatePermission,
}: CreateTestPlanCustomProps) {
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<
    { name: string; url: string }[]
  >([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [endDateOpen, setEndDateOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    clearErrors,
    watch,
    trigger,
    formState: { errors },
  } = useForm<FormData>({
    mode: 'onChange', // Validate on change to catch errors immediately
    defaultValues: {
      title: '',
      startDate: '',
      endDate: '',
      description: '',
      tags: [],
      files: [],
    },
  });

  // Watch start date to use for end date validation
  const startDate = watch('startDate');

  // Re-validate end date when start date changes
  useEffect(() => {
    if (startDate) {
      trigger('endDate');
    }
  }, [startDate, trigger]);
  const resetModalState = () => {
    reset({
      title: '',
      startDate: '',
      endDate: '',
      description: '',
      tags: [],
      files: [],
    });
    setFiles([]);
    setExistingAttachments([]);
    setFileError(null);
    clearErrors();
  };

  useEffect(() => {
    if (isEdit && editedData) {
      const startDate = editedData?.startDate
        ? new Date(editedData.startDate)
        : undefined;
      const endDate = editedData?.endDate
        ? new Date(editedData.endDate)
        : undefined;

      if (editedData.attachments && editedData.attachments.length > 0) {
        const attachments = editedData.attachments.map((url) => ({
          name: url.split('/').pop() || 'Attachment',
          url: url,
        }));
        setExistingAttachments(attachments);
      }

      reset({
        title: editedData?.title,
        startDate: startDate,
        endDate: endDate,
        description: editedData?.description,
        tags: editedData?.tags,
        files: [],
      });
    }
  }, [editedData, isEdit, reset]);

  const validateFile = (file: File): boolean => {
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      setFileError(
        'File type not supported. Please upload CSV, Doc, PDF or XLS files only.'
      );
      return false;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFileError('File size exceeds 5MB limit.');
      return false;
    }
    setFileError(null);
    return true;
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (validateFile(selectedFile)) {
        setFiles([selectedFile]);
        clearErrors('files');
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (validateFile(droppedFile)) {
        setFiles([droppedFile]);
        clearErrors('files');
      }
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDeleteFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
    setFileError(null);
  };

  const handleDeleteExistingAttachment = (index: number) => {
    setExistingAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const checkCreatePermission = async (user: User): Promise<boolean> => {
    if (isSubmitting) return false;
    setIsSubmitting(true);

    try {
      if (!user) {
        console.error('No user provided for permission check');
        return false;
      }

      const projectId = getCurrentProjectId();
      if (!projectId) {
        console.error('No project ID found');
        return false;
      }

      // Check if user is admin in the current project
      return await isCurrentUserProjectAdmin();
    } catch (error) {
      console.error('Error checking create permission:', error);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmit = async (data: FormData) => {
    try {
      const userCookie = Cookies.get('user');
      if (!userCookie) {
        console.error('No user cookie found');
        toast.error('User authentication error. Please log in again.');
        return;
      }

      let user: User;
      try {
        user = JSON.parse(userCookie) as User;
      } catch (error) {
        console.error('Error parsing user cookie:', error);
        toast.error('Error processing user data. Please log in again.');
        return;
      }

      // Check permission
      const hasPermission = await checkCreatePermission(user);
      if (!isEdit && !hasPermission) {
        console.error(
          'Permission denied: User does not have create permission'
        );
        toast.error('You do not have permission to create test plans');
        return;
      }

      let attachments: string[] = [];

      const remainingAttachments = existingAttachments.map((a) => a.url);

      if (files.length > 0) {
        const uploadResult = await uploadFile(files);
        if (!Array.isArray(uploadResult) && uploadResult?.url) {
          attachments = [...remainingAttachments, uploadResult.url];
        } else {
          toast.error('File upload failed.');
          return;
        }
      } else {
        attachments = remainingAttachments;
      }

      const apiMethod = isEdit ? 'patch' : 'post';
      const apiUrl = isEdit
        ? `/api/v1/testPlan/updateTestPlan${editedData?._id}`
        : '/api/v1/testPlan/createTestPlan';

      const formattedData = {
        ...data,
        startDate:
          data.startDate instanceof Date
            ? data.startDate.toISOString()
            : data.startDate,
        endDate:
          data.endDate instanceof Date
            ? data.endDate.toISOString()
            : data.endDate,
      };

      const payload = {
        ...formattedData,
        attachments,
        status: 'inActive' as const,
        createdBy: user._id,
      };

      const response = await openApiRequest<TestPlanResponse>({
        method: apiMethod,
        url: apiUrl,
        data: payload,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.status === 200 && response.data?.success) {
        toast.success(
          isEdit
            ? 'Test Plan updated successfully'
            : 'Test Plan created successfully'
        );
        setIsOpen(false);
        setFiles([]);
        reset();
        onSuccess?.();
      } else {
        console.error('API Error:', response);
        if (response.status === 403 || response.status === 401) {
          toast.error('You do not have permission to perform this action');
        } else {
          toast.error(
            isEdit ? 'Failed to update Test Plan' : 'Failed to create Test Plan'
          );
        }
      }
    } catch (error) {
      console.error(error);
      toast.error('Something went wrong. Check console.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalFooter = (
    <div className="flex w-full gap-4">
      <Button
        type="button"
        variant="outline"
        className="flex-1"
        onClick={() => setIsOpen(false)}
        disabled={isSubmitting}
      >
        Cancel
      </Button>
      <Button
        type="submit"
        form="create-test-plan-form"
        className="flex-1"
        variant={'secondary'}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <svg
              className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            {isEdit ? 'Saving...' : 'Creating...'}
          </>
        ) : isEdit ? (
          'Save'
        ) : (
          'Create'
        )}
      </Button>
    </div>
  );

  return (
    <>
      {!isEdit && hasCreatePermission && (
        <Button
          variant="secondary"
          className="w-full md:w-auto"
          onClick={() => setIsOpen(true)}
        >
          Create Test Plan
        </Button>
      )}

      <CustomModal
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          if (!isEdit) resetModalState();
        }}
        title={isEdit ? 'Edit Test Plan' : 'Create Test Plan'}
        footer={modalFooter}
      >
        <form
          id="create-test-plan-form"
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
        >
          <div>
            <Label className="font-family-body leading-sm mb-1 text-sm font-medium tracking-normal">
              Title
            </Label>
            <Input
              id="title"
              placeholder="Enter test plan title"
              {...register('title', { required: 'Title is required' })}
              className="border focus-visible:ring-[#C2A8F7]"
            />
            {errors.title && (
              <span className="text-xs text-red-500">
                {errors.title.message}
              </span>
            )}
          </div>

          {/* DATES */}
          <div className="flex gap-4">
            <div className="flex-1">
              <Label className="font-family-body leading-sm mb-1 text-sm font-medium tracking-normal">
                Start Date
              </Label>
              <Controller
                name="startDate"
                control={control}
                rules={{ required: 'Start date is required' }}
                render={({ field }) => (
                  <Popover open={startDateOpen} onOpenChange={setStartDateOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full justify-start border text-left font-normal focus-visible:ring-[#C2A8F7]"
                      >
                        {field.value instanceof Date
                          ? format(field.value, 'PPP')
                          : field.value
                            ? String(field.value)
                            : 'Select date'}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={
                          field.value instanceof Date ? field.value : undefined
                        }
                        onSelect={(date) => {
                          field.onChange(date);
                          setStartDateOpen(false);
                        }}
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0, 0, 0, 0))
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                )}
              />
              {errors.startDate && (
                <span className="text-xs text-red-500">
                  {errors.startDate.message}
                </span>
              )}
            </div>

            <div className="flex-1">
              <Label className="font-family-body leading-sm mb-1 text-sm font-medium tracking-normal">
                End Date
              </Label>
              <Controller
                name="endDate"
                control={control}
                rules={{
                  validate: (value) => {
                    // Check if value is empty or invalid
                    // A valid Date object should pass this check
                    if (!value) {
                      return 'End date is required';
                    }

                    // Check if it's a valid Date object
                    if (value instanceof Date) {
                      if (isNaN(value.getTime())) {
                        return 'End date is required';
                      }
                      // Valid Date object exists, continue to date comparison
                    } else if (
                      value === '' ||
                      value === null ||
                      value === undefined
                    ) {
                      return 'End date is required';
                    } else {
                      // Try to parse as date string
                      const parsedDate = new Date(value);
                      if (isNaN(parsedDate.getTime())) {
                        return 'End date is required';
                      }
                    }

                    // Value exists and is valid, now check date comparison if start date exists
                    if (
                      !startDate ||
                      startDate === '' ||
                      startDate === null ||
                      startDate === undefined
                    ) {
                      return true; // Start date not selected yet, just validate that end date exists
                    }

                    // Both dates exist, now compare them
                    try {
                      const endDateValue =
                        value instanceof Date ? value : new Date(value);
                      const startDateValue =
                        startDate instanceof Date
                          ? startDate
                          : new Date(startDate);

                      // Check if dates are valid
                      if (
                        isNaN(endDateValue.getTime()) ||
                        isNaN(startDateValue.getTime())
                      ) {
                        return true; // Invalid dates, let other validation handle
                      }

                      // Reset time to compare dates only (create new dates to avoid mutation)
                      const endDateOnly = new Date(
                        endDateValue.getFullYear(),
                        endDateValue.getMonth(),
                        endDateValue.getDate()
                      );
                      const startDateOnly = new Date(
                        startDateValue.getFullYear(),
                        startDateValue.getMonth(),
                        startDateValue.getDate()
                      );

                      if (endDateOnly <= startDateOnly) {
                        return 'End date must be after start date';
                      }
                    } catch {
                      // If date parsing fails, let other validation handle it
                      return true;
                    }

                    return true;
                  },
                }}
                render={({ field }) => (
                  <Popover open={endDateOpen} onOpenChange={setEndDateOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full justify-start border text-left font-normal focus-visible:ring-[#C2A8F7]"
                      >
                        {field.value instanceof Date
                          ? format(field.value, 'PPP')
                          : field.value
                            ? String(field.value)
                            : 'Select date'}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={
                          field.value instanceof Date ? field.value : undefined
                        }
                        onSelect={(date) => {
                          if (date) {
                            field.onChange(date);
                            // Trigger validation after date is set
                            setTimeout(() => {
                              trigger('endDate');
                            }, 0);
                          }
                          setEndDateOpen(false);
                        }}
                        disabled={(date) => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const dateOnly = new Date(date);
                          dateOnly.setHours(0, 0, 0, 0);

                          // Disable dates before today
                          if (dateOnly < today) return true;

                          // Disable dates on or before start date if start date is selected
                          if (startDate) {
                            const startDateValue =
                              startDate instanceof Date
                                ? startDate
                                : new Date(startDate);
                            const startDateOnly = new Date(startDateValue);
                            startDateOnly.setHours(0, 0, 0, 0);
                            // Disable dates on or before start date (end date must be after start date)
                            if (dateOnly <= startDateOnly) return true;
                          }

                          return false;
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                )}
              />
              {errors.endDate && (
                <span className="text-xs text-red-500">
                  {errors.endDate.message}
                </span>
              )}
            </div>
          </div>

          {/* TAGS */}
          <div>
            <Label className="font-family-body leading-sm mb-1 text-sm font-medium tracking-normal">
              Tags
            </Label>
            <Controller
              name="tags"
              control={control}
              render={({ field }) => (
                <TagInput
                  className="mt-1 border focus-within:ring-1 focus-within:ring-[#C2A8F7]"
                  value={field.value || []}
                  onChange={field.onChange}
                  placeholder="Add tags..."
                  predefinedTags={PREDEFINED_TAGS}
                />
              )}
            />
            {errors.tags && (
              <span className="text-xs text-red-500">
                {errors.tags.message}
              </span>
            )}
          </div>

          {/* DESCRIPTION */}
          <div>
            <Label className="font-family-body leading-sm mb-1 text-sm font-medium tracking-normal">
              Description
            </Label>
            <Textarea
              placeholder="Enter a description..."
              {...register('description')}
              className="border focus-visible:ring-[#C2A8F7]"
              maxLength={100}
            />
            {errors.description && (
              <span className="text-xs text-red-500">
                {errors.description.message}
              </span>
            )}
            <p className="text-muted-foreground text-right text-xs">
              Character limit 100
            </p>
          </div>

          {/* FILE UPLOAD */}
          <div>
            <Label className="font-family-body leading-sm mb-1 text-sm font-medium tracking-normal">
              Attach Files
            </Label>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".csv,.doc,.docx,.pdf,.xls,.xlsx"
              className="hidden"
            />
            <div
              className={`cursor-pointer rounded-md border p-4 ${isDragging ? 'border-[#7E22CE] bg-purple-50' : ''}`}
              onClick={handleUploadClick}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="flex items-center gap-2">
                <UploadIcon className="h-5 w-5" />
                <span className="text-sm font-medium text-[#7E22CE]">
                  Click to upload
                </span>
                <span className="text-muted-foreground text-sm">
                  or drag and drop
                </span>
              </div>
              <p className="text-muted-foreground mt-1 text-xs">
                CSV, Doc, PDF or XLS (max. 5mb)
              </p>
            </div>
            {fileError && (
              <div className="mt-1 flex items-center gap-1 text-xs text-red-500">
                <AlertCircleIcon className="h-3 w-3" />
                <span>{fileError}</span>
              </div>
            )}
            {isEdit && existingAttachments.length > 0 && (
              <div className="mt-2 space-y-2">
                <p className="text-sm text-muted-foreground">
                  Existing attachments:
                </p>
                {existingAttachments.map((file, index) => (
                  <div
                    key={`existing-${index}`}
                    className="flex items-center justify-between rounded-md border p-2"
                  >
                    <div className="flex items-center gap-2">
                      <FileIcon className="h-4 w-4" />
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {file.name}
                      </a>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground h-6 w-6"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteExistingAttachment(index);
                      }}
                    >
                      <Trash2Icon className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {files.length > 0 &&
              files.map((file, index) => (
                <div
                  key={`new-${index}`}
                  className="mt-2 flex items-center justify-between rounded-md border p-2"
                >
                  <div className="flex items-center gap-2">
                    <FileIcon className="h-4 w-4" />
                    <span className="text-sm">{file.name}</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground h-6 w-6"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFile(index);
                    }}
                  >
                    <Trash2Icon className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            {errors.files && (
              <div className="mt-1 flex items-center gap-1 text-xs text-red-500">
                <AlertCircleIcon className="h-3 w-3" />
                <span>{errors.files.message}</span>
              </div>
            )}
          </div>
        </form>
      </CustomModal>
    </>
  );
}
