'use client';

import {
  AudioWaveform,
  ChevronLeft,
  ChevronRight,
  Command,
  GalleryVerticalEnd,
} from 'lucide-react';
import * as React from 'react';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { User, getCurrentUser } from '@/utils/userUtils';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { NavMain } from './nav-main';
import { NavProjects } from './nav-projects';
import { NavUser } from './nav-user';
import { ProjectSelect } from './project-select';
import { TeamSwitcher } from './team-switcher';

// This is sample data.
const data = {
  user: {
    name: 'Ravikant Sanepara',
    email: 'm@example.com',
    avatar: '/images/avatar.svg',
  },
  teams: [
    {
      name: 'Acme Inc',
      logo: GalleryVerticalEnd,
      plan: 'Enterprise',
    },
    {
      name: 'Acme Corp.',
      logo: AudioWaveform,
      plan: 'Startup',
    },
    {
      name: 'Evil Corp.',
      logo: Command,
      plan: 'Free',
    },
  ],
  navMain: [
    {
      title: 'Dashboard',
      url: '/dashboard',
      icon: (
        <Image
          src={'/icon/home-line.svg'}
          alt="Dashboard Icon"
          height={20}
          width={20}
        />
      ),
      isActive: true,
      directNav: true,
    },
    {
      title: 'Test Cases',
      url: '/all-test-cases', // Set default URL for collapsed state
      icon: (
        <Image
          src={'/icon/cases.svg'}
          alt="Dashboard Icon"
          height={20}
          width={20}
        />
      ),
      items: [
        {
          title: 'All Test Cases',
          url: '/all-test-cases',
        },
        // {
        //   title: 'Create Test Case',
        //   url: '#',
        // },
      ],
      directNav: true, // Enable direct navigation in collapsed state
    },
    {
      title: 'Test Suites',
      url: '/test-suites',
      tourclassName: 'test-suite-section',
      icon: (
        <Image
          src={'/icon/suites.svg'}
          alt="Dashboard Icon"
          height={20}
          width={20}
        />
      ),
      isActive: true,
      directNav: true,
    },
    {
      tourclassName: 'test-run-section',
      title: 'Test Run',
      url: '/test-run',
      icon: (
        <Image
          src={'/icon/run.svg'}
          alt="Dashboard Icon"
          height={20}
          width={20}
        />
      ),
      isActive: true,
      directNav: true,
    },
    {
      tourclassName: 'test-plan-section',
      title: 'Test Plan',
      url: '/test-plan',
      icon: (
        <Image
          src={'/icon/plan.svg'}
          alt="Dashboard Icon"
          height={20}
          width={20}
        />
      ),
      isActive: true,
      directNav: true,
    },
    //? Issues section
    {
      tourclassName: 'test-plan-section',
      title: 'Issues',
      url: '/issues-list',
      icon: (
        <Image
          src={'/icon/issue-icon.svg'}
          alt="Dashboard Icon"
          height={20}
          width={20}
        />
      ),
      isActive: true,
      directNav: true,
    },
    // {
    //   title: 'Analytics',
    //   url: '/#',
    //   icon: (
    //     <Image
    //       src={'/icon/bar-chart.svg'}
    //       alt="Dashboard Icon"
    //       height={20}
    //       width={20}
    //     />
    //   ),
    //   isActive: true,
    //   directNav: true,
    // },
  ],
  projects: [
    {
      name: ' Upgrade to Pro',
      url: '#',
      icon: (
        <Image
          src={'/icon/pro.svg'}
          alt="Upgrade to Pro"
          height={20}
          width={20}
        />
      ),
      isActive: true,
      directNav: true,
    },
    {
      name: 'Integration',
      url: '/integration',
      icon: (
        <Image
          src={'/icon/integraetion.svg'}
          alt="Dashboard Icon"
          height={20}
          width={20}
        />
      ),
      isActive: true,
      directNav: true,
    },
    {
      name: 'Project Settings',
      url: '/project-settings',
      icon: (
        <Image
          src={'/icon/setting.svg'}
          alt="Dashboard Icon"
          height={20}
          width={20}
        />
      ),
      isActive: true,
      directNav: true,
    },
    {
      name: 'View Documentation',
      url: '#',
      icon: (
        <Image
          src={'/icon/book-open.svg'}
          alt="Dashboard Icon"
          height={20}
          width={20}
        />
      ),
      isActive: true,
      directNav: true,
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const router = useRouter();
  const [user, setUser] = React.useState<User | null>(getCurrentUser());
  const { toggleSidebar } = useSidebar();
  // Use a ref to track the current user state without triggering re-renders
  const userRef = React.useRef<User | null>(user);

  // Update the ref whenever the state changes
  React.useEffect(() => {
    userRef.current = user;
  }, [user]);

  React.useEffect(() => {
    // Initial check for user on mount
    const currentUser = getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    } else if (!window.location.pathname.includes('/login')) {
      router.push('/login');
    }

    // Function to check for cookie changes
    const handleCookieChange = () => {
      const updatedUser = getCurrentUser();
      const currentUserState = userRef.current;

      // User just logged in
      if (!currentUserState && updatedUser) {
        setUser(updatedUser);
      }
      // User just logged out
      else if (currentUserState && !updatedUser) {
        setUser(null);
        if (!window.location.pathname.includes('/login')) {
          router.push('/login');
        }
      }
    };

    // Set up interval to check for cookie changes
    const intervalId = setInterval(handleCookieChange, 2000);

    // Clean up interval on unmount
    return () => {
      clearInterval(intervalId);
    };
  }, [router]);

  // Don't render sidebar if user is not logged in
  if (!user) {
    return null;
  }

  return (
    <Sidebar side="left" variant="sidebar" collapsible="icon" {...props}>
      <SidebarHeader className="relative">
        <TeamSwitcher />
        <button
          onClick={toggleSidebar}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          aria-label="Toggle sidebar"
        >
          {/* Chevron points left when expanded, indicating it will collapse to the left */}
          <ChevronLeft className="h-4 w-4 text-gray-500 dark:text-gray-400 transition-transform duration-200 group-data-[state=expanded]:opacity-100 group-data-[state=collapsed]:opacity-0 absolute" />
          {/* Chevron points right when collapsed, indicating it will expand to the right */}
          <ChevronRight className="h-4 w-4 text-gray-500 dark:text-gray-400 transition-opacity duration-200 group-data-[state=expanded]:opacity-0 group-data-[state=collapsed]:opacity-100" />
        </button>
      </SidebarHeader>
      <SidebarContent>
        <SidebarContent className="flex h-full flex-col justify-between">
          <div>
            <ProjectSelect />
            <NavMain items={data.navMain} />
          </div>
          <NavProjects projects={data.projects} />
        </SidebarContent>
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
