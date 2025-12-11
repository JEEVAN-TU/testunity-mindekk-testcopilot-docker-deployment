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
import { X } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuTrigger,
// } from '@/components/ui/dropdown-menu';

interface Member {
  email: string;
  role: 'Member' | 'Admin';
}

interface FormValues {
  email: string;
  role: 'Member' | 'Admin';
  members: Member[];
}

interface InviteResponse {
  message: string;
  data: {
    email: string;
    userId: string;
    role: string;
  }[];
}

interface ProjectMember {
  _id: string;
  name: string;
  email: string;
  role: string;
  memberId: string;
  status: string;
}

interface Pagination {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

interface GetUsersInProjectResponse {
  success: boolean;
  users: ProjectMember[];
  pagination: Pagination;
}

interface InviteTeamDialogProps {
  onSuccess?: () => void;
}

export default function InviteTeamDialog({ onSuccess }: InviteTeamDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [projectMembers, setProjectMembers] = useState<ProjectMember[]>([]);
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
    trigger,
  } = useForm<FormValues>({
    mode: 'onChange',
    defaultValues: {
      email: '',
      role: 'Member',
      members: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'members',
  });

  const email = watch('email');
  const role = watch('role');

  // Fetch project members to check for existing users
  const getProjectMembers = async () => {
    try {
      const response = await closeApiRequest<GetUsersInProjectResponse>({
        method: 'get',
        url: `/api/v1/projects/getUsersInProject?`,
      });

      if (response?.success && response.users) {
        setProjectMembers(response.users);
      }
    } catch (error) {
      console.error('Error fetching project members:', error);
    }
  };

  const addMember = async () => {
    // Check if there are validation errors or empty email
    if (!email || errors.email) {
      return;
    }

    // Trigger validation to be sure
    const isValid = await trigger('email');
    if (!isValid) {
      return;
    }

    // Add member to the list
    append({ email, role });

    // Clear the form
    setValue('email', '');
    setValue('role', 'Member');
  };

  const onSubmit = async (data: FormValues) => {
    if (data.members.length === 0) return;

    setIsLoading(true);

    try {
      // Transform the data to match API payload format
      const payload = {
        members: data.members.map((member) => ({
          email: member.email,
          role: member.role.toLowerCase(),
        })),
      };

      const response = await closeApiRequest<InviteResponse>({
        method: 'post',
        url: '/api/v1/projects/sendProjectInvite',
        data: payload,
      });

      // Handle successful response
      if (response?.data && response.data.length > 0) {
        toast.success(
          `Successfully invited ${response.data.length} member${response.data.length > 1 ? 's' : ''}!`
        );
        onSuccess?.();
        handleClose();
      } else {
        // Handle case where API returns success but no data
        toast.warning('No invites were sent. Please try again.');
      }
    } catch (error) {
      console.error('Error sending invites:', error);

      // Show error message using toast
      toast.error('Failed to send invites. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch project members when dialog opens
  useEffect(() => {
    if (isOpen) {
      getProjectMembers();
    }
  }, [isOpen]);

  // Memoize handleClose to prevent unnecessary re-renders
  const handleClose = useCallback(() => {
    setIsOpen(false);
    reset();
  }, [reset]);

  // Re-trigger validation when project members change (only if email exists)
  useEffect(() => {
    if (email && email.trim()) {
      trigger('email');
    }
  }, [projectMembers, trigger, email]);

  // Re-trigger validation when invite list changes (only if email exists)
  useEffect(() => {
    if (email && email.trim()) {
      trigger('email');
    }
  }, [fields.length, trigger, email]);

  // Handle escape key press
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        handleClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, handleClose]);

  // Handle click outside
  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      handleClose();
    }
  };

  return (
    <>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        Invite People
      </Button>

      {isOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black/50 z-50"
          onClick={handleBackdropClick}
        >
          <Card className="w-full max-w-md h-[600px] bg-white rounded-sm shadow-xl flex flex-col p-0">
            <CardContent className="p-6 flex flex-col h-full">
              {/* Header - Fixed */}
              <div className="relative mb-6 flex-shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-0 right-0 text-gray-400 hover:text-gray-600"
                  onClick={handleClose}
                >
                  <X className="w-5 h-5" />
                </Button>

                <h1 className="font-body text-lg font-semibold text-left leading-normal tracking-normal mb-4">
                  Invite your team
                </h1>

                <div className="mt-8 flex flex-col items-center text-center">
                  <Image
                    src="/icon/add-members.svg"
                    alt="Logo"
                    width={48}
                    height={48}
                  />
                  <h2 className="text-lg font-semibold mb-2">
                    Invite your Team
                  </h2>
                  <p className="text-sm text-gray-600">
                    Invite your team to review and collaborate on this project
                  </p>
                </div>
              </div>

              {/* Input Section - Fixed */}
              <div className="space-y-4 mb-4 flex-shrink-0">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Email Address <span className="text-purple-600">*</span>
                  </Label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Input
                        id="email"
                        placeholder="eg. john@testunity.com"
                        {...register('email', {
                          // required: 'Email is required',
                          pattern: {
                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                            message: 'Please enter a valid email address',
                          },
                          validate: (value) => {
                            if (!value || !value.trim()) return true;

                            // Check if email already exists in the invite list
                            const existingInInviteList = fields.find(
                              (member) =>
                                member.email.toLowerCase() ===
                                value.toLowerCase()
                            );
                            if (existingInInviteList) {
                              return 'This email is already in the invite list';
                            }

                            // Check if email already exists in the project
                            const existingInProject = projectMembers.find(
                              (member) =>
                                member.email.toLowerCase() ===
                                value.toLowerCase()
                            );
                            if (existingInProject) {
                              return 'This user is already a member of the project';
                            }

                            return true;
                          },
                        })}
                        className={`pr-[130px] ${errors.email ? 'border-red-500 focus:border-red-500' : ''}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addMember();
                          }
                        }}
                      />
                      <div className="absolute right-1 top-1/2 -translate-y-1/2">
                        <Select
                          value={role}
                          onValueChange={(value: 'Member' | 'Admin') =>
                            setValue('role', value)
                          }
                        >
                          <SelectTrigger
                            id="role"
                            className="w-[120px] h-8 border-0 bg-transparent focus:ring-0 focus:ring-offset-0 shadow-none"
                          >
                            <SelectValue placeholder="Member" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Member">Member</SelectItem>
                            <SelectItem value="Admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Button
                      onClick={addMember}
                      disabled={!email || !!errors.email}
                      variant="default"
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      Add
                    </Button>
                  </div>
                  {errors.email && (
                    <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                      <span className="text-red-500">⚠</span>
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Members to be Invited List */}
              <div className="flex-1 overflow-y-auto mb-4">
                {fields.length > 0 ? (
                  <div className="border rounded-md overflow-hidden">
                    <Table>
                      <TableHeader className="bg-gray-50">
                        <TableRow className="h-10">
                          <TableHead className="font-medium text-gray-500">
                            Email
                          </TableHead>
                          <TableHead className="font-medium text-gray-500">
                            Role
                          </TableHead>
                          <TableHead className="font-medium text-gray-500 w-10"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {/* Members being invited */}
                        {fields.map((field, index) => (
                          <TableRow
                            key={`invited-${field.id}`}
                            className="h-12 border-t"
                          >
                            <TableCell className="font-medium">
                              {field.email}
                            </TableCell>
                            <TableCell>{field.role}</TableCell>
                            <TableCell className="p-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-gray-400 hover:text-red-500 hover:bg-red-50"
                                onClick={() => remove(index)}
                                title="Remove from invite list"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                    Add members using the email field above
                  </div>
                )}
              </div>

              {/* Footer - Fixed */}
              <form onSubmit={handleSubmit(onSubmit)} className="flex-shrink-0">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={fields.length === 0 || isLoading}
                  variant={'secondary'}
                >
                  {isLoading
                    ? 'Sending Invites...'
                    : `Invite ${fields.length > 0 ? `${fields.length} Member${fields.length > 1 ? 's' : ''}` : ''}`}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
