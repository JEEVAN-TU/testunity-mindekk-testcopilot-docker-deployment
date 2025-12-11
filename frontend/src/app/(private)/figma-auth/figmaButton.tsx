import { Button } from '@/components/ui/button';
import Image from 'next/image';
import React from 'react';

interface FigmaButtonProps {
  fileName: string;
  fileId: string;
  IconComponent?: React.ReactNode; // New prop for custom icon component
  onClick?: () => void; // Click handler
  isActive?: boolean; // Active state for highlighting
  isLoading?: boolean; // Loading state
  disabled?: boolean; // Disable the button if true
}

const FigmaButton: React.FC<FigmaButtonProps> = ({
  fileName,
  fileId,
  IconComponent,
  onClick,
  isActive = false,
  isLoading = false,
  disabled = false, // Disable button if true
}) => {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      disabled={isLoading || disabled}
      className={`flex h-auto min-h-[64px] w-full items-center justify-start gap-3 overflow-hidden py-2 pr-4 pl-2 text-xs transition-colors ${
        isActive
          ? 'border-[#7F56D9] bg-[#F9F5FF] text-[#7F56D9]'
          : 'hover:border-[#7F56D9] hover:bg-[#F9F5FF]'
      } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded border border-gray-200 bg-[#FBF7FF] shadow-sm">
        {IconComponent ? (
          IconComponent
        ) : (
          <Image
            src="/icon/figma-icon.svg"
            width={20}
            height={20}
            alt="Figma Logo"
            className="object-contain"
          />
        )}
      </div>
      <div className="flex flex-grow flex-col items-start overflow-hidden text-ellipsis">
        <span className="w-full truncate text-left font-medium">
          {isLoading ? 'Loading...' : fileName}
        </span>
        <span className="mt-0.5 text-left text-[12px] text-gray-500">
          ID: {fileId}
        </span>
      </div>
    </Button>
  );
};

export default FigmaButton;
