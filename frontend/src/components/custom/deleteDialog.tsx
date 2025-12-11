'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Loader2, Trash2 } from 'lucide-react';
import * as React from 'react';

interface DeleteTestPlanDialogProps {
  openDeleteModal: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void;
  title?: string;
  description?: string;
  isLoading?: boolean;
  isIconVisible?: boolean;
  confirmButtonText?: string;
}

export const DeleteDialog: React.FC<DeleteTestPlanDialogProps> = ({
  openDeleteModal,
  onOpenChange,
  onDelete,
  title,
  description,
  isLoading = false,
  isIconVisible = true,
  confirmButtonText = 'Delete',
}) => {
  return (
    <Dialog
      open={openDeleteModal}
      onOpenChange={(open) => {
        // Prevent closing the dialog while loading
        if (!isLoading) {
          onOpenChange(open);
        }
      }}
    >
      <DialogContent className="w-full rounded-xl bg-white p-6 shadow-lg sm:max-w-[400px]">
        {/* Close button */}
        <button
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={() => {
            if (!isLoading) {
              onOpenChange(false);
            }
          }}
          disabled={isLoading}
        ></button>

        <DialogHeader className="flex items-start gap-4">
          {isIconVisible && (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 className="h-6 w-6" />
            </div>
          )}
          <div>
            <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
            <DialogDescription className="mt-2 text-sm text-gray-600">
              {description}
            </DialogDescription>
          </div>
        </DialogHeader>

        <DialogFooter className="mt-6 flex justify-between space-x-2">
          <Button
            className="flex-1"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            className="flex-1"
            variant="destructive"
            onClick={onDelete}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {confirmButtonText}...
              </>
            ) : (
              confirmButtonText
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
