'use client';

import { Button } from '@/components/ui/button';
import DropdownMenuList from '@/components/ui/DropdownMenuList';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import CreateManualTestCase from './createManualTestCase';

const options = [
  {
    label: 'Figma Design',
    key: 'GenerateTestCaseFromFigmaDesign',
    checked: true,
  },
  {
    label: 'Jira',
    key: 'GenerateTestCaseFromJira',
  },
  {
    label: 'Screenshot',
    key: 'GenerateTestCaseFromScreenshot',
  },
  {
    label: 'Text',
    key: 'GenerateTestCaseFromText',
    isNew: true,
  },
  {
    label: 'Website',
    key: 'GenerateTestCaseFromWebsite',
    disabled: true,
  },
  {
    label: 'API Collection',
    key: 'GenerateTestcaseFromAPICollection',
    disabled: true,
  },
];
interface TopBarProps {
  onRefresh?: () => void;
  initialShowCreateModal?: boolean;
  onCloseCreateModal?: () => void;
}

export default function TopBar({
  onRefresh,
  initialShowCreateModal = false,
  onCloseCreateModal,
}: TopBarProps) {
  const router = useRouter();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(
    initialShowCreateModal
  );

  useEffect(() => {
    setIsCreateDialogOpen(initialShowCreateModal);
  }, [initialShowCreateModal]);

  const handleOptionsChange = (selectedKey: string) => {
    // Handle the selected option
    if (selectedKey === 'GenerateTestCaseFromFigmaDesign') {
      router.replace('/figma-auth');
    } else if (selectedKey === 'GenerateTestCaseFromJira') {
      router.replace('/jira-Auth');
    } else if (selectedKey === 'GenerateTestCaseFromScreenshot') {
      router.push('/screenshot-test-generator');
    } else if (selectedKey === 'GenerateTestCaseFromText') {
      router.push('/text-to-testcase');
    }
  };

  return (
    <div className="w-full bg-white">
      <div className="flex w-full flex-col gap-2">
        {/* Top Row: Title and Action Buttons */}
        <div className="mt-3 flex w-full flex-col items-center justify-between gap-2.5 border-b border-gray-300 px-4 pb-4 md:flex-row">
          {/* Left Section: Title */}
          <div className="flex items-center gap-2.5 md:flex-1">
            <h1 className="text-xl font-bold whitespace-nowrap text-gray-800">
              Test Cases
            </h1>
          </div>

          <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row md:flex-shrink-0">
            <Button
              variant="outline"
              className="w-full md:w-auto gap-2"
              onClick={() => router.push('/ai-generation-history')}
            >
              <Sparkles className="h-4 w-4" />
              <span className="truncate">AI History</span>
            </Button>
            <DropdownMenuList
              title="Generate Test Case"
              options={options}
              onChange={handleOptionsChange}
              button={
                <Button
                  variant="outline"
                  className="w-full md:w-auto text-sm px-3"
                >
                  <Image
                    src="/icon/magic.svg"
                    width={16}
                    height={16}
                    alt="add"
                    className="flex-shrink-0"
                  />
                  <span className="truncate">Generate Test Case</span>
                  <svg
                    className="ml-2 h-4 w-4 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </Button>
              }
            />
            <Button
              variant="secondary"
              className="w-full md:w-auto"
              onClick={() => setIsCreateDialogOpen(true)}
            >
              Create Test Case
            </Button>
          </div>
        </div>
      </div>

      {/* Create Test Case Modal */}
      {isCreateDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-500/30 backdrop-blur-sm transition-all duration-300"
            onClick={() => {
              setIsCreateDialogOpen(false);
              onCloseCreateModal?.();
            }}
          ></div>

          {/* Modal Content */}
          <div className="relative z-50 w-full max-w-7xl h-[90vh] mx-4 bg-white rounded-lg shadow-xl overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
              <h2 className="text-lg font-semibold text-gray-900">
                Create Manual Test Case
              </h2>
              <button
                onClick={() => {
                  setIsCreateDialogOpen(false);
                  onCloseCreateModal?.();
                }}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-hidden">
              <CreateManualTestCase
                onClose={() => setIsCreateDialogOpen(false)}
                onRefresh={() => {
                  if (onRefresh) {
                    onRefresh();
                  } else {
                    // Fallback: reload the page if refresh function is not available
                    window.location.reload();
                  }
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
