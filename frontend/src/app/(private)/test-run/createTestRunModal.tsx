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
import { openApiRequest } from '@/utils/api-resolver/api';
import { uploadFile } from '@/utils/s3Upload';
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

interface CreateTestRunCustomProps {
  editedData?: TestPlanResponse['data'];
  isEdit: boolean;
  setIsOpen: (isOpen: boolean) => void;
  isOpen: boolean;
}

export default function CreateTestRunModal({
  editedData,
  isEdit,
  setIsOpen,
  isOpen,
}: CreateTestRunCustomProps) {
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [endDateOpen, setEndDateOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName] = useState('Tech design requirements.pdf');

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: {
      title: '',
      startDate: '',
      endDate: '',
      description: '',
      tags: [],
      files: [],
    },
  });

  useEffect(() => {
    if (isEdit && editedData) {
      // Convert string dates to Date objects if they exist
      const startDate = editedData?.startDate
        ? new Date(editedData.startDate)
        : undefined;
      const endDate = editedData?.endDate
        ? new Date(editedData.endDate)
        : undefined;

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

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const onSubmit = async (data: FormData) => {
    try {
      const userCookie = Cookies.get('user');
      if (!userCookie) {
        toast.error('User authentication error. Please log in again.');
        return;
      }
      const user = JSON.parse(userCookie);
      let attachments: string[] = [];

      if (files.length > 0) {
        const uploadResult = await uploadFile(files);
        if (!Array.isArray(uploadResult) && uploadResult?.url) {
          attachments = [uploadResult.url];
        } else {
          toast.error('File upload failed.');
          return;
        }
      } else if (isEdit && editedData) {
        attachments = editedData.attachments;
      }

      const apiMethod = isEdit ? 'patch' : 'post';
      const apiUrl = isEdit
        ? `/api/v1/testPlan/updateTestPlan${editedData?._id}`
        : '/api/v1/testPlan/createTestPlan';

      // Format dates to ISO strings if they are Date objects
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
        status: 'active' as const,
        createdBy: user._id,
      };

      const response = await openApiRequest<TestPlanResponse>({
        method: apiMethod,
        url: apiUrl,
        data: payload,
        headers: { 'Content-Type': 'application/json' },
      });

      const successStatus = isEdit ? 200 : 201;
      if (response.status === successStatus && response.data.success) {
        toast.success(
          isEdit
            ? 'Test Plan updated successfully'
            : 'Test Plan created successfully'
        );
        setIsOpen(false);
        setFiles([]);
        reset();
      } else {
        toast.error(
          isEdit ? 'Failed to update Test Plan' : 'Failed to create Test Plan'
        );
      }
    } catch (error) {
      console.error(error);
      toast.error('Something went wrong. Check console.');
    }
  };

  const modalFooter = (
    <div className="flex w-full gap-4">
      <Button
        type="button"
        variant="outline"
        className="flex-1"
        onClick={() => setIsOpen(false)}
      >
        Cancel
      </Button>
      <Button
        type="submit"
        form="create-test-plan-form"
        className="flex-1 bg-[#7E22CE] hover:bg-[#6C1BB2]"
      >
        {isEdit ? 'Save' : 'Create'}
      </Button>
    </div>
  );

  return (
    <>
      {!isEdit && (
        <Button
          variant="secondary"
          className="w-full md:w-auto"
          onClick={() => setIsOpen(true)}
        >
          Create Run
        </Button>
      )}

      <CustomModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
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
                        initialFocus
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0, 0, 0, 0))
                        }
                      />
                    </PopoverContent>
                  </Popover>
                )}
              />
            </div>

            <div className="flex-1">
              <Label className="font-family-body leading-sm mb-1 text-sm font-medium tracking-normal">
                End Date
              </Label>
              <Controller
                name="endDate"
                control={control}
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
                          field.onChange(date);
                          setEndDateOpen(false);
                        }}
                        initialFocus
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0, 0, 0, 0))
                        }
                      />
                    </PopoverContent>
                  </Popover>
                )}
              />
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
                />
              )}
            />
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
            {files.length > 0 ? (
              files.map((file, index) => (
                <div
                  key={index}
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
              ))
            ) : (
              <div className="mt-2 flex items-center justify-between rounded-md border p-2">
                <div className="flex items-center gap-2">
                  <FileIcon className="h-4 w-4" />
                  <span className="text-sm">{fileName}</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground h-6 w-6"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Trash2Icon className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </form>
      </CustomModal>
    </>
  );
}
