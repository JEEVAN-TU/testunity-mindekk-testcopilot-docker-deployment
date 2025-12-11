'use client';

import { Card, CardContent } from '@/components/ui/card';
import Image from 'next/image';
import React, { ChangeEvent, DragEvent, useRef, useState } from 'react';
// CardFooter
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import ScreenshotTopBar from './screenshotTopBar';

import Loader from '@/components/custom/loder';
import {
  imagePreviewsAtom,
  selectedImageAtom,
  isFlowModeAtom,
  selectedImagesForFlowAtom,
  FlowImage,
} from '@/context/screenshotAtoms/screenShotFileAtom';
import { ScreenshotFlowBuilder } from './ScreenshotFlowBuilder';
import { Workflow, CheckSquare, Square, MessageSquarePlus } from 'lucide-react';
import { ContextDialog } from '@/components/custom/ContextDialog';
import {
  ScreenshotTestCaseArray,
  screenshotTestCaseAtom,
} from '@/context/screenshotAtoms/screenshotTestCaseAtom';
import { openApiRequest } from '@/utils/api-resolver/api';
import { uploadFile } from '@/utils/s3Upload';
import { getCurrentProjectId } from '@/utils/userUtils';
import { useAtom } from 'jotai';

const ScreenshotUploader: React.FC = () => {
  const router = useRouter();
  const [, setScreenshotTestCase] = useAtom(screenshotTestCaseAtom);

  const dragAnimationStyle = `
    @keyframes pulse {
      0% { opacity: 0.6; }
      50% { opacity: 1; }
      100% { opacity: 0.6; }
    }
    @keyframes shimmer {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(100%); }
    }
    .animate-shimmer {
      animation: shimmer 2s infinite;
    }
    .custom-scrollbar::-webkit-scrollbar {
      width: 6px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: #f1f1f1;
      border-radius: 10px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: #d4d4d8;
      border-radius: 10px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: #7F56D9;
    }
  `;

  const [imagePreviews, setImagePreviews] = useAtom(imagePreviewsAtom);
  const [selectedImage, setSelectedImage] = useAtom(selectedImageAtom);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerationDialogOpen, setIsGenerationDialogOpen] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Flow mode states
  const [isFlowMode, setIsFlowMode] = useAtom(isFlowModeAtom);
  const [selectedImagesForFlow, setSelectedImagesForFlow] = useAtom(
    selectedImagesForFlowAtom
  );
  const [showFlowBuilder, setShowFlowBuilder] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [flowImages, setFlowImages] = useState<FlowImage[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [flowDescription, setFlowDescription] = useState('');
  const [imageContexts, setImageContexts] = useState<Record<string, string>>(
    {}
  );
  const [contextDialogOpen, setContextDialogOpen] = useState(false);
  const [currentContextImage, setCurrentContextImage] = useState<string | null>(
    null
  );

  const processFiles = (files: File[]) => {
    const imageFiles = files.filter((file) => file.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const existingFilenames = imagePreviews.map((preview) => preview.filename);
    const newPreviews = imageFiles
      .filter((file) => !existingFilenames.includes(file.name))
      .map((file) => ({
        src: URL.createObjectURL(file),
        filename: file.name,
        file: file,
      }));

    if (newPreviews.length === 0) return;
    setImagePreviews((prev) => [...prev, ...newPreviews]);

    if (!selectedImage) {
      setSelectedImage(newPreviews[0].src);
    }
  };

  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    processFiles(files);
  };

  const handleImageClick = (src: string) => {
    setSelectedImage(src);
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const relatedTarget = e.relatedTarget as Node;
    if (!e.currentTarget.contains(relatedTarget)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  };

  const handleCardClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveImage = (indexToRemove: number) => {
    const imageToRemove = imagePreviews[indexToRemove];

    // Clean up object URL to prevent memory leaks
    URL.revokeObjectURL(imageToRemove.src);

    // Remove the image from previews
    const updatedPreviews = imagePreviews.filter(
      (_, index) => index !== indexToRemove
    );
    setImagePreviews(updatedPreviews);

    // If the removed image was selected, update selection
    if (selectedImage === imageToRemove.src) {
      if (updatedPreviews.length > 0) {
        // Select the first remaining image
        setSelectedImage(updatedPreviews[0].src);
      } else {
        // No images left, clear selection
        setSelectedImage(null);
      }
    }
  };

  const handleGenerateTestCase = async () => {
    if (!selectedImage) return;

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new AbortController for this request
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Open the generation dialog
    setIsGenerationDialogOpen(true);
    setIsLoading(true);

    const selectedPreview = imagePreviews.find((p) => p.src === selectedImage);
    if (!selectedPreview) {
      setIsGenerationDialogOpen(false);
      setIsLoading(false);
      abortControllerRef.current = null;
      return;
    }

    const fileToUpload = selectedPreview?.file;
    try {
      const uploadResult = await uploadFile(fileToUpload);

      if (!Array.isArray(uploadResult) && uploadResult?.url) {
        const userCookie = Cookies.get('user');
        if (!userCookie) {
          toast.error('User authentication error. Please log in again.');
          setIsGenerationDialogOpen(false);
          setIsLoading(false);
          return;
        }

        const user = JSON.parse(userCookie);
        const projectId = getCurrentProjectId();

        console.log('[handleGenerateTestCase] Making API request:', {
          screenshotUrl: uploadResult.url,
          userId: user._id,
          projectId: projectId || 'MISSING',
          hasProjectId: !!projectId,
        });

        if (!projectId) {
          toast.error('Please select a project before generating test cases');
          setIsGenerationDialogOpen(false);
          setIsLoading(false);
          abortControllerRef.current = null;
          return;
        }

        const data = {
          screenshotUrl: uploadResult.url,
          userId: user._id,
        };

        const response = await openApiRequest<{
          message: string;
          testCases: ScreenshotTestCaseArray;
        }>({
          method: 'post',
          url: '/api/v1/screenshot/generateTestCasesForScreenshot',
          signal: controller.signal,
          data,
          headers: { 'Content-Type': 'application/json' },
        });

        if (response?.status === 200 && response.data?.testCases) {
          setScreenshotTestCase({ testCases: response.data?.testCases });
          setIsGenerationDialogOpen(false);
          setIsLoading(false);
          router.push('/screenshot-test-case-result');
          toast.success('Successfully generated');
        } else {
          toast.error('Failed to generate test cases');
          setIsGenerationDialogOpen(false);
          setIsLoading(false);
        }
      }
    } catch (err) {
      console.error('Error uploading selected image:', err);

      // Check if request was aborted
      if (err instanceof Error && err.name === 'AbortError') {
        console.log('Request was aborted by user');
        return; // Don't show error for user-initiated abort
      }

      // Check if it's a network error
      if (
        err instanceof Error &&
        err.message.includes('No response from server')
      ) {
        console.error(
          'Server did not respond - possible timeout or server issue'
        );
        toast.error(
          'Server is taking too long to respond. Please try again or check your connection.'
        );
      } else {
        toast.error(
          err instanceof Error ? err.message : 'Failed to generate test cases'
        );
      }

      setIsGenerationDialogOpen(false);
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  // Flow mode handlers
  const toggleFlowMode = () => {
    setIsFlowMode(!isFlowMode);
    if (!isFlowMode) {
      setSelectedImagesForFlow(new Set());
      setFlowImages([]);
      setFlowDescription('');
      toast.info('Flow mode activated. Select screenshots to create a flow.');
    } else {
      setSelectedImagesForFlow(new Set());
      toast.info('Flow mode deactivated.');
    }
  };

  const toggleImageSelection = (preview: (typeof imagePreviews)[0]) => {
    setSelectedImagesForFlow((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(preview.src)) {
        newSet.delete(preview.src);
      } else {
        newSet.add(preview.src);
      }
      return newSet;
    });
  };

  const handleCreateFlow = () => {
    if (selectedImagesForFlow.size === 0) {
      toast.warning('Please select at least one screenshot to create a flow.');
      return;
    }

    const selectedPreviews = imagePreviews.filter((p) =>
      selectedImagesForFlow.has(p.src)
    );

    const initialFlowImages: FlowImage[] = selectedPreviews.map(
      (preview, index) => ({
        preview,
        context: imageContexts[preview.src] || '',
        order: index + 1,
      })
    );

    setFlowImages(initialFlowImages);
    setShowFlowBuilder(true);
  };

  const handleGenerateFlowTestCases = async (
    flowImages: FlowImage[],
    description: string
  ) => {
    if (flowImages.length === 0) {
      toast.error('No screenshots in the flow');
      return;
    }

    setIsGenerationDialogOpen(true);
    setIsLoading(true);

    try {
      // Upload all images
      const uploadPromises = flowImages.map(async (fi) => {
        const uploadResult = await uploadFile(fi.preview.file);
        if (!Array.isArray(uploadResult) && uploadResult?.url) {
          return {
            url: uploadResult.url,
            filename: fi.preview.filename,
            context: fi.context,
            order: fi.order,
          };
        }
        throw new Error(`Failed to upload ${fi.preview.filename}`);
      });

      const uploadedImages = await Promise.all(uploadPromises);

      const userCookie = Cookies.get('user');
      if (!userCookie) {
        toast.error('User authentication error. Please log in again.');
        setIsGenerationDialogOpen(false);
        setIsLoading(false);
        return;
      }

      const user = JSON.parse(userCookie);
      const flowData = {
        userId: user._id,
        flowDescription: description,
        screenshots: uploadedImages,
      };

      const response = await openApiRequest<{
        message: string;
        testCases: ScreenshotTestCaseArray;
      }>({
        method: 'post',
        url: '/api/v1/screenshot/generateTestCasesFromFlow',
        data: flowData,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.status === 200 && response.data?.testCases) {
        setScreenshotTestCase({ testCases: response.data?.testCases });
        toast.success('Flow test cases generated successfully');
        router.push('/screenshot-test-case-result');

        // Reset flow state
        setShowFlowBuilder(false);
        setIsFlowMode(false);
        setSelectedImagesForFlow(new Set());
        setFlowImages([]);
        setFlowDescription('');
      } else {
        toast.error('Failed to generate test cases from flow');
      }
    } catch (error) {
      console.error('Error generating flow test cases:', error);
      toast.error('Error generating test cases from flow');
    } finally {
      setIsGenerationDialogOpen(false);
      setIsLoading(false);
    }
  };

  const handleUpdateImageContext = (src: string, context: string) => {
    setImageContexts((prev) => ({ ...prev, [src]: context }));
  };

  const handleOpenContextDialog = (src: string) => {
    setCurrentContextImage(src);
    setContextDialogOpen(true);
  };

  const handleSaveContext = (context: string) => {
    if (currentContextImage) {
      handleUpdateImageContext(currentContextImage, context);
    }
  };

  return (
    <div className="flex h-screen flex-col">
      <style jsx>{dragAnimationStyle}</style>
      <ScreenshotTopBar />

      <div className="flex flex-grow flex-col overflow-hidden md:flex-row">
        {/* Left Panel */}
        <div className="flex w-full min-w-0 flex-col space-y-4 border-r p-4 md:basis-[40%] md:p-6">
          <div className="flex flex-col items-center space-y-2">
            <Image
              src="/icon/capture-icon.svg"
              alt="Logo"
              width={38}
              height={38}
            />
            <h2 className="text-center text-lg font-semibold md:text-xl">
              Generate Test Case from Screenshot
            </h2>
          </div>

          <Card
            className={`gap-spacing-xl relative mx-auto flex h-[126px] w-full max-w-md flex-col items-center justify-center rounded-md text-center transition-all duration-300 ${
              isDragging
                ? 'border-2 border-dashed border-[#7F56D9] bg-[#F9F5FF] shadow-md'
                : 'hover:border-[#7F56D9]'
            }`}
            onClick={handleCardClick}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {isDragging && (
              <div
                className="bg-opacity-5 absolute inset-0 flex items-center justify-center rounded-md bg-[#7F56D9]"
                style={{ animation: 'pulse 1.5s infinite' }}
              >
                <div className="font-medium text-[#7F56D9]">
                  Drop files here
                </div>
              </div>
            )}
            <div
              className={`flex cursor-pointer flex-col items-center gap-2 ${isDragging ? 'opacity-0' : ''}`}
            >
              <Button variant="outline" className="px-2">
                <Image
                  src="/icon/upload-icon.svg"
                  alt="Upload"
                  width={20}
                  height={20}
                />
              </Button>
              <div className="text-sm text-blue-600">
                Click or drag files to upload <br />
                <span className="text-muted-foreground text-xs">
                  SVG, PNG, JPG or GIF (max. 1920×1080px)
                </span>
              </div>
            </div>
            <Input
              ref={fileInputRef}
              id="image-upload"
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImageUpload}
            />
          </Card>

          {/* Flow Mode Controls */}
          {imagePreviews.length > 0 && (
            <div className="flex items-center justify-between gap-4 rounded-lg bg-white border border-gray-200 p-3">
              <div className="flex items-center gap-3">
                <Button
                  variant={isFlowMode ? 'default' : 'outline'}
                  onClick={toggleFlowMode}
                  size="sm"
                  className={`flex items-center gap-2 ${
                    isFlowMode
                      ? 'bg-purple-600 hover:bg-purple-700'
                      : 'border-purple-300 text-purple-700 hover:bg-purple-50'
                  }`}
                >
                  <Workflow className="h-4 w-4" />
                  {isFlowMode ? 'Exit Flow Mode' : 'Create Flow'}
                </Button>

                {isFlowMode && (
                  <>
                    <div className="h-6 w-px bg-gray-300" />
                    <span className="text-sm font-medium text-gray-700">
                      {selectedImagesForFlow.size} image
                      {selectedImagesForFlow.size !== 1 ? 's' : ''} selected
                    </span>
                    {selectedImagesForFlow.size > 0 && (
                      <Button
                        size="sm"
                        onClick={handleCreateFlow}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        Build Flow →
                      </Button>
                    )}
                  </>
                )}
              </div>

              {isFlowMode && (
                <div className="text-xs text-gray-500">
                  💡 Click images to select
                </div>
              )}
            </div>
          )}

          <div className="custom-scrollbar flex-grow overflow-y-auto pr-2">
            <div className="grid grid-cols-2 content-start gap-3 sm:grid-cols-3">
              {imagePreviews?.map((preview, index) => {
                const isSelected = selectedImagesForFlow.has(preview.src);
                return (
                  <div
                    key={index}
                    className={`cursor-pointer border bg-white transition-all duration-200 ${
                      isFlowMode && isSelected
                        ? 'ring-4 ring-purple-500 shadow-lg border-purple-500'
                        : selectedImage === preview.src
                          ? 'border-[#7F56D9] shadow-lg'
                          : 'border-gray-200 hover:shadow-sm'
                    } hover:border-[#7F56D9] relative group`}
                    onClick={() => {
                      if (isFlowMode) {
                        toggleImageSelection(preview);
                      } else {
                        handleImageClick(preview.src);
                      }
                    }}
                    style={{ borderRadius: '6px', overflow: 'hidden' }}
                  >
                    <CardContent className="bg-gradient-to-b from-gray-50 to-white p-0">
                      <div className="relative h-[120px] w-full">
                        <Image
                          src={preview.src}
                          alt={`screenshot_${index}`}
                          fill
                          className="rounded-t-md object-cover"
                        />

                        {/* Checkbox overlay in flow mode */}
                        {isFlowMode && (
                          <div className="absolute top-2 right-2 z-20">
                            <div
                              className={`flex h-6 w-6 items-center justify-center rounded-md border-2 transition-all ${
                                isSelected
                                  ? 'bg-purple-600 border-purple-600'
                                  : 'bg-white/90 border-gray-300 hover:border-purple-400'
                              }`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleImageSelection(preview);
                              }}
                            >
                              {isSelected ? (
                                <CheckSquare className="h-4 w-4 text-white" />
                              ) : (
                                <Square className="h-4 w-4 text-gray-400" />
                              )}
                            </div>
                          </div>
                        )}

                        {/* Remove button */}
                        {!isFlowMode && (
                          <Button
                            variant="destructive"
                            size="sm"
                            className="absolute top-1 right-1 h-5 w-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-red-500 hover:bg-red-600 rounded-full z-10 flex items-center justify-center"
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent card click when removing
                              handleRemoveImage(index);
                            }}
                            title="Remove image"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth={2.5}
                              stroke="currentColor"
                              className="h-3 w-3"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </Button>
                        )}
                      </div>

                      {/* Context Button */}
                      <div className="p-2 border-t bg-gradient-to-r from-purple-50 to-indigo-50">
                        <Button
                          variant="outline"
                          size="sm"
                          className={`w-full h-9 justify-start text-xs gap-2 transition-all duration-200 ${
                            imageContexts[preview.src]
                              ? 'border-purple-300 bg-purple-50 hover:bg-purple-100 hover:border-purple-400'
                              : 'border-purple-200 border-dashed bg-white hover:bg-purple-50 hover:border-purple-400 hover:border-solid shadow-sm'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenContextDialog(preview.src);
                          }}
                        >
                          <MessageSquarePlus
                            className={`h-4 w-4 ${imageContexts[preview.src] ? 'text-purple-600' : 'text-purple-500'}`}
                          />
                          {imageContexts[preview.src] ? (
                            <span className="truncate flex-1 text-left text-purple-900 font-medium">
                              {imageContexts[preview.src].substring(0, 30)}
                              {imageContexts[preview.src].length > 30
                                ? '...'
                                : ''}
                            </span>
                          ) : (
                            <span className="text-purple-600 font-medium">
                              Add context...
                            </span>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </div>
                );
              })}
            </div>
          </div>

          {!isFlowMode && (
            <div className="flex justify-center pt-2">
              <Button
                className="w-full max-w-[200px] rounded-md bg-[#7F56D9] py-2 font-medium text-white hover:bg-[#6941C6]"
                disabled={imagePreviews.length === 0 || isLoading}
                onClick={handleGenerateTestCase}
              >
                Generate Test Case
              </Button>
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div className="bg-muted flex w-full min-w-0 flex-col overflow-auto p-4 md:basis-[60%]">
          {selectedImage ? (
            <div className="relative h-auto w-full">
              <Image
                src={selectedImage}
                alt="Preview"
                width={834}
                height={532}
                className="h-auto w-full rounded-xl border object-contain shadow-md"
              />
              <div className="absolute top-4 left-4 rounded-full bg-black/50 px-3 py-1 text-sm text-white">
                {imagePreviews.find((preview) => preview.src === selectedImage)
                  ?.filename || 'Preview'}
              </div>
            </div>
          ) : (
            <span className="text-gray-500">Preview will appear here</span>
          )}
        </div>
      </div>

      {/* Generation Dialog */}
      <Dialog
        open={isGenerationDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            // Cancel the ongoing request when dialog is closed
            if (abortControllerRef.current) {
              abortControllerRef.current.abort();
              abortControllerRef.current = null;
            }
            setIsGenerationDialogOpen(false);
            setIsLoading(false);
          }
        }}
      >
        <DialogContent className="max-w-[90vw] max-h-[95vh] overflow-hidden p-0">
          <div className="flex flex-col h-full">
            {/* Header */}
            <DialogHeader className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-[#7F56D9]/5 to-purple-50">
              <DialogTitle className="flex items-center gap-3 text-2xl font-bold text-gray-800">
                <div className="p-2 bg-[#7F56D9]/10 rounded-full">
                  <Image
                    src="/icon/capture-icon.svg"
                    alt="Analyzing"
                    width={28}
                    height={28}
                    className="text-[#7F56D9]"
                  />
                </div>
                Analyzing Your Screenshot
              </DialogTitle>
              {/* <DialogDescription className="text-base text-gray-600 mt-2">
                Please wait while our AI analyzes your screenshot and generates comprehensive test cases...
              </DialogDescription> */}
            </DialogHeader>

            {/* Content */}
            <div className="flex-1 flex flex-col overflow-hidden min-h-[600px]">
              {/* Top Section - Screenshot Previews */}
              <div className="flex-1 p-4 bg-gray-50/30 flex flex-col items-center min-h-[400px] overflow-y-auto">
                <div className="w-full max-w-4xl">
                  <h3 className="text-sm font-medium text-gray-700 mb-3">
                    Analyzing {imagePreviews.length}{' '}
                    {imagePreviews.length === 1 ? 'screenshot' : 'screenshots'}:
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {imagePreviews.map((preview, index) => (
                      <div
                        key={index}
                        className="relative bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden"
                        style={{ height: '300px' }}
                      >
                        <Image
                          src={preview.src}
                          alt={`Screenshot ${index + 1}`}
                          width={800}
                          height={600}
                          className="w-full h-full object-contain bg-gray-50 p-2"
                        />
                        <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                          {preview.filename || `Screenshot ${index + 1}`}
                        </div>
                        <div className="absolute inset-0 bg-[#7F56D9]/5 border-2 border-[#7F56D9]/20 rounded-xl">
                          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                            <div className="bg-white/90 backdrop-blur-sm p-3 rounded-full shadow-lg flex items-center">
                              <Loader size="small" />
                              <span className="ml-2 text-sm font-medium text-gray-700">
                                Analyzing...
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Section - Loading Information */}
              <div className="bg-white border-t border-gray-100 p-6">
                <div className="max-w-4xl mx-auto">
                  <div className="flex flex-col lg:flex-row gap-6">
                    {/* Main Loading Indicator */}
                    <div className="text-center lg:text-left lg:flex-1">
                      <div className="flex items-center justify-center lg:justify-start gap-3 mb-2">
                        <span className="text-lg font-medium text-gray-800">
                          Generating Test Cases
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">
                        Processing {imagePreviews.length}{' '}
                        {imagePreviews.length === 1
                          ? 'screenshot'
                          : 'screenshots'}
                        ...
                      </p>
                      <div className="mt-3 w-full bg-gray-200 rounded-full h-2.5">
                        <div
                          className="bg-[#7F56D9] h-2.5 rounded-full"
                          style={{
                            width: '100%',
                            backgroundImage:
                              'linear-gradient(90deg, #7F56D9 0%, #9F7AEA 100%)',
                            animation:
                              'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                  {/* Estimated Time */}
                  <div className="text-center text-sm text-gray-500 bg-gray-50 p-3 rounded-lg mt-4">
                    <p>
                      ⏱️ Estimated time:{' '}
                      {Math.max(30, imagePreviews.length * 15)}-
                      {Math.max(60, imagePreviews.length * 30)} seconds
                    </p>
                    <p className="text-xs mt-1 text-gray-400">
                      Processing {imagePreviews.length}{' '}
                      {imagePreviews.length === 1
                        ? 'screenshot'
                        : 'screenshots'}{' '}
                      may take additional time
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Flow Builder Modal */}
      {showFlowBuilder && (
        <ScreenshotFlowBuilder
          selectedImages={imagePreviews.filter((p) =>
            selectedImagesForFlow.has(p.src)
          )}
          onClose={() => setShowFlowBuilder(false)}
          onGenerateTestCases={handleGenerateFlowTestCases}
          isGenerating={isLoading}
        />
      )}

      {/* Context Dialog */}
      <ContextDialog
        isOpen={contextDialogOpen}
        onClose={() => setContextDialogOpen(false)}
        onSave={handleSaveContext}
        initialContext={
          currentContextImage ? imageContexts[currentContextImage] || '' : ''
        }
        title="Add Context"
        description="Provide additional context to help generate more accurate and relevant test cases"
        placeholder="Describe what this screenshot represents, user actions, expected behavior, or any important details...&#10;&#10;Examples:&#10;• User login page with email/password fields&#10;• Dashboard showing analytics charts&#10;• Error state when network fails"
      />
    </div>
  );
};

export default ScreenshotUploader;
