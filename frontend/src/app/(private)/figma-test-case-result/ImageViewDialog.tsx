'use client';

import Loader from '@/components/custom/loder';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import Image from 'next/image';
import React, { useState } from 'react';

interface ImageViewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  imageTitle?: string;
}

const ImageViewDialog: React.FC<ImageViewDialogProps> = ({
  isOpen,
  onClose,
  imageUrl,
  imageTitle = 'Image View',
}) => {
  const [isImageLoading, setIsImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  // Reset loading state when dialog opens/closes or image changes
  React.useEffect(() => {
    if (isOpen && imageUrl) {
      setIsImageLoading(true);
      setImageError(false);
    }
  }, [isOpen, imageUrl]);

  const handleImageLoad = () => {
    setIsImageLoading(false);
  };

  const handleImageError = () => {
    setIsImageLoading(false);
    setImageError(true);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-lg font-semibold">
            {imageTitle}
          </DialogTitle>
        </DialogHeader>

        <div className="relative p-6 pt-4">
          <div className="relative w-full h-[70vh] bg-gray-50 rounded-lg overflow-hidden">
            {/* Loading State */}
            {isImageLoading && !imageError && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
                <div className="flex flex-col items-center space-y-3">
                  <Loader size="small" />
                  <p className="text-sm text-gray-600">Loading image...</p>
                </div>
              </div>
            )}

            {/* Error State */}
            {imageError && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
                <div className="text-center">
                  <div className="text-gray-400 mb-2">
                    <svg
                      className="w-12 h-12 mx-auto"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <p className="text-sm text-gray-500">Failed to load image</p>
                  <p className="text-xs text-gray-400 mt-1">
                    The image might be unavailable or corrupted
                  </p>
                </div>
              </div>
            )}

            {/* Image */}
            {imageUrl && (
              <Image
                src={imageUrl}
                alt={imageTitle}
                fill
                className="object-contain"
                onLoad={handleImageLoad}
                onError={handleImageError}
                priority
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 70vw"
              />
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ImageViewDialog;
