'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  activeHistoryItemAtom,
  figmaDataAtom,
} from '@/context/figmaAtoms/figmaAtom';
import { closeApiRequest, openApiRequest } from '@/utils/api-resolver/api';
import { getCurrentUser, User } from '@/utils/userUtils';
import { useAtom, useSetAtom } from 'jotai';
import Cookies from 'js-cookie';
import { Plus } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState, useCallback } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import FigmaTopBar from './figma-top-bar';
import FigmaButton from './figmaButton';
import { InputWithDropdown } from './inputWithDropdown';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// Define the form data type
type FigmaFormData = {
  figmaAccessToken: string;
  figmaFileKey: string;
};

// Define the figma history item type
type FigmaHistoryItem = {
  id: string;
  name: string;
  figmaFileKey: string;
  figmaAccessToken: string;
  connectionType: string;
  createdAt: string;
  lastUsed: string;
};

// Define the API response type
type FigmaHistoryResponse = {
  success: boolean;
  connections: FigmaHistoryItem[];
};

export default function FigmaAuth() {
  const [savedTokens, setSavedTokens] = useState<string[]>([]);
  const [LoginLoading, setLoginLoading] = useState(false);
  const [figmaHistory, setFigmaHistory] = useState<FigmaHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [activeHistoryId, setActiveHistoryId] = useAtom(activeHistoryItemAtom);
  const [historyItemLoading, setHistoryItemLoading] = useState<string | null>(
    null
  );
  const [isAddNewFileActive, setIsAddNewFileActive] = useState(false);
  const setFigmaData = useSetAtom(figmaDataAtom);
  const [user, setUser] = useState<User | null>(null);

  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FigmaFormData>({
    defaultValues: {
      figmaAccessToken: '',
      figmaFileKey: '',
    },
  });

  // Function to fetch figma history
  const getFigmaHistory = useCallback(async () => {
    try {
      setHistoryLoading(true);
      const response = await closeApiRequest<FigmaHistoryResponse>({
        method: 'get',
        url: '/api/v1/figma/getFigmaConnectionsHistory',
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('Response: Response Response', response);

      if (response?.success && response.connections) {
        setFigmaHistory(response.connections);
      } else {
        console.log('Failed to fetch figma history');
      }
    } catch (error) {
      console.error('Error fetching figma history:', error);
    } finally {
      setHistoryLoading(false);
    }
  }, [setFigmaHistory]);

  useEffect(() => {
    // Use the utility function to get the current user
    const currentUser = getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
      // Fetch figma history when user is available
      getFigmaHistory();
    }
  }, [getFigmaHistory]);

  // Effect to set active history item based on current cookies when history loads
  useEffect(() => {
    if (figmaHistory.length > 0) {
      const currentFileKey = Cookies.get('figmaFileKey');
      const currentAccessToken = Cookies.get('figmaAccessToken');

      if (currentFileKey && currentAccessToken) {
        const matchingItem = figmaHistory.find(
          (item) =>
            item.figmaFileKey === currentFileKey &&
            item.figmaAccessToken === currentAccessToken
        );

        if (matchingItem) {
          // Only set if it's different from current active item
          if (activeHistoryId !== matchingItem.id) {
            setActiveHistoryId(matchingItem.id);
            setIsAddNewFileActive(false);
          }
        } else if (activeHistoryId) {
          // Clear active state if no matching item found
          setActiveHistoryId(null);
        }
      } else if (activeHistoryId) {
        // Clear active state if no cookies found
        setActiveHistoryId(null);
      }
    }
  }, [figmaHistory, activeHistoryId, setActiveHistoryId]);

  // Function to handle history item click
  const handleHistoryItemClick = async (item: FigmaHistoryItem) => {
    try {
      setActiveHistoryId(item.id);
      setIsAddNewFileActive(false);
      setHistoryItemLoading(item.id);

      // Call onSubmit with the stored credentials
      await onSubmit({
        figmaAccessToken: item.figmaAccessToken,
        figmaFileKey: item.figmaFileKey,
      });
    } catch (error) {
      console.error('Error processing history item:', error);
      // Reset active state on error
      setActiveHistoryId(null);
    } finally {
      setHistoryItemLoading(null);
    }
  };

  // Function to handle "Add New File" button click
  const handleAddNewFileClick = () => {
    setActiveHistoryId(null);
    setIsAddNewFileActive(true);
    // Reset form fields
    control._reset({
      figmaAccessToken: '',
      figmaFileKey: '',
    });
  };

  // Form submission handler
  const onSubmit = async (data: FigmaFormData) => {
    try {
      setLoginLoading(true);
      const response = await openApiRequest<{
        figmaFileName: string;
        sucess: boolean;
        pages: Array<{
          id: string;
          name: string;
        }>;
      }>({
        method: 'post',
        url: 'api/v1/figma/getFigmaPages',
        data: { ...data, service: 'figma', userId: user?._id },
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('res', response);

      if (response?.status === 200) {
        const responseData = response.data;

        setFigmaData({
          figmaAccessToken: data.figmaAccessToken,
          figmaFileKey: data.figmaFileKey,
          figmaFileName: responseData.figmaFileName,
          pages: responseData.pages,
          isTestCaseGenerated: false,
          selectedPageId: '',
        });
        Cookies.set('figmaAccessToken', data.figmaAccessToken, { expires: 7 });
        Cookies.set('figmaFileKey', data.figmaFileKey, { expires: 7 });
        toast.success('Successfully fetched Figma pages');

        // Refresh history to include the new entry
        // await getFigmaHistory();

        // The active item will be set by the useEffect when history updates

        router.replace('/figma-frames');
      } else {
        toast.error('Something went wrong with the request');
      }
    } catch (error) {
      console.log(error);
    } finally {
      if (
        data.figmaAccessToken &&
        !savedTokens.includes(data.figmaAccessToken)
      ) {
        setSavedTokens((prev) => [...prev, data.figmaAccessToken]);
      }
      setLoginLoading(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-[#FAFAFA] overflow-hidden">
      {/* Top Bar */}
      <FigmaTopBar />

      {/* Main Content - Sidebar + Form */}
      <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
        {/* Sidebar */}
        <aside className="w-full md:w-1/3 lg:w-1/4 h-auto md:h-full flex-shrink-0 border-r overflow-y-auto p-2 md:p-3">
          <div className="flex flex-col items-center py-2">
            <Image
              src="/icon/figma-icon.svg"
              width={25}
              height={25}
              alt="Figma Logo"
              className="mx-auto"
            />
            <h3 className="text-md mt-2 font-semibold">Recent Files</h3>
          </div>
          <p className="mt-1 text-center text-xs text-gray-600">
            {historyLoading
              ? 'Loading recent files...'
              : `We found ${figmaHistory.length} recent files from previous sessions.`}
          </p>
          <ul className="mt-4 md:mt-8 w-full space-y-2 px-2">
            {/* Add New File Button */}
            <FigmaButton
              IconComponent={<Plus className="text-[#7F56D9]" />}
              fileName="Add New File"
              fileId="new"
              onClick={handleAddNewFileClick}
              isActive={isAddNewFileActive}
            />

            {/* Dynamic History Items */}
            {historyLoading ? (
              <div className="flex items-center justify-center py-4">
                <div className="text-xs text-gray-500">Loading...</div>
              </div>
            ) : figmaHistory.length > 0 ? (
              figmaHistory
                .slice(0, 4)
                .map((item) => (
                  <FigmaButton
                    key={item.id}
                    fileName={item.name}
                    fileId={item.figmaFileKey}
                    onClick={() => handleHistoryItemClick(item)}
                    isActive={activeHistoryId === item.id}
                    isLoading={historyItemLoading === item.id}
                  />
                ))
            ) : (
              <div className="flex items-center justify-center py-4">
                <div className="text-xs text-gray-500">
                  No recent files found
                </div>
              </div>
            )}
          </ul>
        </aside>

        {/* Main Auth Form Section */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <Card className="w-full max-w-4xl mx-auto rounded-xl p-4 md:p-6 lg:p-8 shadow-xs">
            {/* Logo and Header */}
            <div className="text-center">
              <div className="flex justify-center mb-2">
                <Image
                  src="/icon/figma-icon.svg"
                  width={28}
                  height={28}
                  alt="Figma Logo"
                  className="mx-auto"
                />
              </div>
              <h2 className="text-xl font-semibold text-gray-800">
                Figma to Test Case Generator
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Connect your Figma account to generate test cases
              </p>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="mx-auto w-full max-w-md space-y-4 md:space-y-6"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Figma Personal Access Token
                  </label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-[300px] p-3 text-sm">
                        <p>Get your Personal Access Token from Figma:</p>
                        <ol className="list-decimal pl-5 mt-2 space-y-1">
                          <li>
                            Go to{' '}
                            <a
                              href="https://www.figma.com/settings/account"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline"
                            >
                              Figma Account Settings
                            </a>
                          </li>
                          <li>Scroll to &quot;Personal access tokens&quot;</li>
                          <li>Click &quot;Create a new access token&quot;</li>
                          <li>Name it and create</li>
                          <li>Copy the token (you won&apos;t see it again)</li>
                        </ol>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <span className="text-[#7F56D9]">*</span>
                </div>
                <Controller
                  name="figmaAccessToken"
                  control={control}
                  rules={{ required: 'API Token is required' }}
                  render={({ field }) => (
                    <InputWithDropdown
                      options={savedTokens}
                      isLoading={LoginLoading}
                      placeholder="Select or type your API token..."
                      {...field}
                    />
                  )}
                />
                {errors.figmaAccessToken && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.figmaAccessToken.message}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Figma File Key
                  </label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="w-[360px] p-3 text-sm">
                        <p>To find your Figma File Key:</p>
                        <ol className="list-decimal pl-5 mt-2 space-y-1">
                          <li>Open your Figma design file in the browser</li>
                          <li>{`Check the URL in your browser's address bar`}</li>
                          <li>
                            Look for:{' '}
                            <code className="font-mono text-xs break-all">
                              https://www.figma.com/file/YOUR_FILE_KEY/file-name
                            </code>
                          </li>
                          <li>
                            The part that says{' '}
                            <code className="font-semibold">YOUR_FILE_KEY</code>{' '}
                            is what you need to enter
                          </li>
                        </ol>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <span className="text-[#7F56D9]">*</span>
                </div>
                <Controller
                  name="figmaFileKey"
                  control={control}
                  rules={{ required: 'File Key is required' }}
                  render={({ field }) => (
                    <Input
                      type="text"
                      placeholder="Enter Figma File Key"
                      className="w-full"
                      {...field}
                    />
                  )}
                />
                {errors.figmaFileKey && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.figmaFileKey.message}
                  </p>
                )}
              </div>

              <div className="flex justify-center pt-4 md:pt-6">
                <Button
                  type="submit"
                  variant="secondary"
                  className="w-full md:w-auto min-w-[200px]"
                >
                  {LoginLoading ? `Fetching...` : `Fetch Pages`}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
