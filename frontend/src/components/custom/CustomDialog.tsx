import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import React from 'react';

interface CustomDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  title?: string;
  triggerLabel?: string;
  children?: React.ReactNode;
  className?: string;
  triggerButtonvariant?:
    | 'outline'
    | 'link'
    | 'default'
    | 'destructive'
    | 'secondary'
    | 'ghost';
  isTriggerButton?: boolean;
  titleClass?: string;
}

export const CustomDialog: React.FC<CustomDialogProps> = ({
  open,
  setOpen,
  title = '',
  triggerLabel = 'Open Dialog',
  children,
  className,
  triggerButtonvariant = 'outline',
  isTriggerButton = true,
  titleClass,
}) => {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isTriggerButton && (
        <DialogTrigger asChild>
          <Button
            variant={triggerButtonvariant}
            size="sm"
            className="text-sm cursor-pointer"
          >
            {triggerLabel}
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className={className || 'h-auto w-[500px] rounded-xl'}>
        <DialogHeader className={title ? titleClass : 'sr-only'}>
          <DialogTitle className={title ? 'text-lg leading-[1.75rem] font-semibold tracking-normal' : 'sr-only'}>
            {title || 'Dialog'}
          </DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
};
