import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import React, { ReactNode, useEffect, useRef } from 'react';

interface CustomModalWithCloseButtonProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string | ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
  height?: string;
  showHeader?: boolean;
}

export function CustomModalWithCloseButton({
  isOpen,
  onClose,
  title = '',
  children,
  footer,
  width = 'w-[500px]',
  height = 'h-[684px]',
  showHeader = true,
}: CustomModalWithCloseButtonProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50`}
      onClick={handleBackdropClick}
    >
      <div
        ref={modalRef}
        className={`rounded-lg bg-white shadow-lg ${width} ${height} flex flex-col overflow-auto relative`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - only shown if showHeader is true */}
        {showHeader && (
          <div className="flex items-center justify-between border-b p-4">
            {typeof title === 'string' ? (
              <h2 className="text-lg leading-[1.75rem] font-semibold tracking-normal">
                {title}
              </h2>
            ) : (
              title
            )}
          </div>
        )}

        {/* Close button - always visible in the top-right corner */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute top-2 right-2 z-10 h-6 w-6 hover:bg-gray-100 rounded-full p-0"
        >
          <X className="h-4 w-4" />
        </Button>

        {/* Content */}
        <div className="flex-1 overflow-auto">{children}</div>

        {/* Footer */}
        {footer && <div className="border-t p-4">{footer}</div>}
      </div>
    </div>
  );
}
