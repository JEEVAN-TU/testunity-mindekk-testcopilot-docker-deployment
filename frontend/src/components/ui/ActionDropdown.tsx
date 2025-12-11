'use client';

import type React from 'react';

import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useRef, useState, type ReactNode } from 'react';

type ButtonVariant =
  | 'default'
  | 'destructive'
  | 'outline'
  | 'secondary'
  | 'ghost'
  | 'link';

interface MenuItem {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tooltip?: string;
}

interface Props {
  items: MenuItem[];
  triggerIcon: ReactNode;
  variant?: ButtonVariant;
  buttonClass?: string;
}

const ActionDropdown: React.FC<Props> = ({
  items,
  triggerIcon,
  variant = 'ghost',
  buttonClass,
}) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);

  // Handle item selection and ensure proper cleanup
  const handleItemSelect = (onClick: () => void) => {
    // Close the dropdown immediately
    setOpen(false);

    // Execute the item's onClick handler immediately (don't wait for dropdown to close)
    // This ensures the action fires even if there are timing issues
    try {
      onClick();
    } catch (error) {
      console.error('Error executing menu item action:', error);
    }

    // Return focus to the document body to prevent focus trapping
    setTimeout(() => {
      document.body.focus();
    }, 10);
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <div
          ref={triggerRef}
          className={cn(
            buttonVariants({ variant, size: 'icon', className: buttonClass })
          )}
          role="button"
          tabIndex={0}
          aria-haspopup="menu"
          data-state={open ? 'open' : 'closed'}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setOpen(!open);
            }
          }}
        >
          {triggerIcon}
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="min-w-[8rem] rounded-md p-1 text-sm shadow-md"
        // Prevent focus trapping
        onEscapeKeyDown={() => setOpen(false)}
        // Ensure proper focus management
        onInteractOutside={() => setOpen(false)}
        // Prevent default focus behavior
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          // Return focus to the document body
          document.body.focus();
        }}
      >
        {items.map((item, index) => (
          <DropdownMenuItem
            key={index}
            onSelect={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!item.disabled && item.onClick) {
                handleItemSelect(item.onClick);
              }
            }}
            className={cn(
              'flex cursor-pointer items-center gap-2',
              item.disabled && 'opacity-50 cursor-not-allowed'
            )}
            disabled={item.disabled}
            onClick={(e) => {
              // Also handle click directly as a fallback
              e.preventDefault();
              e.stopPropagation();
              if (!item.disabled && item.onClick) {
                handleItemSelect(item.onClick);
              }
            }}
            onPointerDown={(e) => {
              // Prevent event bubbling
              e.stopPropagation();
            }}
          >
            {item.icon && <span className="flex-shrink-0">{item.icon}</span>}
            <span>{item.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ActionDropdown;
