'use client';

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import Cookies from 'js-cookie';
import { useEffect, useState } from 'react';

interface DashboardTopbarProps {
  onFilterChange?: (filter: string) => void;
  currentFilter?: string;
}

export default function DashboardTopbar({
  onFilterChange,
  currentFilter = '12months',
}: DashboardTopbarProps) {
  // const [date, setDate] = useState<Date | undefined>(new Date());

  const [user, setUser] = useState<{
    name: string;
    email: string;
    avatar: string;
    _id: string;
    createdAt: string;
    updatedAt: string;
    __v: number;
  } | null>(null);

  useEffect(() => {
    const userCookie = Cookies.get('user');
    if (userCookie) {
      try {
        setUser(JSON.parse(userCookie));
      } catch (error) {
        console.error('Failed to parse user cookie', error);
      }
    }
  }, []);

  return (
    <div className="flex items-center justify-between py-4 px-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground text-sm">
          Welcome back, {user?.name}!{' '}
        </p>
      </div>

      <div className="flex-shrink-0">
        <ToggleGroup
          type="single"
          value={currentFilter}
          onValueChange={(value) => {
            if (value && onFilterChange) {
              onFilterChange(value);
            }
          }}
          className="rounded-md border"
        >
          <ToggleGroupItem value="12months" className="px-4 py-2 text-sm">
            12 months
          </ToggleGroupItem>
          <ToggleGroupItem value="30days" className="px-4 py-2 text-sm">
            30 days
          </ToggleGroupItem>
          <ToggleGroupItem value="7days" className="px-4 py-2 text-sm">
            7 days
          </ToggleGroupItem>
          <ToggleGroupItem value="1day" className="px-4 py-2 text-sm">
            24 hours
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  );
}
