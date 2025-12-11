import { CustomBreadcrumb } from './customBreadcrumb';

export function BreadcrumbDemo() {
  return (
    <CustomBreadcrumb
      items={[
        { label: 'Home', href: '/' },
        { label: 'Products', href: '/products' },
        { label: 'Electronics', href: '/products/electronics' },
        { label: 'Computers', href: '/products/electronics/computers' },
        { label: 'Laptops', href: '/products/electronics/computers/laptops' },
        { label: 'MacBook Pro', isCurrentPage: true },
      ]}
      collapsedItems={[
        { label: 'Documentation', href: '/docs' },
        { label: 'Support', href: '/support' },
      ]}
    />
  );
}

// Example with fewer items (no collapse needed)
export function SimpleBreadcrumbDemo() {
  return (
    <CustomBreadcrumb
      items={[
        { label: 'Home', href: '/' },
        { label: 'Components', href: '/components' },
        { label: 'Breadcrumb', isCurrentPage: true },
      ]}
    />
  );
}
