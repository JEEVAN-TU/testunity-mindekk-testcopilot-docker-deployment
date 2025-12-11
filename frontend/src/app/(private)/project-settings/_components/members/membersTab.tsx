import { DeleteDialog } from '@/components/custom';
import { ConfirmationDialog } from '@/components/custom/confirmDialog';
import Loader from '@/components/custom/loder';
import ActionDropdown from '@/components/ui/ActionDropdown';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getCurrentProjectId } from '@/utils/userUtils';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  ChevronLeft,
  ChevronRight,
  MoreHorizontalIcon,
  Trash2,
  UserPlus,
  UserRound,
  UserRoundCog,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import InviteTeamDialog from './InviteTeamDialog';

// Interface for project member
interface ProjectMember {
  _id: string;
  name: string;
  email: string;
  role: string;
  memberId: string;
  status: string;
}

// Interface for pagination
interface Pagination {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

// Interface for API response
interface GetUsersInProjectResponse {
  success: boolean;
  users: ProjectMember[];
  pagination: Pagination;
}

// Interface for ResendInvitationResponse
interface ResendInvitationResponse {
  success: boolean;
  message: string;
}

const columns = (
  setOpenDeleteModal: React.Dispatch<React.SetStateAction<boolean>>,
  setOpenRoleChangeModal: React.Dispatch<React.SetStateAction<boolean>>,
  setOpenResendModal: React.Dispatch<React.SetStateAction<boolean>>,
  setSelectedMember: React.Dispatch<React.SetStateAction<ProjectMember | null>>
): ColumnDef<ProjectMember>[] => [
  {
    accessorKey: '_id',
    header: 'Select',
    cell: () => <Checkbox />,
  },
  // {
  //   accessorKey: 'memberId',
  //   header: 'ID',
  // },
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <span>{row.original.name}</span>
        {row.original.status !== 'accepted' && (
          <Badge
            variant="outline"
            className={`text-xs ${
              row.original.status === 'accepted'
                ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                : row.original.status === 'pending'
                  ? 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100'
                  : row.original.status === 'rejected'
                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
            }`}
          >
            {row.original.status.charAt(0).toUpperCase() +
              row.original.status.slice(1)}
          </Badge>
        )}
      </div>
    ),
  },
  {
    accessorKey: 'email',
    header: 'Email',
  },
  {
    accessorKey: 'role',
    header: 'Role',
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={`w-18 justify-center ${
          row.original.status === 'pending'
            ? 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100'
            : row.original.role === 'admin'
              ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
              : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
        }`}
      >
        {row.original.role.charAt(0).toUpperCase() + row.original.role.slice(1)}
      </Badge>
    ),
  },

  {
    id: 'actions',
    header: 'Actions',

    cell: ({ row }) => (
      <ActionDropdown
        items={[
          // Only show "Resend Invitation" if status is not 'accepted'
          ...(row.original.status !== 'accepted'
            ? [
                {
                  label: 'Resend Invitation',
                  icon: <UserPlus className="text-muted-foreground" />,
                  onClick: () => {
                    setSelectedMember(row.original);
                    setOpenResendModal(true);
                  },
                },
              ]
            : []),

          ...(row.original.role.toLocaleLowerCase() !== 'admin' &&
          row.original.role.toLocaleLowerCase() !== 'member'
            ? [
                {
                  label: 'Change To Member',
                  icon: <UserRound className="text-muted-foreground" />,
                  onClick: () => {
                    setSelectedMember(row.original);
                    setOpenRoleChangeModal(true);
                  },
                },
              ]
            : []),
          ...(row.original.role.toLocaleLowerCase() === 'member'
            ? [
                {
                  label: 'Change To Admin',
                  icon: <UserRoundCog className="text-muted-foreground" />,
                  onClick: () => {
                    setSelectedMember(row.original);
                    setOpenRoleChangeModal(true);
                  },
                },
              ]
            : []),
          {
            label: 'Remove',
            icon: <Trash2 className="text-muted-foreground" />,
            onClick: () => {
              setSelectedMember(row.original);
              setOpenDeleteModal(true);
            },
          },
        ]}
        triggerIcon={<MoreHorizontalIcon />}
      />
    ),
  },
];

// Interface for project data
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

// Key for storing page size preference in localStorage
const MEMBERS_PAGE_SIZE_KEY = 'members-page-size';

// Get saved page size from localStorage or return default
const getSavedPageSize = (): number => {
  if (typeof window === 'undefined') return 10;
  const saved = localStorage.getItem(MEMBERS_PAGE_SIZE_KEY);
  return saved ? parseInt(saved, 10) : 10;
};

// Save page size to localStorage
const savePageSize = (pageSize: number): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(MEMBERS_PAGE_SIZE_KEY, pageSize.toString());
  }
};

export default function MembersTable() {
  const [data, setData] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openDeleteModal, setOpenDeleteModal] = useState<boolean>(false);
  const [openResendModal, setOpenResendModal] = useState<boolean>(false);
  const [openRoleChangeModal, setOpenRoleChangeModal] =
    useState<boolean>(false);
  const [selectedMember, setSelectedMember] = useState<ProjectMember | null>(
    null
  );
  const [isRemoving, setIsRemoving] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [projectName, setProjectName] = useState<string>('');
  const [pagination, setPagination] = useState<Pagination>({
    totalCount: 0,
    totalPages: 1,
    currentPage: 1,
    pageSize: getSavedPageSize(), // Use saved preference instead of hardcoded 10
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Fetch project data to get project name
  const getProjectData = async () => {
    try {
      const projectId = getCurrentProjectId();
      if (!projectId) {
        return;
      }

      const response = await closeApiRequest<ProjectData>({
        method: 'get',
        url: `/api/v1/projects/getProjectById/${projectId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.title) {
        setProjectName(response.title);
      }
    } catch (err) {
      console.error('Error fetching project data:', err);
    }
  };

  // Fetch project members function
  const getProjectMembers = async (page = 1, pageSize = getSavedPageSize()) => {
    try {
      setLoading(true);
      setError(null);

      const projectId = getCurrentProjectId();
      if (!projectId) {
        throw new Error('No project selected');
      }

      const response = await closeApiRequest<GetUsersInProjectResponse>({
        method: 'get',
        url: `/api/v1/projects/usersInProjectInvitation?page=${page}&limit=${pageSize}&projectId=${projectId}`,
      });

      if (response?.success) {
        setData(response.users || []);
        if (response.pagination) {
          setPagination((prev) => ({
            ...prev,
            ...response.pagination,
            currentPage: page,
            pageSize: pageSize,
            hasNextPage:
              response.pagination.currentPage < response.pagination.totalPages,
            hasPrevPage: response.pagination.currentPage > 1,
          }));
        }
      } else {
        setError('Failed to fetch project members');
        toast.error('Failed to load project members');
      }
    } catch (err) {
      console.error('Error fetching project members:', err);
      setError('Failed to fetch project members');
      toast.error('Failed to load project members');
    } finally {
      setLoading(false);
    }
  };

  const table = useReactTable({
    data,
    columns: columns(
      setOpenDeleteModal,
      setOpenRoleChangeModal,
      setOpenResendModal,
      setSelectedMember
    ),
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: Math.ceil(pagination.totalCount / pagination.pageSize),
    state: {
      pagination: {
        pageIndex: pagination.currentPage - 1, // 0-based index for the table
        pageSize: pagination.pageSize,
      },
    },
    onPaginationChange: (updater) => {
      const newPagination =
        typeof updater === 'function'
          ? updater({
              pageIndex: pagination.currentPage - 1,
              pageSize: pagination.pageSize,
            })
          : updater;

      // Calculate the new page number (1-based)
      const newPage = newPagination.pageIndex + 1;
      const newPageSize = newPagination.pageSize;

      // Only update if the page or page size actually changed
      if (
        newPage !== pagination.currentPage ||
        newPageSize !== pagination.pageSize
      ) {
        setPagination((prev) => ({
          ...prev,
          currentPage: newPage,
          pageSize: newPageSize,
        }));
      }
    },
  });

  // Update table's pagination state when it changes
  useEffect(() => {
    table.setPageIndex(pagination.currentPage - 1);
    table.setPageSize(pagination.pageSize);
  }, [pagination.currentPage, pagination.pageSize, table]);

  // Fetch project data on component mount
  useEffect(() => {
    getProjectData();
  }, []);

  // Fetch project members when pagination changes
  useEffect(() => {
    getProjectMembers(pagination.currentPage, pagination.pageSize);
  }, [pagination.currentPage, pagination.pageSize]);

  // Use pagination data from API
  // const { currentPage, totalPages, totalCount: totalItems } = pagination;

  // Handle page change
  const handlePageChange = (newPage: number) => {
    const totalPages = Math.ceil(pagination.totalCount / pagination.pageSize);
    if (
      newPage >= 1 &&
      newPage <= totalPages &&
      newPage !== pagination.currentPage
    ) {
      setPagination((prev) => ({
        ...prev,
        currentPage: newPage,
      }));
    }
  };

  // Handle rows per page change
  const handleRowsPerPageChange = (value: string) => {
    const newPageSize = parseInt(value, 10);
    if (newPageSize !== pagination.pageSize) {
      // Save the new page size preference to localStorage
      savePageSize(newPageSize);

      // Calculate the new total pages with the new page size
      const newTotalPages = Math.ceil(pagination.totalCount / newPageSize);
      // Adjust current page if it would be out of bounds with the new page size
      const newCurrentPage = Math.min(
        pagination.currentPage,
        newTotalPages || 1
      );

      setPagination((prev) => ({
        ...prev,
        pageSize: newPageSize,
        currentPage: newCurrentPage,
        totalPages: newTotalPages,
      }));
    }
  };

  const handleRemoveFromProject = async () => {
    if (!selectedMember) {
      toast.error('No member selected for removal');
      return;
    }

    // Prevent admin from being removed
    if (selectedMember.role === 'admin') {
      toast.error('Admin users cannot be removed from the project');
      setOpenDeleteModal(false);
      setSelectedMember(null);
      return;
    }

    const projectId = getCurrentProjectId();
    if (!projectId) {
      toast.error('Project ID not found');
      return;
    }

    try {
      setIsRemoving(true);

      const response = await closeApiRequest<{
        success: boolean;
        message: string;
        data: {
          userId: string;
          projectId: string;
        };
      }>({
        method: 'delete',
        url: `/api/v1/projects/removeUserFromProject`,
        data: {
          userId: selectedMember._id,
          projectId: projectId,
        },
      });

      if (response?.success) {
        toast.success(
          response.message || 'User removed from project successfully'
        );

        // Check if we need to go back a page after deletion
        const isLastItemOnPage = data.length === 1; // If this was the only item on the page
        const shouldGoToPrevPage =
          isLastItemOnPage && pagination.currentPage > 1;

        // Calculate the new current page if needed
        const newPage = shouldGoToPrevPage
          ? pagination.currentPage - 1
          : pagination.currentPage;

        // Update pagination state
        setPagination((prev) => ({
          ...prev,
          currentPage: newPage,
          totalCount: prev.totalCount - 1,
          totalPages: Math.ceil((prev.totalCount - 1) / prev.pageSize),
        }));

        // Close the modal and reset selected member
        setOpenDeleteModal(false);
        setSelectedMember(null);

        // Refresh the data for the current or previous page
        await getProjectMembers(newPage, pagination.pageSize);
      } else {
        toast.error('Failed to remove user from project');
      }
    } catch (error) {
      console.error('Error removing user from project:', error);
      toast.error('Failed to remove user from project');
    } finally {
      setIsRemoving(false);
    }
  };

  const handalMemeberRole = async () => {
    if (!selectedMember) {
      toast.error('No member selected');
      return;
    }

    try {
      setIsResending(true);
      const projectId = getCurrentProjectId();

      if (!projectId) {
        throw new Error('Project ID not found');
      }

      // Determine the new role (toggle between 'member' and 'admin')
      const newRole =
        selectedMember.role.toLowerCase() === 'admin' ? 'member' : 'admin';

      const response = await closeApiRequest<{
        success: boolean;
        message: string;
      }>({
        method: 'put',
        url: `/api/v1/projects/updateProjectUserRole`,
        data: {
          userId: selectedMember._id,
          projectId: projectId,
          role: newRole,
        },
      });

      if (response?.success) {
        toast.success(`Member role updated to ${newRole}`);
        setOpenRoleChangeModal(false);
        setSelectedMember(null);
        // Refresh the members list
        getProjectMembers(pagination.currentPage, pagination.pageSize);
      } else {
        throw new Error(response?.message || 'Failed to update member role');
      }
    } catch (error) {
      console.error('Error updating member role:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to update member role'
      );
    } finally {
      setIsResending(false);
    }
  };

  const handalResendInvitation = async () => {
    if (!selectedMember) {
      toast.error('No member selected for resending invitation');
      return;
    }

    try {
      setIsResending(true);
      const projectId = getCurrentProjectId();

      if (!projectId) {
        throw new Error('Project ID not found');
      }

      const response = await closeApiRequest<ResendInvitationResponse>({
        method: 'post',
        url: `/api/v1/projects/resendProjectInvite/${selectedMember._id}`,
        data: {
          role: selectedMember.role,
        },
        headers: {
          'Content-Type': 'application/json',
          'project-id': projectId,
        },
      });

      if (response) {
        toast.success(response.message || 'Invitation resent successfully');
        setOpenResendModal(false);
        setSelectedMember(null);
      } else {
        throw new Error('No response from server');
      }
    } catch (error: unknown) {
      console.error('Error resending invitation:', error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : error &&
              typeof error === 'object' &&
              'response' in error &&
              error.response &&
              typeof error.response === 'object' &&
              'data' in error.response &&
              error.response.data &&
              typeof error.response.data === 'object' &&
              'message' in error.response.data
            ? String(error.response.data.message)
            : 'Failed to resend invitation';
      toast.error(errorMessage);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="p-2">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Members</h2>
        <div className="flex items-center gap-2">
          <InviteTeamDialog onSuccess={getProjectMembers} />
        </div>
      </div>

      <Card className="overflow-hidden py-0">
        <div className="overflow-x-auto h-[560px]">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Loader size="small" />
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <p className="text-red-600 mb-4">{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.currentPage - 1)}
                  disabled={!pagination.hasPrevPage || loading}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="text-sm">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.currentPage + 1)}
                  disabled={!pagination.hasNextPage || loading}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 sticky top-0 z-10">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th
                        key={header.id}
                        className="p-3 text-left font-medium text-gray-500"
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="overflow-y-auto">
                {table.getRowModel().rows.length ? (
                  table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="border-t hover:bg-gray-50">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="p-3">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="h-[400px] text-center text-gray-500"
                    >
                      No members found in this project
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {!loading && !error && pagination.totalCount > 0 && (
          <div className="border-t flex items-center justify-between px-2 pt-2 pb-3">
            <div className="text-muted-foreground text-sm">
              Showing {(pagination.currentPage - 1) * pagination.pageSize + 1}{' '}
              to{' '}
              {Math.min(
                pagination.currentPage * pagination.pageSize,
                pagination.totalCount
              )}{' '}
              of {pagination.totalCount} members
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Label>Rows per page</Label>
                <Select
                  value={`${pagination.pageSize}`}
                  onValueChange={handleRowsPerPageChange}
                >
                  <SelectTrigger className="w-20">
                    <SelectValue placeholder={pagination.pageSize} />
                  </SelectTrigger>
                  <SelectContent>
                    {[10, 20, 30, 40, 50].map((pageSize) => (
                      <SelectItem key={pageSize} value={`${pageSize}`}>
                        {pageSize}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                    disabled={!pagination.hasPrevPage || loading}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="text-sm">
                    Page {pagination.currentPage} of {pagination.totalPages}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                    disabled={!pagination.hasNextPage || loading}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
      <DeleteDialog
        openDeleteModal={openDeleteModal}
        onOpenChange={setOpenDeleteModal}
        onDelete={handleRemoveFromProject}
        title="Remove from Project"
        description={`Are you sure you want to remove ${selectedMember?.name || 'this member'} from your project ${projectName ? `"${projectName}"` : ''}?`}
        isLoading={isRemoving}
        isIconVisible={true}
        confirmButtonText="Remove"
      />
      <ConfirmationDialog
        open={openRoleChangeModal}
        onOpenChange={setOpenRoleChangeModal}
        onConfirm={handalMemeberRole}
        title={`Change to ${selectedMember?.role.toLowerCase() === 'admin' ? 'Member' : 'Admin'}`}
        description={`Are you sure you want to remove ${selectedMember?.name || 'this member'} from your project ${projectName ? `"${projectName}"` : ''}?`}
        confirmButtonText="Confirm"
        cancelButtonText="Cancel"
        iconSrc="icon/user-iocn.svg"
        showIcon={true}
        // isLoading={isDeleting}
      />

      <ConfirmationDialog
        open={openResendModal}
        onOpenChange={setOpenResendModal}
        onConfirm={handalResendInvitation}
        title="Resend Invitation"
        description={`Are you sure you want to resend the invitation to ${selectedMember?.name || 'this member'}?`}
        confirmButtonText="Resend"
        cancelButtonText="Cancel"
        iconSrc="icon/user-iocn.svg"
        showIcon={true}
        isLoading={isResending}
      />
    </div>
  );
}
