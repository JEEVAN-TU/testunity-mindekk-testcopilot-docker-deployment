import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import React from 'react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  isCurrentPage?: boolean;
  onClick?: () => void;
}

export interface CollapsedItem {
  label: string;
  href: string;
  onClick?: () => void;
}

export interface CustomBreadcrumbProps {
  items: BreadcrumbItem[];
  collapsedItems?: CollapsedItem[];
  maxItems?: number;
  className?: string;
}

/**
 * CustomBreadcrumb - A reusable breadcrumb component
 *
 * @param items - Array of breadcrumb items to display
 * @param collapsedItems - Optional array of items to show in the dropdown when collapsed
 * @param maxItems - Maximum number of items to show before collapsing (default: 4)
 * @param className - Optional additional CSS classes
 */
export function CustomBreadcrumb({
  items,
  collapsedItems = [],
  maxItems = 4,
  className,
}: CustomBreadcrumbProps) {
  // If there are more items than maxItems, we need to collapse some
  const needsCollapse = items.length > maxItems;

  // Calculate which items to show and which to collapse
  const visibleItems = needsCollapse
    ? [
        // Always show the first item (Home)
        items[0],
        // Show the last (maxItems - 2) items
        ...items.slice(-(maxItems - 1)),
      ]
    : items;

  return (
    <Breadcrumb className={className}>
      <BreadcrumbList>
        {visibleItems.map((item, index) => {
          // For the first item in a collapsed breadcrumb, we need to add the dropdown after it
          const isFirstItem = index === 0;
          const showDropdown = needsCollapse && isFirstItem;

          return (
            <React.Fragment key={`breadcrumb-${index}`}>
              <BreadcrumbItem>
                {item.isCurrentPage ? (
                  <BreadcrumbPage>{item.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink
                    href={item.href || '#'}
                    onClick={item.onClick}
                  >
                    {item.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>

              {/* Add separator after each item except the last one */}
              {index < visibleItems.length - 1 && <BreadcrumbSeparator />}

              {/* Add dropdown after the first item if we need to collapse */}
              {showDropdown && (
                <>
                  <BreadcrumbItem>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="flex items-center gap-1">
                        <BreadcrumbEllipsis className="h-4 w-4" />
                        <span className="sr-only">Toggle menu</span>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                        {/* Show the collapsed items from the original list */}
                        {items
                          .slice(1, -(maxItems - 2))
                          .map((collapsedItem, collapsedIndex) => (
                            <DropdownMenuItem
                              key={`collapsed-${collapsedIndex}`}
                              asChild
                            >
                              <a
                                href={collapsedItem.href || '#'}
                                onClick={collapsedItem.onClick}
                              >
                                {collapsedItem.label}
                              </a>
                            </DropdownMenuItem>
                          ))}

                        {/* Show any additional collapsed items */}
                        {collapsedItems.map((item, itemIndex) => (
                          <DropdownMenuItem key={`extra-${itemIndex}`} asChild>
                            <a href={item.href} onClick={item.onClick}>
                              {item.label}
                            </a>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                </>
              )}
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

// Example usage:
// <CustomBreadcrumb
//   items={[
//     { label: 'Home', href: '/' },
//     { label: 'Components', href: '/components' },
//     { label: 'Breadcrumb', isCurrentPage: true }
//   ]}
//   collapsedItems={[
//     { label: 'Documentation', href: '/docs' },
//     { label: 'Themes', href: '/themes' }
//   ]}
// />
