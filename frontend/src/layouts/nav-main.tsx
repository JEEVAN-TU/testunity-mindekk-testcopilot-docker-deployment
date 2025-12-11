'use client';

import { ChevronRight, type LucideIcon } from 'lucide-react';
import React, { ElementType, ReactNode, isValidElement } from 'react';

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
  useSidebar,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';

export function NavMain({
  items,
}: {
  items: {
    tourclassName?: string;
    title: string;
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
  const pathname = usePathname();
  const { state } = useSidebar();
  const isCollapsed = state === 'collapsed';

  return (
    <SidebarGroup>
      <SidebarMenu>
        {items.map((item) => {
          // For items with subitems, handle collapsed/expanded state
          if (item.items && item.items.length > 0) {
            if (isCollapsed) {
              // In collapsed state, make the parent item a direct link to the first subitem
              const firstSubItem = item.items[0];
              const isActive =
                pathname === firstSubItem.url ||
                pathname.startsWith(`${firstSubItem.url}/`);

              return (
                <SidebarMenuItem
                  key={item.title}
                  className={item.tourclassName}
                >
                  <a href={firstSubItem.url} className="w-full">
                    <SidebarMenuButton
                      tooltip={item.title}
                      className={cn(
                        'group/menu-button w-full transition-all cursor-pointer',
                        'hover:shadow-xs hover:bg-muted',
                        isActive && 'shadow-xs bg-[#F0E9FF]'
                      )}
                    >
                      {item.icon &&
                        (isValidElement(item.icon)
                          ? item.icon
                          : typeof item.icon === 'function'
                            ? React.createElement(item.icon as ElementType, {
                                className:
                                  'cursor-pointer text-gray-500 transition-colors duration-200 group-hover/menu-button:text-black',
                              })
                            : null)}
                      <span className="cursor-pointer font-medium text-gray-600 transition-colors duration-200 group-hover/menu-button:text-black">
                        {item.title}
                      </span>
                    </SidebarMenuButton>
                  </a>
                </SidebarMenuItem>
              );
            } else {
              // In expanded state, show the dropdown with all items
              const hasActiveSubItem = item.items.some(
                (subItem) =>
                  pathname === subItem.url ||
                  pathname.startsWith(`${subItem.url}/`)
              );
              const isParentActive = item.isActive || hasActiveSubItem;

              return (
                <Collapsible
                  key={item.title}
                  asChild
                  defaultOpen={isParentActive}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        tooltip={item.title}
                        className={cn(
                          'group/menu-button w-full transition-all cursor-pointer',
                          'hover:shadow-xs hover:bg-muted',
                          isParentActive && 'shadow-xs bg-[#F0E9FF]'
                        )}
                      >
                        {item.icon &&
                          (isValidElement(item.icon)
                            ? item.icon
                            : typeof item.icon === 'function'
                              ? React.createElement(item.icon as ElementType, {
                                  className:
                                    'text-gray-500 transition-colors duration-200 group-hover/menu-button:text-black',
                                })
                              : null)}
                        <span className="cursor-pointer font-medium text-gray-600 transition-colors duration-200 group-hover/menu-button:text-black">
                          {item.title}
                        </span>
                        <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.items.map((subItem) => (
                          <SidebarMenuSubItem key={subItem.title}>
                            <SidebarMenuSubButton asChild>
                              <a
                                href={subItem.url}
                                className={cn(
                                  'cursor-pointer font-medium text-gray-600 transition-colors duration-200 hover:text-black',
                                  (pathname === subItem.url ||
                                    pathname.startsWith(`${subItem.url}/`)) &&
                                    'text-black'
                                )}
                              >
                                {subItem.title}
                              </a>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              );
            }
          }

          // For direct navigation items (no subitems)
          const isActive =
            pathname === item.url || pathname.startsWith(`${item.url}/`);
          return (
            <SidebarMenuItem key={item.title} className={item.tourclassName}>
              <a href={item.url} className="w-full">
                <SidebarMenuButton
                  tooltip={item.title}
                  className={cn(
                    'group/menu-button w-full transition-all cursor-pointer',
                    'hover:shadow-xs hover:bg-muted',
                    isActive && 'shadow-xs bg-[#F0E9FF]'
                  )}
                >
                  {item.icon &&
                    (isValidElement(item.icon)
                      ? item.icon
                      : typeof item.icon === 'function'
                        ? React.createElement(item.icon as ElementType, {
                            className:
                              'cursor-pointer text-gray-500 transition-colors duration-200 group-hover/menu-button:text-black',
                          })
                        : null)}
                  <span className="cursor-pointer font-medium text-gray-600 transition-colors duration-200 group-hover/menu-button:text-black">
                    {item.title}
                  </span>
                </SidebarMenuButton>
              </a>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
