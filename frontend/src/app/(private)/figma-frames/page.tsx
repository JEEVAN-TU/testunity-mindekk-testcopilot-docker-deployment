'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Spinner from '@/components/ui/spinner';
import { figmaDataAtom } from '@/context/figmaAtoms/figmaAtom';
import {
  Frame,
  FlowFrame,
  framesAtom,
  framesLoadingAtom,
  loadingImagesAtom,
  selectedPageAtom,
  selectedPageIdAtom,
  selectedFramesForFlowAtom,
  isFlowModeAtom,
} from '@/context/figmaAtoms/figmaFramesAtom';
import {
  TestCaseResponseArray,
  testCaseResponseAtom,
} from '@/context/figmaAtoms/testCasesAtom';
import { useAtom } from 'jotai';
import Cookies from 'js-cookie';
import Image from 'next/image';
import FigmaFramesTopBar from './figma-frames-top-bar';

import Loader from '@/components/custom/loder';
import { openApiRequest } from '@/utils/api-resolver/api';
import {
  Eye,
  MoveRight,
  Workflow,
  CheckSquare,
  Square,
  MessageSquarePlus,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ContextDialog } from '@/components/custom/ContextDialog';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ImageViewerDialog } from './ImageViewerDialog';
import { FlowBuilder } from './FlowBuilder';

type GetFramesResponse = {
  success: boolean;
  frames: Frame[];
};

export default function FigmaFramesPage() {
  const [figmaData, setFigmaData] = useAtom(figmaDataAtom);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [_, setFigmaTestCases] = useAtom(testCaseResponseAtom);

  // New Jotai atoms for persistent state
  const [selectedPage, setSelectedPage] = useAtom(selectedPageAtom);
  const [frames] = useAtom(framesAtom);
  const [loadingImages, setLoadingImages] = useAtom(loadingImagesAtom);
  const [isFramesLoading, setIsFramesLoading] = useAtom(framesLoadingAtom);
  const [selectedPageId] = useAtom(selectedPageIdAtom);
  const [generatingTestCases, setGeneratingTestCases] = useState<
    Record<string, boolean>
  >({});
  const [isGeneratingGlobal, setIsGeneratingGlobal] = useState(false);
  const [isFlowMode, setIsFlowMode] = useAtom(isFlowModeAtom);
  const [selectedFramesForFlow, setSelectedFramesForFlow] = useAtom(
    selectedFramesForFlowAtom
  );
  const [showFlowBuilder, setShowFlowBuilder] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [flowFrames, setFlowFrames] = useState<FlowFrame[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [flowDescription, setFlowDescription] = useState('');
  const [frameContexts, setFrameContexts] = useState<Record<string, string>>(
    {}
  );
  const [contextDialogOpen, setContextDialogOpen] = useState(false);
  const [currentContextFrame, setCurrentContextFrame] = useState<string | null>(
    null
  );
  const [currentGeneratingFrame, setCurrentGeneratingFrame] = useState<{
    name: string;
    imageUrl: string;
  } | null>(null);
  const [figmaFileKey, setFigmaFileKey] = useState<string>('');
  const [user, setUser] = useState<{
    name: string;
    email: string;
    avatar: string;
    _id: string;
    createdAt: string;
    updatedAt: string;
    __v: number;
  } | null>(null);
  const router = useRouter();

  useEffect(() => {
    const userCookie = Cookies.get('user');
    if (userCookie) {
      try {
        setUser(JSON.parse(userCookie));
      } catch (error) {
        console.error('Failed to parse user cookie', error);
      }
    }
  }, []);

  useEffect(() => {
    const loadFigmaDataFromCookies = async () => {
      if (!user?._id) return;

      const figmaAccessToken: string = Cookies.get('figmaAccessToken') || '';
      const figmaFileKey: string = Cookies.get('figmaFileKey') || '';
      setFigmaFileKey(figmaFileKey);

      const isDataAvailable =
        figmaAccessToken && figmaFileKey && !figmaData?.pages;
      if (!isDataAvailable) return;

      try {
        const response = await openApiRequest<{
          figmaFileName: string;
          success: boolean;
          pages: Array<{ id: string; name: string }>;
          message: string;
          isTestCaseGenerated: boolean;
        }>({
          method: 'post',
          url: 'api/v1/figma/getFigmaPages',
          data: {
            figmaAccessToken,
            figmaFileKey,
            service: 'figma',
            userId: user._id,
          },
          headers: { 'Content-Type': 'application/json' },
        });

        if (response?.status === 200) {
          setFigmaData({
            figmaAccessToken,
            figmaFileKey,
            figmaFileName: response.data.figmaFileName,
            pages: response.data.pages,
            isTestCaseGenerated: response.data.isTestCaseGenerated,
            selectedPageId: '',
          });
        } else {
          toast.error(response.data.message);
        }
      } catch (error) {
        console.error('Error reloading Figma data:', error);
      }
    };

    loadFigmaDataFromCookies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, setFigmaData]);

  // Auto-load the last selected page when figma data is available
  useEffect(() => {
    if (
      figmaData?.pages &&
      selectedPage?.pageId &&
      !selectedPage.frames.length
    ) {
      // Check if the selected page still exists in the current figma data
      const pageExists = figmaData.pages.some(
        (page) => page.id === selectedPage.pageId
      );
      if (pageExists) {
        handlePageClick(selectedPage.pageId, selectedPage.pageName, false);
      } else {
        // Clear invalid selected page
        setSelectedPage(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [figmaData?.pages, selectedPage?.pageId]);

  const handlePageClick = async (
    pageId: string,
    pageName?: string,
    showToast: boolean = true
  ) => {
    if (!figmaData?.figmaFileKey || !figmaData?.figmaAccessToken || !pageId) {
      console.warn('Missing required Figma data or user ID');
      return;
    }

    // If this page is already selected and has frames, don't reload
    if (selectedPage?.pageId === pageId && selectedPage.frames.length > 0) {
      return;
    }

    const currentPageName =
      pageName ||
      figmaData.pages?.find((p) => p.id === pageId)?.name ||
      'Unknown Page';

    setIsFramesLoading(true);

    // Set the selected page immediately for UI feedback
    setSelectedPage({
      pageId,
      pageName: currentPageName,
      frames: [],
      lastUpdated: Date.now(),
    });

    try {
      const payload = {
        pageId,
        figmaAccessToken: figmaData.figmaAccessToken,
        figmaFileKey: figmaData.figmaFileKey,
      };

      const response = await openApiRequest<GetFramesResponse>({
        method: 'post',
        url: 'api/v1/figma/getFigmaFrameByPageId',
        data: payload,
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response?.status === 200) {
        const newFrames = response?.data?.frames || [];
        console.log(
          `Loaded ${newFrames.length} frames for page: ${currentPageName}`
        );

        // Check if frames have imageUrl
        const framesWithoutImage = newFrames.filter((f) => !f.imageUrl);
        if (framesWithoutImage.length > 0) {
          console.warn(
            `${framesWithoutImage.length} frames missing imageUrl:`,
            framesWithoutImage.map((f) => f.name)
          );
        }

        // Update loading states for images
        const newLoadingState: Record<string, boolean> = {};
        newFrames.forEach((frame) => {
          newLoadingState[frame.id] = true;
        });
        setLoadingImages(newLoadingState);

        // Safety timeout: Stop loading after 10 seconds for any frames that haven't loaded
        setTimeout(() => {
          setLoadingImages((prev) => {
            const updated = { ...prev };
            newFrames.forEach((frame) => {
              if (updated[frame.id] !== false) {
                console.warn(`Image timeout for frame: ${frame.name}`);
                updated[frame.id] = false;
              }
            });
            return updated;
          });
        }, 10000); // 10 second timeout

        // Update the selected page with frames
        setSelectedPage({
          pageId,
          pageName: currentPageName,
          frames: newFrames,
          lastUpdated: Date.now(),
        });

        if (showToast) {
          toast.success(
            `Loaded ${newFrames.length} frames from ${currentPageName}`
          );
        }
      } else {
        toast.error('Failed to fetch frames');
        console.warn('Failed to fetch frames');
      }
    } catch (error) {
      console.error('Error fetching frames:', error);
      toast.error('Error loading frames');
    } finally {
      setIsFramesLoading(false);
    }
  };

  const handleViewExistingTestCases = async (frameId: string) => {
    const figmaFileKey: string = Cookies.get('figmaFileKey') || '';
    try {
      // Fetch existing test cases for this frame
      const response = await openApiRequest<{
        success: boolean;
        count: number;
        data: TestCaseResponseArray;
      }>({
        method: 'get',
        url: `api/v1/figma/getTestCasesByFigmaDetails?figmaFrameId=${frameId}&figmaFileKey=${figmaFileKey}`,
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('Existing test cases:', response);

      if (response?.status === 200) {
        console.log('Existing test cases inside:', response);

        if (
          response.data &&
          response.data.success &&
          response.data.data &&
          Array.isArray(response.data.data)
        ) {
          setFigmaTestCases(response.data.data);
          router.replace('/figma-test-case-result');
          toast.success('Test cases loaded successfully');
        } else {
          toast.error('No test cases found for this frame');
        }
      } else {
        toast.error('Failed to load test cases');
      }
    } catch (error) {
      console.error('Error loading test cases:', error);
      toast.error('Error loading test cases');
    }
  };

  const handelViewTestCases = async (
    imageUrl: string,
    frameId: string,
    frameName: string
  ) => {
    if (!imageUrl) {
      console.warn('Image URL is required to generate test cases.');
      return;
    }

    // Prevent multiple simultaneous generations
    if (isGeneratingGlobal) {
      toast.warning(
        'Please wait for the current test case generation to complete.'
      );
      return;
    }

    setGeneratingTestCases((prev) => ({ ...prev, [frameId]: true }));
    setIsGeneratingGlobal(true);
    setCurrentGeneratingFrame({ name: frameName, imageUrl });

    try {
      const response = await openApiRequest<
        | {
            success: boolean;
            count: number;
            data: TestCaseResponseArray;
          }
        | {
            testCases: TestCaseResponseArray;
          }
      >({
        method: 'post',
        url: 'api/v1/figma/generateTestCasesForFigma',
        data: {
          imageUrl,
          userId: user?._id,
          figmaFrameId: frameId,
          figmaFileKey: figmaFileKey,
        },
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response?.status === 200) {
        try {
          // Handle both new and old response formats
          let testCases: TestCaseResponseArray = [];

          if (
            response.data &&
            'data' in response.data &&
            Array.isArray(response.data.data)
          ) {
            // New format with success, count, data wrapper
            testCases = response.data.data;
          } else if (
            response.data &&
            'testCases' in response.data &&
            Array.isArray(response.data.testCases)
          ) {
            // Old format with direct testCases array
            testCases = response.data.testCases;
          }

          if (testCases.length > 0) {
            setFigmaTestCases(testCases);
          } else {
            toast.warning(
              'Test case format may not be optimal. Check console for details.'
            );
          }
        } catch (error) {
          console.error('Error parsing test case response:', error);
          toast.error('Error parsing test case data');
          return;
        }
        // Update the frame's isTestCaseGenerated status
        setSelectedPage((prevPage) => {
          if (!prevPage) return prevPage;

          const updatedFrames = prevPage.frames.map((f) =>
            f.id === frameId ? { ...f, isTestCaseGenerated: true } : f
          );

          return {
            ...prevPage,
            frames: updatedFrames,
            lastUpdated: Date.now(),
          };
        });

        console.log('Test cases generated successfully');
        router.replace('/figma-test-case-result');
        toast.success('Test cases generated successfully');
      } else {
        toast.error('Failed to generate test cases');
      }
    } catch (error) {
      console.error('Error generating test cases:', error);
      toast.error('Error generating test cases');
    } finally {
      setGeneratingTestCases((prev) => ({ ...prev, [frameId]: false }));
      setIsGeneratingGlobal(false);
      setCurrentGeneratingFrame(null);
    }
  };

  // Flow mode handlers
  const toggleFlowMode = () => {
    setIsFlowMode(!isFlowMode);
    if (!isFlowMode) {
      // Entering flow mode
      setSelectedFramesForFlow(new Set());
      setFlowFrames([]);
      setFlowDescription('');
      toast.info('Flow mode activated. Select frames to create a flow.');
    } else {
      // Exiting flow mode
      setSelectedFramesForFlow(new Set());
      toast.info('Flow mode deactivated.');
    }
  };

  const toggleFrameSelection = (frame: Frame) => {
    setSelectedFramesForFlow((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(frame.id)) {
        newSet.delete(frame.id);
      } else {
        newSet.add(frame.id);
      }
      return newSet;
    });
  };

  const handleCreateFlow = () => {
    if (selectedFramesForFlow.size === 0) {
      toast.warning('Please select at least one frame to create a flow.');
      return;
    }

    const selectedFrames = frames.filter((f) =>
      selectedFramesForFlow.has(f.id)
    );

    // Initialize flow frames
    const initialFlowFrames: FlowFrame[] = selectedFrames.map(
      (frame, index) => ({
        frame,
        context: frameContexts[frame.id] || '',
        order: index + 1,
      })
    );

    setFlowFrames(initialFlowFrames);
    setShowFlowBuilder(true);
  };

  const handleGenerateFlowTestCases = async (
    flowFrames: FlowFrame[],
    description: string
  ) => {
    if (flowFrames.length === 0) {
      toast.error('No frames in the flow');
      return;
    }

    setIsGeneratingGlobal(true);
    setCurrentGeneratingFrame({
      name: `Flow: ${flowFrames.length} frames`,
      imageUrl: flowFrames[0].frame.imageUrl,
    });

    try {
      const flowData = {
        userId: user?._id,
        figmaFileKey: figmaFileKey,
        flowDescription: description,
        frames: flowFrames.map((ff) => ({
          frameId: ff.frame.id,
          frameName: ff.frame.name,
          imageUrl: ff.frame.imageUrl,
          context: ff.context,
          order: ff.order,
        })),
      };

      const response = await openApiRequest<{
        success: boolean;
        count: number;
        data: TestCaseResponseArray;
      }>({
        method: 'post',
        url: 'api/v1/figma/generateTestCasesFromFlow',
        data: flowData,
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response?.status === 200 && response.data.success) {
        setFigmaTestCases(response.data.data);
        toast.success('Flow test cases generated successfully');
        router.replace('/figma-test-case-result');

        // Reset flow state
        setShowFlowBuilder(false);
        setIsFlowMode(false);
        setSelectedFramesForFlow(new Set());
        setFlowFrames([]);
        setFlowDescription('');
      } else {
        toast.error('Failed to generate test cases from flow');
      }
    } catch (error) {
      console.error('Error generating flow test cases:', error);
      toast.error('Error generating test cases from flow');
    } finally {
      setIsGeneratingGlobal(false);
      setCurrentGeneratingFrame(null);
    }
  };

  const handleUpdateFrameContext = (frameId: string, context: string) => {
    setFrameContexts((prev) => ({ ...prev, [frameId]: context }));
  };

  const handleOpenContextDialog = (frameId: string) => {
    setCurrentContextFrame(frameId);
    setContextDialogOpen(true);
  };

  const handleSaveContext = (context: string) => {
    if (currentContextFrame) {
      handleUpdateFrameContext(currentContextFrame, context);
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      {/* Full Screen Generation Overlay */}
      {isGeneratingGlobal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="animate-in fade-in-0 zoom-in-95 duration-500 flex flex-col items-center space-y-8 rounded-sm bg-white p-10 shadow-xl max-w-2xl mx-4">
            {/* Frame Preview */}
            <div className="relative h-64 w-96 overflow-hidden rounded-xl border-2 border-gray-200 shadow-lg bg-gray-50">
              <Image
                src={currentGeneratingFrame?.imageUrl || ''}
                alt={currentGeneratingFrame?.name || 'Frame'}
                fill
                className="object-contain"
                priority
              />
            </div>

            {/* Loading Animation */}
            <div className="flex flex-col items-center space-y-4">
              <div className="relative">
                <Loader size="small" />
                <div className="absolute inset-0 animate-ping rounded-full bg-blue-400 opacity-20"></div>
              </div>

              {/* Text Content */}
              <div className="text-center max-w-md">
                <h3 className="text-2xl font-bold text-gray-900 tracking-tight">
                  Generating Test Cases
                </h3>
                <div className="mt-4 space-y-2">
                  <p className="text-base text-gray-700 leading-relaxed">
                    Creating comprehensive test cases for
                  </p>
                  <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-full border border-blue-100">
                    <span className="text-sm font-semibold text-blue-700 truncate max-w-xs">
                      {currentGeneratingFrame?.name}
                    </span>
                  </div>
                </div>
                <p className="mt-4 text-sm text-gray-500 font-medium">
                  Please wait while we analyze your design...
                </p>
              </div>

              {/* Progress Dots */}
              {/* <div className="flex space-x-1">
                <div className="h-2 w-2 animate-bounce rounded-full bg-purple-400 [animation-delay:-0.3s]"></div>
                <div className="h-2 w-2 animate-bounce rounded-full bg-purple-400 [animation-delay:-0.15s]"></div>
                <div className="h-2 w-2 animate-bounce rounded-full bg-purple-400"></div>
              </div> */}
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <FigmaFramesTopBar />
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="flex h-full w-1/4 flex-col overflow-hidden border-r p-3">
          {/* Static Top Info */}
          <div className="flex flex-col items-center">
            <div className="mt-1 flex items-center justify-center px-5 py-1">
              <Image
                src="/icon/figma-icon.svg"
                width={28}
                height={28}
                alt="Figma Logo"
              />
            </div>
            <h3 className="text-md mt-3 text-center font-semibold">
              Select Page from Figma File
            </h3>
            <p className="mt-1 w-[80%] text-center text-xs font-medium">
              We found {figmaData?.pages?.length ?? 0} pages from Figma File{' '}
              <span className="font-bold">{figmaData?.figmaFileName}</span> you
              have shared.
            </p>
          </div>

          {/* Scrollable Pages List */}
          <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-2">
            {figmaData?.pages?.map((page, index) => {
              const isActive = selectedPageId === page.id;
              const isLoading = isFramesLoading && selectedPageId === page.id;

              return (
                <Button
                  key={index}
                  variant={isActive ? 'default' : 'outline'}
                  className={`group flex w-full cursor-pointer justify-between text-xs transition-all duration-200 ${
                    isActive
                      ? 'bg-[#7F56D9] text-white hover:bg-[#6B46C1] border-[#7F56D9]'
                      : 'hover:border-[#7F56D9] hover:text-[#7F56D9]'
                  } ${isLoading ? 'opacity-75 cursor-not-allowed' : ''}`}
                  onClick={() => handlePageClick(page?.id, page?.name)}
                  disabled={isLoading}
                >
                  <span className="flex items-center gap-2">
                    {isLoading && (
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
                    )}
                    {page?.name}
                  </span>
                  <span
                    className={`translate-x-[-5px] opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 ${
                      isActive ? 'text-white' : 'text-[#7F56D9]'
                    }`}
                  >
                    <MoveRight className="h-4 w-4" />
                  </span>
                </Button>
              );
            })}
          </div>
        </aside>

        {/* Right Preview Section */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Header with selected page info */}
          {selectedPage && (
            <div className="mb-4 rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 p-4 border border-blue-100">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {selectedPage.pageName}
                  </h2>
                  <p className="text-sm text-gray-600">
                    {frames.length} frame{frames.length !== 1 ? 's' : ''}{' '}
                    available
                  </p>
                </div>
                {isFramesLoading && <Loader size="small" />}
              </div>
            </div>
          )}

          {/* Flow Mode Controls */}
          {selectedPage && frames.length > 0 && (
            <div className="mb-4 flex items-center justify-between gap-4 rounded-lg bg-white border border-gray-200 p-4">
              <div className="flex items-center gap-3">
                <Button
                  variant={isFlowMode ? 'default' : 'outline'}
                  onClick={toggleFlowMode}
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
                      {selectedFramesForFlow.size} frame
                      {selectedFramesForFlow.size !== 1 ? 's' : ''} selected
                    </span>
                    {selectedFramesForFlow.size > 0 && (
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
                  💡 Click frames to select them for your flow
                </div>
              )}
            </div>
          )}

          <div className="mt-3 grid auto-rows-auto grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
            {isFramesLoading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <Card
                  key={index}
                  className="animate-shimmer relative h-[260px] w-full overflow-hidden rounded-md bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200"
                >
                  <div className="relative h-full w-full">
                    <div className="bg-opacity-80 absolute bottom-0 left-0 flex h-12 w-full items-center justify-between bg-white px-3">
                      <div className="h-4 w-24 animate-pulse rounded bg-gray-300"></div>
                      <div className="h-6 w-16 animate-pulse rounded bg-gray-300"></div>
                    </div>
                  </div>
                </Card>
              ))
            ) : frames.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center h-40 text-gray-500">
                <div className="text-center">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {selectedPage
                      ? 'No frames found'
                      : 'Select a page to view frames'}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {selectedPage
                      ? `The page "${selectedPage.pageName}" doesn't contain any frames.`
                      : 'Choose a page from the sidebar to see its frames and generate test cases.'}
                  </p>
                </div>
              </div>
            ) : (
              frames.map((frame) => {
                const isSelected = selectedFramesForFlow.has(frame.id);
                return (
                  <Card
                    key={frame.id}
                    className={`group relative h-[320px] w-full overflow-hidden rounded-md py-4 pt-0 transition-all ${
                      isFlowMode ? 'cursor-pointer hover:shadow-lg' : ''
                    } ${isSelected ? 'ring-4 ring-purple-500 shadow-lg' : ''}`}
                    onClick={() => {
                      if (isFlowMode && loadingImages[frame.id] === false) {
                        toggleFrameSelection(frame);
                      }
                    }}
                  >
                    {/* Image Wrapper */}
                    <div
                      className={`relative h-full w-full overflow-hidden ${loadingImages[frame.id] !== false ? 'animate-shimmer bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200' : ''}`}
                    >
                      {/* Full card shimmer effect while loading */}
                      {loadingImages[frame.id] !== false && (
                        <div className="bg-opacity-80 absolute bottom-0 left-0 z-20 flex h-12 w-full items-center justify-between bg-white px-3">
                          <div className="h-4 w-24 animate-pulse rounded bg-gray-300"></div>
                          <div className="h-6 w-16 animate-pulse rounded bg-gray-300"></div>
                        </div>
                      )}
                      {frame?.imageUrl ? (
                        <Image
                          src={frame.imageUrl}
                          alt={frame?.name}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className={`z-0 object-contain ${loadingImages[frame.id] === false ? 'opacity-100' : 'opacity-0'}`}
                          priority
                          onLoad={() => {
                            console.log(
                              `Image loaded for frame: ${frame.name}`
                            );
                            setLoadingImages((prev) => ({
                              ...prev,
                              [frame.id]: false,
                            }));
                          }}
                          onError={() => {
                            console.error(
                              `Failed to load image for frame: ${frame.name}`,
                              frame.imageUrl
                            );
                            setLoadingImages((prev) => ({
                              ...prev,
                              [frame.id]: false,
                            }));
                          }}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gray-100">
                          <p className="text-sm text-gray-500">
                            No image available
                          </p>
                        </div>
                      )}

                      {/* Checkbox Overlay in Flow Mode */}
                      {isFlowMode && loadingImages[frame.id] === false && (
                        <div className="absolute top-3 right-3 z-20">
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-md border-2 transition-all ${
                              isSelected
                                ? 'bg-purple-600 border-purple-600'
                                : 'bg-white/90 border-gray-300 hover:border-purple-400'
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFrameSelection(frame);
                            }}
                          >
                            {isSelected ? (
                              <CheckSquare className="h-5 w-5 text-white" />
                            ) : (
                              <Square className="h-5 w-5 text-gray-400" />
                            )}
                          </div>
                        </div>
                      )}

                      {/* Hover Overlay with Buttons - Only show when image is loaded and NOT in flow mode */}
                      {!isFlowMode && loadingImages[frame.id] === false && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                          <ImageViewerDialog
                            imageUrl={frame?.imageUrl}
                            imageAlt={frame?.name}
                            title="Image Preview"
                            triggerButton={
                              <Button
                                className="z-10 flex w-48 items-center justify-center gap-2 px-4 py-2"
                                size="sm"
                                variant="outline"
                              >
                                <Eye className="text-neutral-300" /> View Screen
                              </Button>
                            }
                          />

                          <Button
                            className="flex w-48 items-center justify-center gap-2"
                            size="sm"
                            variant={
                              frame.isTestCaseGenerated
                                ? 'outline'
                                : 'secondary'
                            }
                            onClick={() => {
                              if (frame.isTestCaseGenerated) {
                                handleViewExistingTestCases(frame.id);
                              } else {
                                handelViewTestCases(
                                  frame?.imageUrl,
                                  frame.id,
                                  frame?.name
                                );
                              }
                            }}
                            disabled={isGeneratingGlobal}
                          >
                            {generatingTestCases[frame.id] ? (
                              <>
                                <Spinner size="sm" />
                                <span className="ml-2">Generating...</span>
                              </>
                            ) : frame.isTestCaseGenerated ? (
                              <>
                                <Eye className="h-4 w-4" />
                                <span>View Test Cases</span>
                              </>
                            ) : (
                              <>
                                <MoveRight className="h-4 w-4" />
                                <span>Generate Test Cases</span>
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Bottom Info Bar with Context Input */}
                    <div className="bg-opacity-95 absolute bottom-0 left-0 w-full bg-white px-3 py-2 border-t">
                      <div className="flex items-center justify-between mb-2">
                        <span className="max-w-[180px] truncate text-sm font-medium">
                          {frame?.name}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="px-3 py-0 text-xs"
                        >
                          {frame?.type}
                        </Button>
                      </div>

                      {/* Context Button */}
                      <div className="mt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className={`w-full h-9 justify-start text-xs gap-2 transition-all duration-200 ${
                            frameContexts[frame.id]
                              ? 'border-purple-300 bg-purple-50 hover:bg-purple-100 hover:border-purple-400'
                              : 'border-purple-200 border-dashed bg-white hover:bg-purple-50 hover:border-purple-400 hover:border-solid shadow-sm'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenContextDialog(frame.id);
                          }}
                        >
                          <MessageSquarePlus
                            className={`h-4 w-4 ${frameContexts[frame.id] ? 'text-purple-600' : 'text-purple-500'}`}
                          />
                          {frameContexts[frame.id] ? (
                            <span className="truncate flex-1 text-left text-purple-900 font-medium">
                              {frameContexts[frame.id].substring(0, 25)}
                              {frameContexts[frame.id].length > 25 ? '...' : ''}
                            </span>
                          ) : (
                            <span className="text-purple-600 font-medium">
                              Add context...
                            </span>
                          )}
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Flow Builder Modal */}
      {showFlowBuilder && (
        <FlowBuilder
          selectedFrames={frames.filter((f) => selectedFramesForFlow.has(f.id))}
          onClose={() => setShowFlowBuilder(false)}
          onGenerateTestCases={handleGenerateFlowTestCases}
          isGenerating={isGeneratingGlobal}
        />
      )}

      {/* Context Dialog */}
      <ContextDialog
        isOpen={contextDialogOpen}
        onClose={() => setContextDialogOpen(false)}
        onSave={handleSaveContext}
        initialContext={
          currentContextFrame ? frameContexts[currentContextFrame] || '' : ''
        }
        title="Add Frame Context"
        description="Provide context about this frame to generate more accurate test cases"
        placeholder="Describe what this frame represents, user interactions, expected behavior, or important details...&#10;&#10;Examples:&#10;• Login screen with email/password validation&#10;• Dashboard showing user analytics&#10;• Error modal for failed transactions"
      />
    </div>
  );
}
