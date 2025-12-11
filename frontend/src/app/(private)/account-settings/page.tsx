'use client';

import Loader from '@/components/custom/loder';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getCurrentProjectId } from '@/utils/userUtils';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import AccountSettingsTab from './_components/accountSettingsTab';
import NotificationSettings from './_components/NotificationSettingsTab';
import ProfileSettingsTab from './_components/profileSettingsTab';
// import MembersTable from './_components/members/membersTab';
// import ProjectTab from './_components/project/projectTab';

export default function AccountSettings() {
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
    <Tabs defaultValue="profile-settings" className="w-full">
      {/* Top Bar with Tabs */}
      <div className="w-full bg-white px-4 py-4">
        <div className="flex flex-col space-y-4">
          <h1 className="text-3xl font-semibold text-gray-900">Account Settings</h1>
          <div className="w-full">
            <TabsList className="bg-gray-50 border-0 rounded-lg p-1 h-12 w-fit">
              <TabsTrigger
                value="profile-settings"
                className="bg-transparent data-[state=active]:bg-white data-[state=active]:text-purple-700 data-[state=active]:shadow-sm rounded-md py-2 px-6 text-sm font-medium transition-all h-10 min-w-[140px]"
              >
                Profile Settings
              </TabsTrigger>
              <TabsTrigger
                value="notification-settings"
                className="bg-transparent data-[state=active]:bg-white data-[state=active]:text-purple-700 data-[state=active]:shadow-sm rounded-md py-2 px-6 text-sm font-medium transition-all h-10 min-w-[160px]"
              >
                Notification Settings
              </TabsTrigger>
              <TabsTrigger
                value="account-settings"
                className="bg-transparent data-[state=active]:bg-white data-[state=active]:text-purple-700 data-[state=active]:shadow-sm rounded-md py-2 px-6 text-sm font-medium transition-all h-10 min-w-[140px]"
              >
                Account Settings
              </TabsTrigger>
            </TabsList>
          </div>
        </div>
      </div>

      {/* Tab Contents */}
      <TabsContent
        value="profile-settings"
        className="flex justify-center py-6"
      >
        {/* <MembersTable /> */}
        <ProfileSettingsTab />
      </TabsContent>

      {/* <TabsContent value="members"><MembersTable /></TabsContent> */}

      <TabsContent value="notification-settings" className="py-6">
        <NotificationSettings />
      </TabsContent>

      <TabsContent value="account-settings">
        <AccountSettingsTab />
      </TabsContent>
    </Tabs>
  );
}
