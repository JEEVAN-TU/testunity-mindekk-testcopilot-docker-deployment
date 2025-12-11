'use client';

import { ChevronRight, type LucideIcon } from 'lucide-react';
import React, { ReactNode, isValidElement, ElementType } from 'react';
import Image from 'next/image';

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from '@/components/ui/sidebar';

export function NavProjects({
  projects,
}: {
  projects: {
    name: string;
    url: string;
    icon?: LucideIcon | ElementType | ReactNode;
    isActive?: boolean;
    items?: {
      title: string;
      url: string;
    }[];
    directNav?: boolean;
  }[];
}) {
  return (
    <SidebarGroup>
      <SidebarMenu>
        {projects.map((item) => {
          // Check if this is a direct navigation item (no subitems or explicitly marked for direct navigation)
          if (item.directNav || !item.items || item.items.length === 0) {
            return (
              <SidebarMenuItem key={item.name}>
                <a href={item.url} className="w-full">
                  <SidebarMenuButton
                    tooltip={item.name}
                    className="group/menu-button w-full"
                  >
                    {item.icon &&
                      (typeof item.icon === 'function'
                        ? React.createElement(item.icon, {
                            className:
                              'text-gray-500 transition-colors duration-200 group-hover/menu-button:text-black',
                          })
                        : isValidElement(item.icon)
                          ? item.icon
                          : null)}
                    <div className="flex w-full items-center justify-between">
                      <span className="font-medium text-gray-600 transition-colors duration-200 group-hover/menu-button:text-black">
                        {item.name}
                      </span>
                      {item.name === 'View Documentation' && (
                        <Image
                          src={'/icon/share-04.svg'}
                          alt="Dashboard Icon"
                          height={20}
                          width={20}
                          className="ml-auto"
                        />
                      )}
                    </div>
                  </SidebarMenuButton>
                </a>
              </SidebarMenuItem>
            );
          }

          // For items with subitems (collapsible)
          return (
            <Collapsible key={item.name} asChild className="group/collapsible">
              <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton
                    tooltip={item.name}
                    className="group/menu-button"
                  >
                    {item.icon &&
                      (typeof item.icon === 'function'
                        ? React.createElement(item.icon, {
                            className:
                              'text-gray-500 transition-colors duration-200 group-hover/menu-button:text-black',
                          })
                        : isValidElement(item.icon)
                          ? item.icon
                          : null)}
                    <div className="flex w-full items-center justify-between">
                      <span className="font-medium text-gray-600 transition-colors duration-200 group-hover/menu-button:text-black">
                        {item.name}
                      </span>
                      <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                    </div>
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub>
                    {item.items?.map((subItem) => (
                      <SidebarMenuSubItem key={subItem.title}>
                        <SidebarMenuSubButton asChild>
                          <a
                            href={subItem.url}
                            className="font-medium text-gray-600 transition-colors duration-200 hover:text-black"
                          >
                            <span className="font-medium text-gray-600 transition-colors duration-200 group-hover/menu-button:text-black">
                              {subItem.title}
                            </span>
                          </a>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
