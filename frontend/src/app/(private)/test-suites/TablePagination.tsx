import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

// Define interface for TablePagination props
export interface TablePaginationProps {
  itemCount: number;
  totalCurrentItemsCount: number;
  totalItems?: number;
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  isLoading: boolean;
  onPageChange: (newPage: number) => Promise<void>;
  onPageSizeChange: (newPageSize: number) => Promise<void>;
}

// Pagination Component without memoization to ensure it updates when table data changes
const TablePagination = ({
  itemCount,
  totalCurrentItemsCount,
  // totalItems,
  currentPage,
  totalPages,
  itemsPerPage,
  hasPreviousPage,
  hasNextPage,
  isLoading,
  onPageChange,
  onPageSizeChange,
}: TablePaginationProps) => {
  return (
    <div className="flex items-center justify-between rounded-b-md bg-white px-4 py-2 shadow-sm border-t border-gray-200">
      <div className="text-muted-foreground text-sm">
        {itemCount} of {totalCurrentItemsCount} total items
      </div>
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Label>Rows per page</Label>
          <Select
            value={`${itemsPerPage}`}
            onValueChange={(value) => {
              onPageSizeChange(Number(value));
            }}
            disabled={isLoading}
          >
            <SelectTrigger className="w-20">
              <SelectValue placeholder={itemsPerPage} />
            </SelectTrigger>
            <SelectContent>
              {[10, 20, 30, 50].map((pageSize) => (
                <SelectItem key={pageSize} value={`${pageSize}`}>
                  {pageSize}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              onPageChange(currentPage - 1);
            }}
            disabled={isLoading || !hasPreviousPage || currentPage === 1}
          >
            <ChevronLeftIcon />
          </Button>
          <span className="mx-2 text-xs font-medium">
            Page {currentPage} of {totalPages || 1}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              onPageChange(currentPage + 1);
            }}
            disabled={isLoading || !hasNextPage || currentPage === totalPages}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>
    </div>
  );
};

// Set display name for the component
TablePagination.displayName = 'TablePagination';

export default TablePagination;
