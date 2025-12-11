'use client';

import * as React from 'react';
import Image from 'next/image';

import {} from '@/components/ui/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import Link from 'next/link';
import { useSidebar } from '@/components/ui/sidebar';

export function TeamSwitcher() {
  const { open } = useSidebar();
  return (
    <Link href="/">
      <SidebarMenu className="bg-white">
        <SidebarMenuItem>
          <SidebarMenuButton size="lg">
            <div className="grid flex-1 text-left text-sm items-center leading-tight ml-1">
              <Image
                src={open ? `/images/copilot-icon.svg` : '/icon/bug.svg'}
                alt=""
                width={116}
                height={24}
              />
            </div>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </Link>
  );
}
