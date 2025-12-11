'use client'; // Ensures this runs only on the client

import GlobalLoader from '@/components/custom/globalLoader';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AppSidebar } from '@/layouts/app-sidebar';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

function PrivateLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [defaultOpen, setDefaultOpen] = useState(false);

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) {
      router.replace('/signup');
      return;
    }

    setLoading(false);

    // Fetch sidebar state from cookies, default to true if no cookie exists
    const sidebarState = Cookies.get('sidebar_state');
    setDefaultOpen(
      sidebarState === null || sidebarState === undefined
        ? true
        : sidebarState === 'true'
    );
  }, [router]);

  if (loading) {
    return <GlobalLoader />;
  }

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <div className="flex h-screen w-screen fixed inset-0 overflow-hidden bg-[#FAFAFA]">
        <AppSidebar />
        <div className="relative flex-1 flex flex-col min-h-0">
          <main className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto overflow-x-hidden">
              <div className="min-h-full w-full">{children}</div>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

export default PrivateLayout;
