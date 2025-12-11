'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import React, { useState } from 'react';

interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  className?: string;
  preventEventBubbling?: boolean;
  predefinedTags?: string[];
  allowMultiple?: boolean;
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

export function TagInput({
  value,
  onChange,
  placeholder = 'Add tags...',
  className,
  preventEventBubbling = false,
  predefinedTags = [],
  allowMultiple = true,
}: TagInputProps): React.JSX.Element {
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (preventEventBubbling) {
      e.stopPropagation();
    }

    if (
      (e.key === 'Enter' || e.key === ',' || e.key === 'Tab') &&
      inputValue.trim()
    ) {
      e.preventDefault(); // Prevent form submission
      const newTag = inputValue.trim();
      if (allowMultiple) {
        if (!value.includes(newTag)) {
          onChange([...value, newTag]);
        }
      } else {
        if (value[0] !== newTag) {
          onChange([newTag]); // Only allow one tag
        }
      }
      setInputValue('');
      return false; // Ensure no further propagation
    }

    if (e.key === 'Backspace' && !inputValue && value.length) {
      e.preventDefault();
      onChange([]); // Clear the tag(s)
    }
  };

  const removeTag = (tag: string) => {
    onChange(value.filter((t) => t !== tag));
  };

  const addTag = (tag: string) => {
    if (allowMultiple) {
      if (!value.includes(tag)) {
        onChange([...value, tag]);
      }
    } else {
      if (value[0] !== tag) {
        onChange([tag]); // Only allow one tag
      }
    }
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const availableTags = predefinedTags.filter((tag) => !value.includes(tag));

  const filteredTags = inputValue.trim()
    ? availableTags.filter((tag) =>
        tag.toLowerCase().includes(inputValue.toLowerCase())
      )
    : availableTags;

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
      {value.map((tag) => {
        const { bg, text } = getTagColor(tag);
        return (
          <Badge
            key={tag}
            className={`${bg} ${text} flex items-center gap-1 rounded-md px-2 py-0.5 text-xs`}
            variant="outline"
          >
            {tag}
            <Button
              variant="ghost"
              size="icon"
              className="h-3 w-3 p-0"
              onClick={(e) => {
                e.stopPropagation();
                removeTag(tag);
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
              placeholder={value.length === 0 ? placeholder : ''}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onClick={(e) => {
                e.preventDefault(); // Prevent form submission
                e.stopPropagation();
                setIsOpen(true);
              }}
            />
          </div>
        </PopoverTrigger>
        <PopoverContent
          className="w-[240px] p-0 z-[9999] overflow-visible"
          align="start"
          onInteractOutside={(e) => {
            // Prevent closing when interacting with parent dialogs
            if (preventEventBubbling) {
              e.preventDefault();
            }
          }}
        >
          <div
            className="max-h-[320px] min-h-[48px] overflow-y-auto overscroll-y-contain scrollbar-thin scrollbar-thumb-rounded-md scrollbar-thumb-gray-300 w-full bg-white"
            style={{
              WebkitOverflowScrolling: 'touch',
              overscrollBehavior: 'contain',
              scrollBehavior: 'smooth',
              msOverflowStyle: 'auto',
              scrollbarWidth: 'thin',
              pointerEvents: 'auto',
            }}
            tabIndex={0}
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => {
              e.stopPropagation();
              const { currentTarget } = e;
              if (currentTarget.scrollHeight > currentTarget.clientHeight) {
                e.preventDefault();
                currentTarget.scrollTop += e.deltaY;
              }
            }}
          >
            {filteredTags.length > 0 ? (
              <div className="grid gap-1 p-2">
                {filteredTags.map((tag) => (
                  <Button
                    key={tag}
                    variant="ghost"
                    className="justify-start text-left font-normal"
                    type="button"
                    onClick={(e) => {
                      e.preventDefault(); // Prevent form submission
                      e.stopPropagation();
                      addTag(tag);
                    }}
                  >
                    {tag}
                  </Button>
                ))}
              </div>
            ) : (
              <div className="text-muted-foreground p-4 text-center text-sm">
                No tags found.
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
