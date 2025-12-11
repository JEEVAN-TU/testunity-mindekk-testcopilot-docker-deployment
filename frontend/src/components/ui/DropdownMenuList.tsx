import * as React from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuItem, // Assuming this component exists
} from '@/components/ui/dropdown-menu';

type CheckboxItem = {
  label: string;
  key: string;
  disabled?: boolean;
  isNew?: boolean;
};

type DropdownMenuCheckboxesProps = {
  title: string;
  options?: CheckboxItem[]; // Marked optional to prevent undefined issues
  onChange: (selectedKey: string) => void;
  button: React.ReactNode;
};

export default function DropdownMenuList({
  title,
  options = [], // Ensure options defaults to an array
  onChange,
  button,
}: DropdownMenuCheckboxesProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuLabel>{title}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {options.length > 0 ? (
          options.map((item) => (
            <DropdownMenuItem
              key={item.key}
              onSelect={() => onChange(item.key)}
              disabled={item.disabled}
              className="cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span>{item.label}</span>
                {item.isNew && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow-sm animate-pulse">
                    <svg
                      className="w-2.5 h-2.5"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    NEW
                  </span>
                )}
              </div>
            </DropdownMenuItem>
          ))
        ) : (
          <p className="p-2 text-center text-gray-500">No options available</p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
