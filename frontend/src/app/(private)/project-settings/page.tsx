'use client';

import Loader from '@/components/custom/loder';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getCurrentProjectId } from '@/utils/userUtils';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import AIConfigForm from './_components/ai-config/aiTab';
import MembersTable from './_components/members/membersTab';
import ProjectTab from './_components/project/projectTab';
import TestCaseTab from './_components/test-cases/testCasesTab';
import TestRunSettings from './_components/test-run/testRun';

export default function ProjectSettingsTab() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  // Check if project ID exists on mount
  useEffect(() => {
    const projectId = getCurrentProjectId();
    if (!projectId) {
      toast.error('No project selected');
      router.push('/dashboard');
    } else {
      setIsLoading(false);
    }
  }, [router]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader size="small" />
      </div>
    );
  }

  return (
    <Tabs defaultValue="project-settings" className="w-full">
      {/* Top Bar with Tabs */}
      <div className="w-full bg-white px-6 pt-6 pb-4">
        <div className="h-full flex flex-col">
          <h1 className="text-3xl font-semibold text-gray-900 mb-6">
            Settings
          </h1>
          <div className="w-full">
            <TabsList className="bg-transparent border-0 rounded-none p-0 h-5 w-fit space-x-2">
              <TabsTrigger
                value="project-settings"
                className="bg-transparent text-gray-600 data-[state=active]:text-[#6941C6] rounded-none px-4 py-2 text-base font-semibold transition-colors shadow-none h-10 min-w-[120px]"
                style={{ lineHeight: '20px', letterSpacing: '0%' }}
              >
                Project Settings
              </TabsTrigger>
              <TabsTrigger
                value="members"
                className="bg-transparent text-gray-600 data-[state=active]:text-[#6941C6] rounded-none px-4 py-2 text-base font-semibold transition-colors shadow-none h-10 min-w-[120px]"
                style={{ lineHeight: '24px', letterSpacing: '0%' }}
              >
                Members
              </TabsTrigger>
              {/* AI Configuration */}
              <TabsTrigger
                value="ai-configuration"
                className="bg-transparent text-gray-600 data-[state=active]:text-[#6941C6] rounded-none px-4 py-2 text-base font-semibold transition-colors shadow-none h-10 min-w-[120px]"
              >
                AI Configuration
              </TabsTrigger>
              <TabsTrigger
                value="test-cases"
                className="bg-transparent text-gray-600 data-[state=active]:text-[#6941C6] rounded-none px-4 py-2 text-base font-semibold transition-colors shadow-none h-10 min-w-[120px]"
              >
                Test Case
              </TabsTrigger>
              <TabsTrigger
                value="test-run"
                className="bg-transparent text-gray-600 data-[state=active]:text-[#6941C6] rounded-none px-4 py-2 text-base font-semibold transition-colors shadow-none h-10 min-w-[120px]"
              >
                Test Run
              </TabsTrigger>
            </TabsList>
          </div>
        </div>
      </div>

      {/* Tab Contents */}
      <ProjectTab />

      <TabsContent value="members">
        <MembersTable />
      </TabsContent>

      <TabsContent value="ai-configuration">
        <AIConfigForm />
      </TabsContent>

      <TabsContent value="test-cases">
        <div className="p-6 text-center text-muted-foreground">
          <TestCaseTab />
        </div>
      </TabsContent>

      <TabsContent value="test-run">
        <div className="p-6 text-center text-muted-foreground">
          <TestRunSettings />
        </div>
      </TabsContent>
    </Tabs>
  );
}
