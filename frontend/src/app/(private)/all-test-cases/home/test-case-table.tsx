'use client';

import { toast } from 'sonner';
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  ArrowUpFromLine,
  BotIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardListIcon,
  Download,
  DownloadIcon,
  FileSpreadsheetIcon,
  MoreVerticalIcon,
  Search,
  SquarePen,
  TagsIcon,
  Trash2,
} from 'lucide-react';
import * as React from 'react';
import * as XLSX from 'xlsx';
import { z } from 'zod';

import { DeleteDialog } from '@/components/custom/deleteDialog';
import Loader from '@/components/custom/loder';
import ActionDropdown from '@/components/ui/ActionDropdown';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { InputWithIcons } from '@/components/ui/Input-with-Icons';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { closeApiRequest } from '@/utils/api-resolver/api';
import Image from 'next/image';
import { CustomModalWithCloseButton } from './CustomModalWithCloseButton';
import EditTestCase from './EditTestCase';
import { FilterButton, FilterState, TestCaseFilter } from './test-case-filter';
import { TestCaseImportModal } from './TestCaseImportModal';
import ViewTestCaseDetails from './ViewTestCaseDetails';

// Define the API response type
interface TestCaseApiResponse {
  success: boolean;
  data: z.infer<typeof testCaseSchema>[];
  pagination?: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
  };
}

// Define custom table meta type
interface TestCaseTableMeta {
  getAllTestCases: () => void;
  handleDeleteTestCase: (testId: string) => void;
}

// Helper function to map automation status to display label
const getAutomationStatusLabel = (
  status: string | undefined | null
): string => {
  if (!status) return 'Not Automated';

  const statusMap: Record<string, string> = {
    NOT_AUTOMATED: 'Not Automated',
    IN_PROGRESS: 'In Progress',
    AUTOMATED: 'Automated',
    NEEDS_UPDATE: 'Needs Update',
    BLOCKED: 'Blocked',
    DEPRECATED: 'Deprecated',
    MANUAL_ONLY: 'Manual Only',
  };

  return statusMap[status] || status;
};

// Helper function to determine if automation status should show as "automated" (green) or "manual" (gray)
const isAutomatedStatus = (status: string | undefined | null): boolean => {
  if (!status) return false;
  return status === 'AUTOMATED' || status === 'IN_PROGRESS';
};

// Updated Schema to match API response
export const testCaseSchema = z.object({
  _id: z.string(),
  testCaseId: z.string(),
  title: z.string(),
  preCondition: z.string().optional(),
  steps: z.array(z.string()).optional(),
  expectedResult: z.array(z.string()).optional(),
  actualResult: z.array(z.string()).optional(),
  passFail: z.string().optional(),
  isAiGenerated: z.boolean().optional(),
  isAssignedToSuites: z.boolean().optional(),
  priority: z.string(),
  automationStatus: z.string(),
  testSuiteId: z
    .object({
      _id: z.string(),
      title: z.string(),
    })
    .optional(),
  owner: z
    .union([
      z.string(),
      z.object({
        _id: z.string(),
        name: z.string(),
        email: z.string().optional(),
      }),
    ])
    .optional(),
  createdBy: z
    .object({
      _id: z.string(),
      name: z.string(),
      email: z.string(),
    })
    .optional(),
  status: z.string(),
  sourceType: z.string().optional(),
  figmaUrl: z.string().optional(),
  screenshotUrl: z.string().optional(),
  figmaFrameId: z.string().optional(),
  figmaFileKey: z.string().optional(),
  tags: z.array(z.string()),
  attachments: z.array(z.any()).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

const createColumns = (
  // Direct parameters instead of object
  currentEditId: string | null,
  setCurrentEditId: (id: string | null) => void,
  handleDeleteTestCase: (testId: string) => void,
  // Add source dialog parameters
  currentSourceViewId: string | null,
  setCurrentSourceViewId: (id: string | null) => void,
  // Add view dialog parameters
  currentViewId: string | null,
  setCurrentViewId: (id: string | null) => void,
  users: Array<{ _id: string; name: string; email?: string }>
): ColumnDef<z.infer<typeof testCaseSchema>, TestCaseTableMeta>[] => [
  {
    id: 'select',
    size: 40, // Fixed width for checkbox column
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'testCaseId',
    header: 'ID',
    size: 80, // Reduced width for ID column
    cell: ({ row }) => (
      <span
        onClick={() => setCurrentViewId(row.original._id)}
        className="font-mono text-sm font-normal truncate underline decoration-transparent hover:decoration-current cursor-pointer hover:text-purple-600"
        style={{
          fontFamily:
            'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
          fontWeight: 400,
          fontSize: '0.875rem',
          lineHeight: '1.25rem',
          letterSpacing: 'normal',
        }}
      >
        {row.original.testCaseId}
      </span>
    ),
  },
  {
    accessorKey: 'title',
    header: 'Title',
    size: 240, // Adjusted width for title
    cell: ({ row }) => (
      <div className="max-w-[240px] truncate">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div
                className="flex items-center gap-2 cursor-pointer hover:text-purple-600 transition-colors"
                onClick={() => setCurrentViewId(row.original._id)}
              >
                {row.original.isAiGenerated && (
                  <Image
                    src="/icon/ai.svg"
                    width={20}
                    height={20}
                    alt="AI Generated"
                    className="flex-shrink-0"
                  />
                )}
                <span className="text-sm truncate underline decoration-transparent hover:decoration-current">
                  {row.original.title}
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">{row.original.title}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    ),
  },
  {
    accessorKey: 'testSuiteId',
    header: 'Test Suite',
    size: 120, // Reduced width for test suite
    cell: ({ row }) => {
      const suiteName = row.original.testSuiteId?.title || 'Unassigned';
      return (
        <div className="flex items-center gap-2 max-w-[100px]">
          <span className="truncate" title={suiteName}>
            {suiteName}
          </span>
        </div>
      );
    },
  },
  // {
  //   accessorKey: 'priority',
  //   header: 'Priority',
  //   cell: ({ row }) => {
  //     // Convert priority to title case for display
  //     const priority = row.original.priority ?
  //       row.original.priority.charAt(0).toUpperCase() + row.original.priority.slice(1).toLowerCase() :
  //       'Low';

  //     // Map to existing color scheme
  //     const mappedPriority = priority === 'Medium' ? 'Medium' :
  //                           priority === 'High' ? 'High' : 'Low';

  //     const { border, bg, text } =
  //       priorityColorMap[mappedPriority] || priorityColorMap.Low;

  //     return (
  //       <Badge variant="outline" className={`${border} ${bg} ${text}`}>
  //         {priority}
  //       </Badge>
  //     );
  //   },
  // },
  {
    accessorKey: 'status',
    header: 'Status',
    size: 90, // Reduced width for status
    cell: ({ row }) => {
      // Convert status to title case for display
      const status = row.original.status
        ? row.original.status.charAt(0).toUpperCase() +
          row.original.status.slice(1).toLowerCase()
        : 'Pending';

      // Status color mapping
      const getStatusColors = (status: string) => {
        const statusLower = status.toLowerCase();
        switch (statusLower) {
          case 'active':
          case 'passed':
          case 'completed':
          case 'success':
            return 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100';
          case 'pending':
          case 'in progress':
          case 'running':
            return 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100';
          case 'failed':
          case 'error':
          case 'blocked':
            return 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100';
          case 'draft':
          case 'new':
          case 'created':
            return 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100';
          case 'inactive':
          case 'disabled':
          case 'archived':
            return 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100';
          default:
            return 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100';
        }
      };

      const colorClasses = getStatusColors(status);

      return (
        <Badge
          variant="outline"
          className={`${colorClasses} text-xs px-2 py-0.5`}
        >
          {status}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'createdBy',
    header: 'Owner',
    size: 120, // Reduced width for owner
    cell: ({ row }) => {
      // Backend populates createdBy with { _id, name, email }
      const createdBy = row.original.createdBy;
      let ownerName = 'N/A';
      if (
        typeof createdBy === 'object' &&
        createdBy !== null &&
        'name' in createdBy
      ) {
        ownerName = (createdBy as { name: string }).name;
      } else if (typeof createdBy === 'string') {
        const foundUser = users.find((u) => u._id === createdBy);
        ownerName = foundUser ? foundUser.name : 'Unknown';
      }
      return (
        <div className="flex items-center gap-2 text-sm">
          <span className="truncate" title={ownerName}>
            {ownerName}
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: 'automationStatus',
    header: 'Automation',
    size: 140, // Increased width to accommodate longer labels like "Not Automated", "Manual Only"
    cell: ({ row }) => {
      const status = row.original.automationStatus;
      const displayLabel = getAutomationStatusLabel(status);
      const isAutomated = isAutomatedStatus(status);

      return (
        <Badge
          variant="outline"
          className={`whitespace-nowrap ${
            isAutomated
              ? 'bg-green-50 text-green-700'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          <BotIcon className="mr-2 size-4 flex-shrink-0" />
          {displayLabel}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'sourceType',
    header: 'Source',
    size: 130, // Consistent spacing with Automation column
    cell: ({ row }) => {
      const sourceType = row.original.sourceType;

      // Define icon and text mapping based on sourceType
      const getSourceData = () => {
        switch (sourceType) {
          case 'figma':
            return {
              src: '/icon/figma-icon.svg',
              alt: 'Figma',
              text: 'Figma',
            };
          case 'jira':
            return {
              src: '/icon/jira-icon.svg',
              alt: 'Jira',
              text: 'Jira',
            };
          case 'screenshot':
            return {
              src: '/icon/capture-icon.svg',
              alt: 'Screenshot',
              text: 'Screenshot',
            };
          case 'text':
            return {
              src: '/icon/create-icon.svg',
              alt: 'Text',
              text: 'Text',
            };
          case 'xlsx':
          case 'xls':
            return {
              src: '/icon/excel-icon.svg',
              alt: 'Excel',
              text: 'Excel',
            };
          case 'csv':
            return {
              src: '/icon/csv-icon.svg',
              alt: 'CSV',
              text: 'CSV',
            };
          case 'text':
            return {
              src: '/icon/page.svg',
              alt: 'Text',
              text: 'Text',
            };
          default:
            return {
              src: '/icon/create-icon.svg',
              alt: 'Source',
              text: 'Manual',
            };
        }
      };

      const sourceData = getSourceData();

      const hasViewableSource =
        row.original.screenshotUrl || row.original.figmaUrl;

      return (
        <Button
          variant="outline"
          size="sm"
          className="h-6 px-2 bg-gray-50 hover:bg-gray-100 border-gray-200 text-xs cursor-pointer"
          onClick={() =>
            hasViewableSource && setCurrentSourceViewId(row.original._id)
          }
          disabled={!hasViewableSource}
        >
          <span className="font-medium text-gray-700 mr-1.5">
            {sourceData.text}
          </span>
          <Image
            src={sourceData.src}
            height={12}
            width={12}
            alt={sourceData.alt}
            title={sourceData.alt}
            className="flex-shrink-0"
          />
        </Button>
      );
    },
  },
  {
    accessorKey: 'tags',
    header: 'Tags',
    size: 100, // Fixed width for tags
    cell: ({ row }) => (
      <div className="flex flex-wrap gap-2 max-w-[90px] overflow-hidden">
        {row.original.tags && row.original.tags.length > 0 ? (
          row.original.tags.slice(0, 1).map((tag) => (
            <Badge
              key={tag}
              variant="outline"
              className="bg-gray-100 text-gray-700 truncate max-w-full"
              title={tag}
            >
              <TagsIcon className="mr-2 size-4 flex-shrink-0" />
              <span className="truncate">{tag}</span>
            </Badge>
          ))
        ) : (
          <span className="text-sm text-gray-500">No tags</span>
        )}
        {row.original.tags && row.original.tags.length > 1 && (
          <Badge variant="outline" className="bg-gray-100 text-gray-700">
            +{row.original.tags.length - 1}
          </Badge>
        )}
      </div>
    ),
  },
  {
    id: 'actions',
    size: 40, // Reduced width for actions
    cell: ({ row, table }) => {
      const testCaseId = row.original._id;
      console.log('Current Edit Id:', row.original);

      // Get getAllTestCases and handleDeleteTestCase from meta with proper typing
      const { getAllTestCases } = table.options.meta as TestCaseTableMeta;

      // Check if this row is being edited - using the parameters passed directly to createColumns
      const isEditDialogOpen = currentEditId === testCaseId;

      // Debug logging for edit dialog state
      if (isEditDialogOpen) {
        console.log(
          '[TestCaseTable] Edit dialog should be open for:',
          testCaseId
        );
      }

      // Check if this row's source is being viewed
      const isSourceViewDialogOpen = currentSourceViewId === testCaseId;

      // Check if this row's details are being viewed
      const isViewDialogOpen = currentViewId === testCaseId;

      // Handle dialog close with refresh
      const handleEditClose = () => {
        setCurrentEditId(null);
        // Refresh the test cases list after editing
        getAllTestCases();
      };

      // Handle source view dialog close
      const handleSourceViewClose = () => {
        setCurrentSourceViewId(null);
      };

      // Handle view dialog close
      const handleViewClose = () => {
        setCurrentViewId(null);
      };

      const rowMenuItems = [
        // {
        //   label: 'Run Test Case',
        //   icon: <Zap className="text-muted-foreground" />,
        //   onClick: () => console.log('Run Test Case', testCaseId),
        // },
        {
          label: 'Edit Test Case',
          icon: <SquarePen className="text-muted-foreground" />,
          onClick: () => {
            console.log('Edit button clicked for test case:', testCaseId);
            console.log('Current edit ID before:', currentEditId);
            setCurrentEditId(testCaseId);
            console.log('Edit ID set to:', testCaseId);
          },
        },
        {
          label: 'Delete',
          icon: <Trash2 className="text-muted-foreground" />,
          onClick: () => handleDeleteTestCase(testCaseId),
        },
      ];

      return (
        <>
          <ActionDropdown
            items={rowMenuItems}
            triggerIcon={<MoreVerticalIcon />}
          />

          <CustomModalWithCloseButton
            isOpen={isEditDialogOpen}
            onClose={handleEditClose}
            width="w-[80vw]"
            height="h-[90vh]"
            showHeader={false}
          >
            <EditTestCase testCaseId={testCaseId} onClose={handleEditClose} />
          </CustomModalWithCloseButton>

          {/* Source View Dialog */}
          <CustomModalWithCloseButton
            isOpen={isSourceViewDialogOpen}
            onClose={handleSourceViewClose}
            width="w-[95vw] max-w-7xl"
            height="h-[95vh]"
            showHeader={true}
            title={
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200">
                  <Image
                    src={
                      row.original.sourceType === 'figma'
                        ? '/icon/figma-icon.svg'
                        : '/icon/capture-icon.svg'
                    }
                    width={20}
                    height={20}
                    alt={
                      row.original.sourceType === 'figma'
                        ? 'Figma'
                        : 'Screenshot'
                    }
                  />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {row.original.sourceType === 'figma'
                      ? 'Figma Design'
                      : 'Screenshot Preview'}
                  </h2>
                  <p className="text-sm text-gray-500">{row.original.title}</p>
                </div>
              </div>
            }
          >
            <div className="h-full bg-black/5 backdrop-blur-sm">
              {row.original.sourceType === 'figma' && row.original.figmaUrl ? (
                <iframe
                  src={row.original.figmaUrl}
                  className="w-full h-full border-0"
                  title="Figma Design"
                  allowFullScreen
                  loading="lazy"
                />
              ) : row.original.sourceType === 'screenshot' &&
                row.original.screenshotUrl ? (
                <div className="w-full h-full relative">
                  {/* Loading state */}
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-gray-50/80 backdrop-blur-sm z-10"
                    id={`loader-${row.original._id}`}
                  >
                    <div className="flex flex-col items-center gap-3">
                      <Loader size="small" />
                      <p className="text-sm text-gray-500 font-medium">
                        Loading image...
                      </p>
                    </div>
                  </div>

                  <Image
                    src={row.original.screenshotUrl}
                    alt="Test Case Screenshot"
                    fill
                    className="object-contain"
                    sizes="100vw"
                    priority
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const loader = document.getElementById(
                        `loader-${row.original._id}`
                      );
                      if (loader) loader.style.display = 'none';
                      const parent = target.parentElement;
                      if (parent) {
                        parent.innerHTML = `
                          <div class="flex flex-col items-center justify-center h-full text-gray-400">
                            <svg class="w-20 h-20 mb-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                            </svg>
                            <h3 class="text-xl font-medium text-gray-500 mb-2">Image not available</h3>
                            <p class="text-sm text-gray-400">Failed to load the screenshot</p>
                          </div>
                        `;
                      }
                    }}
                    onLoad={(e) => {
                      const img = e.target as HTMLImageElement;
                      const loader = document.getElementById(
                        `loader-${row.original._id}`
                      );

                      // Hide loader with fade out
                      if (loader) {
                        loader.style.transition = 'opacity 0.3s ease';
                        loader.style.opacity = '0';
                        setTimeout(() => {
                          loader.style.display = 'none';
                        }, 300);
                      }

                      // Show image with fade in
                      img.style.opacity = '0';
                      img.style.transition =
                        'opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
                      setTimeout(() => {
                        img.style.opacity = '1';
                      }, 100);
                    }}
                  />
                </div>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <div className="mb-6">
                      <ClipboardListIcon className="w-24 h-24 text-gray-300 mx-auto" />
                    </div>
                    <h3 className="text-2xl font-light text-gray-500 mb-3">
                      No source available
                    </h3>
                    <p className="text-gray-400 text-lg">
                      This test case doesn&rsquo;t have a source to display
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CustomModalWithCloseButton>

          {/* View Test Case Details Dialog */}
          <CustomModalWithCloseButton
            isOpen={isViewDialogOpen}
            onClose={handleViewClose}
            width="w-[95vw] max-w-7xl"
            height="h-[95vh]"
            showHeader={false}
          >
            <ViewTestCaseDetails
              testCaseId={testCaseId}
              // onClose={handleViewClose}
            />
          </CustomModalWithCloseButton>
        </>
      );
    },
  },
];

interface TestCaseTableProps {
  data?: z.infer<typeof testCaseSchema>[];
  onRefresh?: (refreshFn: () => void) => void;
  initialEditId?: string | null;
  onEditClose?: () => void;
  filterByIds?: string[];
  // Add onTestCaseDeleted callback to refresh test suite data
  onTestCaseDeleted?: (testSuiteId: string) => Promise<void>;
}

export function TestCaseTable({
  data: initialData = [],
  onRefresh,
  initialEditId = null,
  filterByIds,
  onTestCaseDeleted,
}: TestCaseTableProps) {
  const [data, setData] =
    React.useState<z.infer<typeof testCaseSchema>[]>(initialData);
  const [rowSelection, setRowSelection] = React.useState({});
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  });
  const [totalItems, setTotalItems] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = React.useState('');

  // Filter state
  const [isFilterOpen, setIsFilterOpen] = React.useState(false);
  const [filters, setFilters] = React.useState<FilterState>({
    assignedToId: 'all',
    priority: 'all',
    typeOfTestCase: 'all',
    status: 'all',
    createdWithin: 'all',
    testSuiteId: 'all',
  });

  // Track if filters are applied
  const hasActiveFilters = Object.values(filters).some(
    (value) => value !== 'all'
  );

  // Options for select inputs
  const [testSuites, setTestSuites] = React.useState<
    { _id: string; title: string }[]
  >([]);

  // Use the project members hook to get users data
  const {
    data: users,
    // loading: usersLoading,
    error: usersError,
  } = useProjectMembers(true);

  // Handle users loading error
  React.useEffect(() => {
    if (usersError) {
      console.error('Error loading project members:', usersError);
    }
  }, [usersError]);

  // Edit dialog state
  const [currentEditId, setCurrentEditId] = React.useState<string | null>(
    initialEditId
  );

  // Update currentEditId when initialEditId changes
  React.useEffect(() => {
    setCurrentEditId(initialEditId);
  }, [initialEditId]);

  // Debug: Log when currentEditId changes
  React.useEffect(() => {
    console.log('[TestCaseTable] currentEditId changed to:', currentEditId);
  }, [currentEditId]);

  // Handle edit close
  // const handleEditClose = useCallback(() => {
  //   setCurrentEditId(null);
  //   if (onEditClose) {
  //     onEditClose();
  //   }
  // }, [onEditClose]);

  // Source view dialog state
  const [currentSourceViewId, setCurrentSourceViewId] = React.useState<
    string | null
  >(null);

  // View dialog state
  const [currentViewId, setCurrentViewId] = React.useState<string | null>(null);

  // Delete dialog state
  const [confirmDeleteModal, setConfirmDeleteModal] = React.useState(false);
  const [testCaseToDelete, setTestCaseToDelete] = React.useState<string | null>(
    null
  );
  const [deletingTestCase, setDeletingTestCase] = React.useState(false);

  // Export Modal States
  const [showExportModal, setShowExportModal] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const [exportSuccess, setExportSuccess] = React.useState(false);

  // Import Modal States
  const [showImportModal, setShowImportModal] = React.useState(false);

  // Function to fetch all test cases
  const getAllTestCases = React.useCallback(
    async (page = 1, limit = 12, search = '') => {
      try {
        setIsLoading(true);

        // When filtering by specific IDs, fetch a large number to ensure we get all matching test cases
        const effectiveLimit =
          filterByIds && filterByIds.length > 0 ? 1000 : limit;
        const effectivePage = filterByIds && filterByIds.length > 0 ? 1 : page;

        // Build the URL with search parameter and filters
        let url = `/api/v1/testCases/getTestCase?page=${effectivePage}&limit=${effectiveLimit}`;

        // Add search parameter if provided
        if (search) {
          url += `&search=${encodeURIComponent(search)}`;
        }

        // Add filter parameters if they exist and are not 'all'
        if (filters.assignedToId && filters.assignedToId !== 'all') {
          url += `&assignedToId=${encodeURIComponent(filters.assignedToId)}`;
        }

        if (filters.priority && filters.priority !== 'all') {
          url += `&priority=${encodeURIComponent(filters.priority)}`;
        }

        if (filters.typeOfTestCase && filters.typeOfTestCase !== 'all') {
          url += `&typeOfTestCase=${encodeURIComponent(filters.typeOfTestCase)}`;
        }

        if (filters.status && filters.status !== 'all') {
          url += `&status=${encodeURIComponent(filters.status)}`;
        }

        if (filters.createdWithin && filters.createdWithin !== 'all') {
          url += `&createdWithin=${encodeURIComponent(filters.createdWithin)}`;
        }

        if (filters.testSuiteId && filters.testSuiteId !== 'all') {
          url += `&testSuiteId=${encodeURIComponent(filters.testSuiteId)}`;
        }

        const response = await closeApiRequest<TestCaseApiResponse>({
          method: 'get',
          url,
          headers: { 'Content-Type': 'application/json' },
        });

        console.log('API response:', response);

        if (response && response.success && response.data) {
          let testCases = response.data;

          // Filter by IDs if filterByIds is provided
          if (filterByIds && filterByIds.length > 0) {
            console.log('Filtering test cases by IDs:', filterByIds);
            console.log('Total test cases before filter:', testCases.length);
            testCases = testCases.filter((tc) => filterByIds.includes(tc._id));
            console.log('Test cases after filter:', testCases.length);
            console.log(
              'Filtered test case IDs:',
              testCases.map((tc) => tc._id)
            );
          }

          setData(testCases);

          // Update pagination info if available
          if (response.pagination) {
            setTotalItems(
              filterByIds
                ? testCases.length
                : response.pagination.totalItems || 0
            );
            setTotalPages(
              filterByIds ? 1 : response.pagination.totalPages || 0
            );
            setCurrentPage(response.pagination.currentPage || 1);
          }
        } else {
          setData([]);
        }
      } catch (error) {
        console.error('Error fetching test cases:', error);
      } finally {
        setIsLoading(false);
      }
    },
    [filters, filterByIds]
  );

  // Handle import completion - refresh the table data
  const handleImportComplete = React.useCallback(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    (importedCount: number) => {
      // Refresh the data after import
      getAllTestCases(currentPage, pagination.pageSize, debouncedSearchTerm);
      // setShowImportModal(false);
    },
    [currentPage, pagination.pageSize, debouncedSearchTerm, getAllTestCases]
  );

  // Actual delete function
  const executeDeleteTestCase = React.useCallback(async () => {
    if (!testCaseToDelete) return;

    try {
      setDeletingTestCase(true);

      // First, get the test case details to find the test suite ID
      const testCase = data.find((tc) => tc._id === testCaseToDelete);
      // Handle case where testSuiteId could be either a string or { title: string; _id: string }
      const testSuiteId = testCase?.testSuiteId;
      const testSuiteIdString =
        typeof testSuiteId === 'string' ? testSuiteId : testSuiteId?._id;

      // Make API call to delete the test case
      interface DeleteTestCaseResponse {
        success: boolean;
        message: string;
        data?: {
          totalItems: number;
          totalPages: number;
          currentPage: number;
          testSuiteId?: string | { _id: string; title: string };
        };
      }

      const response = await closeApiRequest<DeleteTestCaseResponse>({
        method: 'delete',
        url: `/api/v1/testCases/deleteTestCase/${testCaseToDelete}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response && response.message) {
        // Get current page and total items before update
        const currentItemsOnPage = data.length;
        const currentPage = (pagination?.pageIndex || 0) + 1;
        const pageSize = pagination?.pageSize || 10;

        // If this was the last item on the page and not the first page, go to previous page
        if (currentItemsOnPage === 1 && currentPage > 1) {
          const newPage = currentPage - 1;
          setCurrentPage(newPage);
          await getAllTestCases(newPage, pageSize, debouncedSearchTerm);
        } else {
          // Otherwise, just refresh the current page to get updated data
          await getAllTestCases(currentPage, pageSize, debouncedSearchTerm);
        }

        // If we have a testSuiteId, call the onTestCaseDeleted callback
        if (testSuiteIdString && onTestCaseDeleted) {
          await onTestCaseDeleted(testSuiteIdString);
        } else if (response.data?.testSuiteId && onTestCaseDeleted) {
          // Fallback to the testSuiteId from the response if available
          const responseTestSuiteId =
            typeof response.data.testSuiteId === 'string'
              ? response.data.testSuiteId
              : response.data.testSuiteId?._id;
          if (responseTestSuiteId) {
            await onTestCaseDeleted(responseTestSuiteId);
          }
        }

        // Close the delete modal
        setConfirmDeleteModal(false);
        setTestCaseToDelete(null);

        // Show success message
        toast.success('Test case deleted successfully');
      } else {
        console.error('Failed to delete test case:', response);
        toast.error('Failed to delete test case');
      }
    } catch (error) {
      console.error('Error deleting test case:', error);
      toast.error('An error occurred while deleting the test case');
    } finally {
      setDeletingTestCase(false);
    }
  }, [
    testCaseToDelete,
    data,
    debouncedSearchTerm,
    getAllTestCases,
    pagination,
    onTestCaseDeleted,
  ]);

  // Function to handle canceling the delete action
  const handleCancelDelete = React.useCallback(() => {
    setConfirmDeleteModal(false);
    setTestCaseToDelete(null);
  }, []);

  // Wrapper function for the delete action (to be passed to the table)
  const handalDeletTestCase = React.useCallback(
    (testId: string) => {
      setTestCaseToDelete(testId);
      setConfirmDeleteModal(true);
    },
    [setConfirmDeleteModal, setTestCaseToDelete]
  );

  // Create columns with edit state, source view state, view state, and delete handler
  const columns = React.useMemo(
    () =>
      createColumns(
        currentEditId,
        setCurrentEditId,
        handalDeletTestCase,
        currentSourceViewId,
        setCurrentSourceViewId,
        currentViewId,
        setCurrentViewId,
        users || []
      ),
    [
      currentEditId,
      setCurrentEditId,
      handalDeletTestCase,
      currentSourceViewId,
      setCurrentSourceViewId,
      currentViewId,
      setCurrentViewId,
      users,
    ]
  );

  const table = useReactTable<z.infer<typeof testCaseSchema>>({
    meta: {
      getAllTestCases: () =>
        getAllTestCases(currentPage, pagination.pageSize, debouncedSearchTerm),
      handleDeleteTestCase: handalDeletTestCase,
    } as TestCaseTableMeta,
    data,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    getRowId: (row) => row?._id,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: (updater) => {
      const newPagination =
        typeof updater === 'function' ? updater(pagination) : updater;
      setPagination(newPagination);
      // When page size changes, reset to first page
      if (newPagination.pageSize !== pagination.pageSize) {
        setCurrentPage(1);
        getAllTestCases(1, newPagination.pageSize, debouncedSearchTerm);
      } else if (newPagination.pageIndex !== pagination.pageIndex) {
        // When page index changes, fetch data for that page
        const newPageNumber = newPagination.pageIndex + 1;
        setCurrentPage(newPageNumber);
        getAllTestCases(
          newPageNumber,
          newPagination.pageSize,
          debouncedSearchTerm
        );
      }
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    manualPagination: true,
    pageCount: totalPages,
  });

  // Debounce search term to avoid too many API calls
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500); // 500ms delay

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch data when debounced search term changes
  React.useEffect(() => {
    // Reset to first page when search term changes
    setCurrentPage(1);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    getAllTestCases(1, pagination.pageSize, debouncedSearchTerm);
  }, [
    debouncedSearchTerm,
    pagination.pageSize,
    getAllTestCases,
    setCurrentPage,
    setPagination,
  ]);

  // Fetch test suites and users data from API
  React.useEffect(() => {
    const fetchTestSuitesAndUsers = async () => {
      try {
        // Fetch test suites
        const testSuitesResponse = await closeApiRequest<{
          success: boolean;
          data: Array<{
            testSuiteId: string;
            projectId: string;
            name: string;
          }>;
        }>({
          method: 'get',
          url: '/api/v1/testSuits/getAllTestSuitesForProject',
        });

        if (
          testSuitesResponse &&
          testSuitesResponse.success &&
          testSuitesResponse.data
        ) {
          // Map the API response to the expected format
          const mappedTestSuites = testSuitesResponse.data.map((suite) => ({
            _id: suite.testSuiteId,
            title: suite.name,
          }));
          setTestSuites(mappedTestSuites);
        } else {
          console.error('Failed to fetch test suites:', testSuitesResponse);
          setTestSuites([]);
        }
      } catch (error) {
        console.error('Error fetching test suites:', error);
        setTestSuites([]);
      }
    };

    fetchTestSuitesAndUsers();
  }, [setTestSuites]);

  // Apply filters and refresh data
  const applyFilters = React.useCallback(() => {
    const page = 1; // Reset to first page when applying filters
    setCurrentPage(page);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    getAllTestCases(page, pagination.pageSize, debouncedSearchTerm);
    setIsFilterOpen(false);
  }, [
    getAllTestCases,
    pagination.pageSize,
    debouncedSearchTerm,
    setCurrentPage,
    setPagination,
  ]);

  // Reset all filters
  const resetFilters = React.useCallback(() => {
    // Reset filter state
    setFilters({
      assignedToId: 'all',
      priority: 'all',
      typeOfTestCase: 'all',
      status: 'all',
      createdWithin: 'all',
      testSuiteId: 'all',
    });

    // Close the filter panel
    setIsFilterOpen(false);

    // Make a clean API call without any filter parameters
    setIsLoading(true);

    // Use a clean URL without filter parameters
    const cleanUrl = `/api/v1/testCases/getTestCase?page=1&limit=${pagination.pageSize}`;

    closeApiRequest<TestCaseApiResponse>({
      method: 'get',
      url: cleanUrl,
      headers: { 'Content-Type': 'application/json' },
    })
      .then((response) => {
        if (response?.success && response.data) {
          setData(response.data);

          // Update pagination info if available
          if (response.pagination) {
            setTotalItems(response.pagination.totalItems || 0);
            setTotalPages(response.pagination.totalPages || 0);
            setCurrentPage(1);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
          }
        } else {
          console.log('Error in response:', response?.data);
          setData(response?.data || []);
        }
      })
      .catch((error) => {
        console.error('Error fetching test cases:', error);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [
    pagination.pageSize,
    setData,
    setTotalItems,
    setTotalPages,
    setCurrentPage,
    setPagination,
    setIsLoading,
    setIsFilterOpen,
    setFilters,
  ]);

  // Excel Export Function
  const exportToExcel = React.useCallback(async () => {
    try {
      setIsExporting(true);
      setExportSuccess(false);

      // Add a small delay to show loading state
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Check if any test case has Figma source type
      const hasFigmaTestCases = data.some(
        (testCase) => testCase.sourceType === 'figma'
      );
      // Check if any test case has Screenshot source type
      const hasScreenshotTestCases = data.some(
        (testCase) => testCase.sourceType === 'screenshot'
      );

      // Prepare data for Excel export
      const exportData = data.map((testCase, index) => ({
        'S.No': index + 1,
        'Test Case ID': testCase.testCaseId || '',
        Title: testCase.title || '',
        'Test Suite': testCase.testSuiteId?.title || 'Unassigned',
        Status: testCase.status || '',
        Priority: testCase.priority || '',
        Owner: testCase.createdBy?.name || 'N/A',
        'Automation Status': getAutomationStatusLabel(
          testCase.automationStatus
        ),
        'Source Type': testCase.sourceType
          ? testCase.sourceType.charAt(0).toUpperCase() +
            testCase.sourceType.slice(1)
          : 'Manual',
        Tags:
          testCase.tags && testCase.tags.length > 0
            ? testCase.tags.join(', ')
            : 'No tags',
        'Pre-Condition': testCase.preCondition || '',
        Steps:
          testCase.steps && testCase.steps.length > 0
            ? testCase.steps.join('\n')
            : '',
        'Expected Result':
          testCase.expectedResult && testCase.expectedResult.length > 0
            ? testCase.expectedResult.join('\n')
            : '',
        'Actual Result':
          testCase.actualResult && testCase.actualResult.length > 0
            ? testCase.actualResult.join('\n')
            : '',
        'Pass/Fail': testCase.passFail || '',
        'AI Generated': testCase.isAiGenerated ? 'Yes' : 'No',
        'Assigned to Suites': testCase.isAssignedToSuites ? 'Yes' : 'No',
        'Figma URL': testCase.figmaUrl || '',
        'Screenshot URL': testCase.screenshotUrl || '',
        'Created Date': testCase.createdAt
          ? new Date(testCase.createdAt).toLocaleDateString()
          : '',
        'Updated Date': testCase.updatedAt
          ? new Date(testCase.updatedAt).toLocaleDateString()
          : '',
      }));

      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(exportData);

      // Set column widths for better readability
      const colWidths = [
        { wch: 6 }, // S.No
        { wch: 15 }, // Test Case ID
        { wch: 30 }, // Title
        { wch: 20 }, // Test Suite
        { wch: 12 }, // Status
        { wch: 12 }, // Priority
        { wch: 15 }, // Owner
        { wch: 15 }, // Automation Status
        { wch: 12 }, // Source Type
        { wch: 25 }, // Tags
        { wch: 30 }, // Pre-Condition
        { wch: 40 }, // Steps
        { wch: 40 }, // Expected Result
        { wch: 40 }, // Actual Result
        { wch: 12 }, // Pass/Fail
        { wch: 12 }, // AI Generated
        { wch: 15 }, // Assigned to Suites
      ];

      // Only add Figma URL column width if there are Figma test cases
      if (hasFigmaTestCases) {
        colWidths.push({ wch: 30 }); // Figma URL
      }

      // Only add Screenshot URL column width if there are Screenshot test cases
      if (hasScreenshotTestCases) {
        colWidths.push({ wch: 30 }); // Screenshot URL
      }

      colWidths.push(
        { wch: 15 }, // Created Date
        { wch: 15 } // Updated Date
      );

      ws['!cols'] = colWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, 'Test Cases');

      // Generate filename with current date
      const currentDate = new Date();
      const dateString = currentDate.toISOString().split('T')[0]; // YYYY-MM-DD format
      const fileName = `TestCases_Export_${dateString}.xlsx`;

      // Save the file
      XLSX.writeFile(wb, fileName);

      setExportSuccess(true);
      console.log(`Excel file exported successfully: ${fileName}`);

      // Auto close modal after success
      setTimeout(() => {
        setShowExportModal(false);
        setExportSuccess(false);
      }, 2000);
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      setExportSuccess(false);
      alert('Failed to export data to Excel. Please try again.');
    } finally {
      setIsExporting(false);
    }
  }, [data]);

  // Handle export modal open
  const handleExportClick = () => {
    setShowExportModal(true);
  };

  // Handle export modal close
  const handleExportModalClose = () => {
    if (!isExporting) {
      setShowExportModal(false);
      setExportSuccess(false);
    }
  };

  // Create a stable refresh function that always uses current state
  const refresh = React.useCallback(() => {
    // Reset to first page and refresh to show new test case
    setCurrentPage(1);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));

    // Always refresh with first page to show new test case
    getAllTestCases(1, pagination.pageSize, debouncedSearchTerm);
  }, [
    getAllTestCases,
    pagination.pageSize,
    debouncedSearchTerm,
    setCurrentPage,
    setPagination,
  ]);

  // Expose refresh function to parent component
  React.useEffect(() => {
    if (onRefresh) {
      onRefresh(refresh);
    }
  }, [onRefresh, refresh]);

  // Initial data load
  React.useEffect(() => {
    getAllTestCases(currentPage, pagination.pageSize, debouncedSearchTerm);
  }, [currentPage, pagination.pageSize, debouncedSearchTerm, getAllTestCases]);

  return (
    <div className="space-y-4 pt-4">
      {/* Filter Component */}
      <TestCaseFilter
        isOpen={isFilterOpen}
        onOpenChange={setIsFilterOpen}
        filters={filters}
        setFilters={setFilters}
        onApplyFilters={applyFilters}
        onResetFilters={resetFilters}
        testSuites={testSuites}
        users={users || []}
      />

      {/* Active Filters Display - Removed */}

      <div className="flex w-full items-center gap-2.5 px-4">
        <div className="flex-grow">
          <InputWithIcons
            className="h-10 w-full bg-white"
            placeholder="Search Test case by title/ID"
            leftIcon={<Search className="h-4 w-4 text-gray-400" />}
            rightIcon={
              searchTerm ? (
                <button
                  onClick={() => setSearchTerm('')}
                  className="rounded-full p-1 hover:bg-gray-100"
                  aria-label="Clear search"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              ) : null
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex flex-shrink-0 gap-2">
          <Button
            variant="outline"
            className="h-10 text-sm px-3 focus-visible:border-[#7F56D9] focus-visible:ring-[1px] focus-visible:ring-[#7F56D9]/50"
            onClick={handleExportClick}
            disabled={!data || data.length === 0}
          >
            <span className="hidden sm:inline ml-2">Export</span>
            <Image
              src="/icon/export-icon.svg"
              width={16}
              height={16}
              alt="export"
              className="flex-shrink-0"
            />
            {/* <ArrowUpToLine style={{ width: 18, height: 18 }} /> */}
          </Button>
          <Button
            onClick={() => setShowImportModal(true)}
            variant="outline"
            className="h-10 text-sm px-3 focus-visible:border-[#7F56D9] focus-visible:ring-[1px] focus-visible:ring-[#7F56D9]/50"
          >
            <span className="hidden sm:inline ml-2">Import</span>
            <Download style={{ width: 18, height: 18 }} />
          </Button>
          <FilterButton
            onClick={() => setIsFilterOpen(true)}
            hasFilters={hasActiveFilters}
          />
        </div>
      </div>
      <div className="mx-4 rounded-md border">
        {/* Table container with responsive height that fits any screen */}
        <div className="w-full rounded-md">
          <div className="h-[calc(100vh-240px)] min-h-[400px] max-h-[800px] overflow-y-auto relative">
            <Table className="w-full table-fixed">
              <TableHeader className="sticky top-0 z-10 bg-white">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className="bg-[#FAFAFA] py-1 text-sm"
                        style={{ width: header.getSize() }}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  // Loading state - centered both horizontally and vertically
                  <TableRow className="relative h-[400px]">
                    <TableCell colSpan={columns.length} className="h-full p-0">
                      <div className="flex h-full w-full items-center justify-center">
                        <Loader size="small" />
                      </div>
                    </TableCell>
                  </TableRow>
                ) : table.getRowModel().rows.length ? (
                  // Data rows
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className="py-2 bg-white"
                          style={{ width: cell.column.getSize() }}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  // No results
                  <TableRow className="relative h-[550px]">
                    <TableCell colSpan={columns.length} className="h-full p-0">
                      <div className="flex h-full w-full flex-col items-center justify-center gap-4">
                        <div className="rounded-full bg-gray-100 p-6">
                          <ClipboardListIcon className="h-6 w-6 text-gray-400" />
                        </div>
                        <p className="text-lg font-medium text-gray-700">
                          No test cases found
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
        {/* Pagination Controls */}
        <div className="flex items-center justify-between rounded-b-md bg-white px-4 py-3 shadow-sm">
          <div className="text-muted-foreground text-sm">
            {table.getFilteredSelectedRowModel().rows.length} of {totalItems}{' '}
            total items
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Label>Rows per page</Label>
              <Select
                value={`${table.getState().pagination.pageSize}`}
                onValueChange={(value) => table.setPageSize(Number(value))}
              >
                <SelectTrigger className="w-20">
                  <SelectValue
                    placeholder={table.getState().pagination.pageSize}
                  />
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
              <span className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage() || isLoading}
                >
                  <ChevronLeftIcon />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage() || isLoading}
                >
                  <ChevronRightIcon />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Delete Dialog */}
      <DeleteDialog
        openDeleteModal={confirmDeleteModal}
        onOpenChange={handleCancelDelete}
        onDelete={executeDeleteTestCase}
        title="Confirm Deletion"
        description="Are you sure you want to delete this test case? This action cannot be undone"
        isLoading={deletingTestCase}
      />

      {/* Export Modal */}
      <CustomModalWithCloseButton
        isOpen={showExportModal}
        onClose={handleExportModalClose}
        title=""
        width="max-w-xl"
      >
        <div className="flex flex-col max-h-[80vh]">
          {!exportSuccess ? (
            <>
              {/* Header Section */}
              <div className="p-4 pb-2">
                <div className="flex items-center gap-3 mb-2">
                  <FileSpreadsheetIcon className="w-5 h-5 text-green-600" />
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      Export Test Cases
                    </h3>
                    <p className="text-xs text-gray-500">
                      Download your complete test case data in Excel format
                    </p>
                  </div>
                </div>
              </div>

              {/* Content Section - Scrollable */}
              <div className="flex-1 overflow-y-auto px-6">
                {/* Export Summary */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 mb-6 border border-blue-100">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full">
                      <ArrowUpFromLine className="w-4 h-4 text-blue-600" />
                    </div>
                    <h4 className="font-semibold text-gray-900">
                      Export Summary
                    </h4>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/60 rounded-lg p-3">
                      <div className="text-2xl font-bold text-green-600">
                        {data.length}
                      </div>
                      <div className="text-xs text-gray-600 font-medium">
                        Total Test Cases
                      </div>
                    </div>
                    <div className="bg-white/60 rounded-lg p-3">
                      <div className="text-2xl font-bold text-blue-600">21</div>
                      <div className="text-xs text-gray-600 font-medium">
                        Data Columns
                      </div>
                    </div>
                  </div>
                </div>

                {/* File Information */}
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FileSpreadsheetIcon className="w-4 h-4 text-gray-600" />
                    File Details
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">
                        File Format:
                      </span>
                      <Badge
                        variant="outline"
                        className="text-xs bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
                      >
                        Excel (.xlsx)
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">
                        File Name:
                      </span>
                      <span className="text-sm text-gray-600 font-mono">
                        TestCases_Export_
                        {new Date().toISOString().split('T')[0]}.xlsx
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">
                        Estimated Size:
                      </span>
                      <span className="text-sm text-gray-600">
                        ~{Math.ceil((data.length * 2) / 10) * 10} KB
                      </span>
                    </div>
                  </div>
                </div>

                {/* Detailed Export Fields */}
                <div className="mb-6">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <TagsIcon className="w-4 h-4 text-gray-600" />
                    Included Data Fields
                  </h4>
                  <div className="grid grid-cols-1 gap-3">
                    {/* Basic Information */}
                    <div className="bg-white border border-gray-200 rounded-lg p-3">
                      <div className="font-medium text-gray-800 text-sm mb-2">
                        📋 Basic Information
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-blue-500 rounded-full"></div>
                          Serial Number
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-blue-500 rounded-full"></div>
                          Test Case ID
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-blue-500 rounded-full"></div>
                          Title & Description
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-blue-500 rounded-full"></div>
                          Test Suite Assignment
                        </div>
                      </div>
                    </div>

                    {/* Status & Management */}
                    <div className="bg-white border border-gray-200 rounded-lg p-3">
                      <div className="font-medium text-gray-800 text-sm mb-2">
                        ⚡ Status & Management
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-yellow-500 rounded-full"></div>
                          Current Status
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-yellow-500 rounded-full"></div>
                          Priority Level
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-yellow-500 rounded-full"></div>
                          Owner Information
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-yellow-500 rounded-full"></div>
                          Automation Status
                        </div>
                      </div>
                    </div>

                    {/* Test Details */}
                    <div className="bg-white border border-gray-200 rounded-lg p-3">
                      <div className="font-medium text-gray-800 text-sm mb-2">
                        🔍 Test Execution Details
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                          Pre-conditions
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                          Test Steps
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                          Expected Results
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                          Actual Results
                        </div>
                      </div>
                    </div>

                    {/* Metadata & Sources */}
                    <div className="bg-white border border-gray-200 rounded-lg p-3">
                      <div className="font-medium text-gray-800 text-sm mb-2">
                        🔗 Metadata & Sources
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-purple-500 rounded-full"></div>
                          Source Type & URLs
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-purple-500 rounded-full"></div>
                          Tags & Categories
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-purple-500 rounded-full"></div>
                          AI Generated Flag
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-1 h-1 bg-purple-500 rounded-full"></div>
                          Creation & Update Dates
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Export Benefits */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-3 mb-3 border border-green-100">
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <svg
                      className="w-4 h-4 text-green-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 10V3L4 14h7v7l9-11h-7z"
                      />
                    </svg>
                    Export Benefits
                  </h4>
                  <div className="space-y-2 text-sm text-gray-700">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                      <span>Share with stakeholders and team members</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                      <span>Create backup copies of your test cases</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                      <span>Perform offline analysis and reporting</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons - Fixed at Bottom */}
              <div className="px-2 pt-4 pb-3 border-t border-gray-100 bg-gray-50">
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={handleExportModalClose}
                    disabled={isExporting}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={exportToExcel}
                    disabled={isExporting}
                    className="flex-1"
                    variant={'secondary'}
                  >
                    {isExporting ? (
                      <>Exporting...</>
                    ) : (
                      <>
                        <DownloadIcon className="w-4 h-4 mr-2" />
                        Export Excel File
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            /* Success State */
            <div className="p-6 text-center max-w-full">
              <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-100 to-green-200 rounded-full mx-auto mb-6 shadow-xs">
                <svg
                  className="w-10 h-10 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                Export Successful! 🎉
              </h3>
              <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                Your test cases have been successfully exported and downloaded.
                <br />
                The Excel file is now available on your device.
              </p>
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 mb-6 border border-green-100">
                <div className="flex items-center justify-center gap-3 text-sm text-green-700">
                  <FileSpreadsheetIcon className="w-5 h-5 flex-shrink-0" />
                  <span className="font-semibold truncate max-w-[250px]">
                    TestCases_Export_{new Date().toISOString().split('T')[0]}
                    .xlsx
                  </span>
                </div>
                <div className="mt-2 text-xs text-green-600">
                  {data.length} test cases • 21 columns • Excel format
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span>
                  This dialog will close automatically in a few seconds...
                </span>
              </div>
            </div>
          )}
        </div>
      </CustomModalWithCloseButton>

      {/* Import Modal */}
      <TestCaseImportModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportComplete={handleImportComplete}
      />
    </div>
  );
}
