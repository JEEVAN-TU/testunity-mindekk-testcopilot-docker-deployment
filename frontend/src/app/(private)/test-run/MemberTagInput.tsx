'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ProjectMember, useProjectMembers } from '@/hooks/useProjectMembers';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import React, { useMemo, useState } from 'react';

interface MemberTagInputProps {
  value: string[]; // Array of member IDs
  onChange: (memberIds: string[]) => void;
  placeholder?: string;
  className?: string;
  preventEventBubbling?: boolean;
  allowMultiple?: boolean;
  loading?: boolean;
}

const getTagColor = (tag: string) => {
  const colorPairs = [
    { bg: 'bg-blue-100', text: 'text-blue-700' },
    { bg: 'bg-green-100', text: 'text-green-700' },
    { bg: 'bg-purple-100', text: 'text-purple-700' },
    { bg: 'bg-pink-100', text: 'text-pink-700' },
    { bg: 'bg-yellow-100', text: 'text-yellow-700' },
    { bg: 'bg-red-100', text: 'text-red-700' },
    { bg: 'bg-indigo-100', text: 'text-indigo-700' },
    { bg: 'bg-teal-100', text: 'text-teal-700' },
    { bg: 'bg-orange-100', text: 'text-orange-700' },
    { bg: 'bg-cyan-100', text: 'text-cyan-700' },
  ];

  const charSum = tag
    .split('')
    .reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const colorIndex = charSum % colorPairs.length;

  return colorPairs[colorIndex];
};

export function MemberTagInput({
  value,
  onChange,
  placeholder = 'Select members...',
  className,
  preventEventBubbling = false,
  allowMultiple = true,
  loading: externalLoading = false,
}: MemberTagInputProps): React.JSX.Element {
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Fetch project members
  const { data: members, loading: membersLoading } = useProjectMembers();

  const loading = externalLoading || membersLoading;

  // Create maps for quick lookup
  const memberMap = useMemo(() => {
    const map = new Map<string, ProjectMember>();
    members.forEach((member) => {
      map.set(member._id, member);
    });
    return map;
  }, [members]);

  // Get selected members for display
  const selectedMembers = useMemo(() => {
    return value
      .map((id) => memberMap.get(id))
      .filter((member): member is ProjectMember => !!member);
  }, [value, memberMap]);

  // Get available members (not selected)
  const availableMembers = useMemo(() => {
    return members.filter((member) => !value.includes(member._id));
  }, [members, value]);

  // Filter members based on input
  const filteredMembers = useMemo(() => {
    if (!inputValue.trim()) return availableMembers;

    return availableMembers.filter(
      (member) =>
        member.name.toLowerCase().includes(inputValue.toLowerCase()) ||
        member.email.toLowerCase().includes(inputValue.toLowerCase())
    );
  }, [availableMembers, inputValue]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (preventEventBubbling) {
      e.stopPropagation();
    }

    if (e.key === 'Backspace' && !inputValue && value.length) {
      e.preventDefault();
      onChange([]); // Clear the selected members
    }
  };

  const removeMember = (memberId: string) => {
    onChange(value.filter((id) => id !== memberId));
  };

  const addMember = (member: ProjectMember) => {
    if (allowMultiple) {
      if (!value.includes(member._id)) {
        onChange([...value, member._id]);
      }
    } else {
      if (value[0] !== member._id) {
        onChange([member._id]); // Only allow one member
      }
    }
    setIsOpen(false);
    setInputValue('');
    inputRef.current?.focus();
  };

  // Handle click on the container to prevent bubbling
  const handleContainerClick = (e: React.MouseEvent) => {
    if (preventEventBubbling) {
      e.stopPropagation();
    }
  };

  return (
    <div
      className={cn(
        'border-input flex flex-wrap items-center gap-2 rounded-md border px-3 py-1',
        className
      )}
      onClick={handleContainerClick}
    >
      {selectedMembers.map((member) => {
        const { bg, text } = getTagColor(member.name);
        return (
          <Badge
            key={member._id}
            className={`${bg} ${text} flex items-center gap-1 rounded-md px-2 py-0.5 text-xs`}
            variant="outline"
          >
            {member.name}
            <Button
              variant="ghost"
              size="icon"
              className="h-3 w-3 p-0"
              onClick={(e) => {
                e.stopPropagation();
                removeMember(member._id);
              }}
              type="button"
            >
              <X className="text-muted-foreground h-3 w-3" />
            </Button>
          </Badge>
        );
      })}

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <div
            className="flex-1"
            onClick={(e) => {
              e.preventDefault(); // Prevent form submission
              e.stopPropagation();
            }}
          >
            <Input
              ref={inputRef}
              className="h-8 min-h-6 w-full border-none p-0 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
              placeholder={selectedMembers.length === 0 ? placeholder : ''}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onClick={(e) => {
                e.preventDefault(); // Prevent form submission
                e.stopPropagation();
                setIsOpen(true);
              }}
              disabled={loading}
            />
          </div>
        </PopoverTrigger>
        <PopoverContent
          className="w-[300px] p-0"
          align="start"
          onInteractOutside={(e) => {
            // Prevent closing when interacting with parent dialogs
            if (preventEventBubbling) {
              e.preventDefault();
            }
          }}
        >
          <div
            className="max-h-[200px] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {loading ? (
              <div className="text-muted-foreground p-4 text-center text-sm">
                Loading members...
              </div>
            ) : filteredMembers.length > 0 ? (
              <div className="grid gap-1 p-2">
                {filteredMembers.map((member) => (
                  <Button
                    key={member._id}
                    variant="ghost"
                    className="justify-start text-left font-normal p-2 h-auto"
                    type="button"
                    onClick={(e) => {
                      e.preventDefault(); // Prevent form submission
                      e.stopPropagation();
                      addMember(member);
                    }}
                  >
                    <div className="flex flex-col items-start">
                      <span className="font-medium">{member.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {member.email} • {member.role}
                      </span>
                    </div>
                  </Button>
                ))}
              </div>
            ) : (
              <div className="text-muted-foreground p-4 text-center text-sm">
                No members found.
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
