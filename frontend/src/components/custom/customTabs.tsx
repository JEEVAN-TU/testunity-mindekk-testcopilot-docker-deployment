// components/CustomTabs.tsx

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface TabOption {
  label: string;
  value: string;
}

interface CustomTabsProps {
  options: TabOption[];
  defaultValue?: string;
  onTabChange?: (value: string) => void;
}

export function CustomTabs({
  options,
  defaultValue,
  onTabChange,
}: CustomTabsProps) {
  return (
    <Tabs
      value={defaultValue || options[0]?.value}
      onValueChange={(val) => onTabChange?.(val)}
      className="w-full"
    >
      <TabsList className="grid grid-cols-2 w-[400px] bg-gray-50 border-gray-200 rounded-none p-0">
        {options.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            className="text-sm font-medium text-gray-700 py-2 hover:bg-gray-100 transition 
              data-[state=active]:text-purple-700 data-[state=active]:bg-purple-50 cursor-pointer ml-2"
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
