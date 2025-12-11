'use client';

import Loader from '@/components/custom/loder';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ZoomIn, ZoomOut } from 'lucide-react';
import Image from 'next/image';
import { useState, type ReactNode } from 'react';

interface ImageViewerDialogProps {
  imageUrl: string;
  imageAlt?: string;
  title?: string;
  triggerButton: ReactNode;
}

export function ImageViewerDialog({
  imageUrl,
  imageAlt = 'Image preview',
  title = 'Image Preview',
  triggerButton,
}: ImageViewerDialogProps) {
  const [open, setOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  const zoomIn = () => setScale((prev) => Math.min(prev + 0.1, 2));
  const zoomOut = () => setScale((prev) => Math.max(prev - 0.1, 0.5));
  const resetZoom = () => setScale(1);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (newOpen) {
      // Reset states when opening
      setImageLoading(true);
      setImageError(false);
      setScale(1);
    }
  };

  const handleImageLoad = () => {
    setImageLoading(false);
    setImageError(false);
  };

  const handleImageError = () => {
    setImageLoading(false);
    setImageError(true);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{triggerButton}</DialogTrigger>
      <DialogContent className="flex h-[70vh] w-[80vw] max-w-6xl flex-col">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="flex items-center gap-2">
            {/* {imageLoading && (
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            )} */}
            {title}
          </DialogTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={zoomOut}
              disabled={imageLoading}
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={resetZoom}
              disabled={imageLoading}
            >
              {Math.round(scale * 100)}%
            </Button>
            <Button
              className="ml-2"
              variant="outline"
              size="icon"
              onClick={zoomIn}
              disabled={imageLoading}
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>
        <div className="flex flex-1 items-center justify-center overflow-hidden p-4 relative min-h-0">
          {/* Loading Overlay */}
          {imageLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50 rounded-lg">
              <Loader size="small" />
            </div>
          )}

          {/* Error State */}
          {imageError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50 rounded-lg">
              <div className="text-center">
                <div className="h-12 w-12 mx-auto mb-3 rounded-full bg-red-100 flex items-center justify-center">
                  <svg
                    className="h-6 w-6 text-red-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                    />
                  </svg>
                </div>
                <h3 className="text-sm font-medium text-gray-900 mb-1">
                  Failed to load image
                </h3>
                <p className="text-xs text-gray-600">
                  The image could not be loaded. Please try again.
                </p>
              </div>
            </div>
          )}

          {/* Image Container */}
          <div
            className={`relative max-w-full max-h-full transition-all duration-200 ease-in-out ${
              imageLoading || imageError ? 'opacity-0' : 'opacity-100'
            }`}
            style={{ transform: `scale(${scale})` }}
          >
            <Image
              src={imageUrl || '/placeholder.svg'}
              alt={imageAlt}
              className="max-w-full max-h-full w-auto h-auto object-contain"
              width={1200}
              height={800}
              onLoad={handleImageLoad}
              onError={handleImageError}
              priority
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                width: 'auto',
                height: 'auto',
              }}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
