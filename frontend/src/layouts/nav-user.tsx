'use client';

import { ChevronsUpDown, LogOut, Settings } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import Cookies from 'js-cookie';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';

export function NavUser({
  user,
}: {
  user: {
    name: string;
    email: string;
    avatar: string;
    _id: string;
    createdAt: string;
    updatedAt: string;
    __v: number;
  };
}) {
  const { isMobile } = useSidebar();
  const router = useRouter();
  const [isSidebarOpen, setSidebarOpen] = useState(false); // State to track sidebar visibility
  const [showLogoutModal, setShowLogoutModal] = useState(false); // State for logout confirmation modal
  const [isMounted, setIsMounted] = useState(false); // State to check if component is mounted

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    Cookies.remove('user');
    Cookies.remove('token');
    Cookies.remove('figmaAccessToken');
    Cookies.remove('figmaFileKey');
    Cookies.remove('figmaFileKey');
    Cookies.remove('project-id');
    toast.success('You have been logged out successfully.');
    router.push('/login');
    setSidebarOpen(false); // Close sidebar on logout
    setShowLogoutModal(false); // Close modal
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  const toggleSidebar = () => {
    setSidebarOpen(!isSidebarOpen);
  };

  // Handle ESC key to close modal
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showLogoutModal) {
        setShowLogoutModal(false);
      }
    };

    if (showLogoutModal) {
      document.addEventListener('keydown', handleEscape);
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [showLogoutModal]);

  // const handleMenuItemClick = () => {
  //   setSidebarOpen(false); // Close sidebar when a menu item is clicked
  // };

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                className="border border-gray-200 rounded-lg data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                onClick={toggleSidebar} // Toggle sidebar on button click
              >
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage
                    src={user.avatar ? user.avatar : '/images/avatar.svg'}
                    alt={user.name}
                  />
                  <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{user.name}</span>
                  <span className="truncate text-xs">{user.email}</span>
                </div>
                <ChevronsUpDown className="ml-auto size-4" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
              side={isMobile ? 'bottom' : 'right'}
              align="end"
              sideOffset={4}
            >
              {/* <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{user.name}</span>
                    <span className="truncate text-xs">{user.email}</span>
                  </div>
                </div>
              </DropdownMenuLabel> */}
              <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                  <Link
                    href="/account-settings"
                    className="flex items-center gap-2 w-full"
                  >
                    <Settings className="h-4 w-4" />
                    <span>Account settings</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    href="/billing-subscriptions"
                    className="flex items-center gap-2 w-full"
                  >
                    <Image
                      src={'/icon/billing.svg'}
                      alt="billing"
                      width={16}
                      height={16}
                      className="h-4 w-4"
                    />
                    <span>Billing & Subscriptions</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogoutClick}>
                <LogOut />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      {/* Logout Confirmation Modal - Custom Tailwind */}
      {showLogoutModal &&
        isMounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center p-4"
            style={{ zIndex: 99999 }}
          >
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300"
              onClick={cancelLogout}
            />

            {/* Modal */}
            <div className="relative bg-white rounded-md shadow-2xl max-w-md w-full mx-auto transform transition-all duration-300 scale-100">
              {/* Header */}
              <div className="px-6 pt-8 pb-4 text-center">
                <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-red-50 flex items-center justify-center">
                  <LogOut className="h-6 w-6 text-red-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                  Sign out?
                </h2>
                <p className="text-sm text-gray-600">
                  Are you sure you want to sign out?
                </p>
              </div>

              {/* User Info Card */}
              {/* <div className="mx-6 mb-6 p-4 rounded-xl bg-gray-50 border border-gray-100">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 rounded-lg">
                    <AvatarImage
                      src={user.avatar ? user.avatar : '/images/avatar.svg'}
                      alt={user.name}
                    />
                    <AvatarFallback className="rounded-lg bg-purple-100 text-purple-600 font-medium">
                      {user.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
              </div> */}

              {/* Footer Actions */}
              <div className="px-6 pb-6 flex gap-3">
                <Button
                  variant="outline"
                  onClick={cancelLogout}
                  className="flex-1 h-10 border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-colors duration-200"
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmLogout}
                  className="flex-1 h-10 bg-red-600 hover:bg-red-700 text-white border-0 shadow-sm transition-colors duration-200"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
