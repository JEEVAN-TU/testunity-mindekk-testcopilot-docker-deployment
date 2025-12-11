'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import React, { useState } from 'react';

interface EmailTagInputProps {
  value: string[];
  onChange: (emails: string[]) => void;
  placeholder?: string;
  className?: string;
  preventEventBubbling?: boolean;
  error?: string;
}

// Simple email validation regex
const isValidEmail = (email: string) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export function EmailTagInput({
  value,
  onChange,
  placeholder = 'Add team members by email...',
  className,
  preventEventBubbling = false,
  error,
}: EmailTagInputProps): React.JSX.Element {
  const [inputValue, setInputValue] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (preventEventBubbling) {
      e.stopPropagation();
    }

    // Add email when Enter, comma, or Tab is pressed
    if (
      (e.key === 'Enter' || e.key === ',' || e.key === 'Tab') &&
      inputValue.trim()
    ) {
      e.preventDefault(); // Prevent form submission
      addEmail(inputValue.trim());
      return false; // Ensure no further propagation
    }

    // Remove the last email when Backspace is pressed and input is empty
    if (e.key === 'Backspace' && !inputValue && value.length) {
      e.preventDefault();
      onChange(value.slice(0, -1));
    }
  };

  const addEmail = (email: string) => {
    // Remove any commas that might have been added
    email = email.replace(/,/g, '').trim();

    // Validate email
    if (!isValidEmail(email)) {
      setLocalError(`"${email}" is not a valid email address`);
      return;
    }

    // Check if email already exists
    if (value.includes(email)) {
      setLocalError(`"${email}" has already been added`);
      return;
    }

    // Add email to the list
    onChange([...value, email]);
    setInputValue('');
    setLocalError(null);
  };

  const removeEmail = (email: string) => {
    onChange(value.filter((e) => e !== email));
    setLocalError(null);
  };

  // Handle paste event to add multiple emails at once
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');

    // Split pasted text by commas, semicolons, spaces, or newlines
    const emails = pastedText.split(/[,;\s\n]+/).filter(Boolean);

    // Process each email
    const validEmails: string[] = [];
    let invalidFound = false;

    emails.forEach((email) => {
      const trimmedEmail = email.trim();
      if (
        isValidEmail(trimmedEmail) &&
        !value.includes(trimmedEmail) &&
        !validEmails.includes(trimmedEmail)
      ) {
        validEmails.push(trimmedEmail);
      } else if (trimmedEmail) {
        invalidFound = true;
      }
    });

    if (validEmails.length > 0) {
      onChange([...value, ...validEmails]);
      setInputValue('');
    }

    if (invalidFound) {
      setLocalError(
        'Some emails were invalid or duplicates and were not added'
      );
    } else {
      setLocalError(null);
    }
  };

  // Handle click on the container to focus the input
  const handleContainerClick = (e: React.MouseEvent) => {
    if (preventEventBubbling) {
      e.stopPropagation();
    }
    inputRef.current?.focus();
  };

  // Get a color for the email badge based on the email string
  const getEmailColor = (email: string) => {
    const colorPairs = [
      { bg: 'bg-blue-100', text: 'text-blue-700' },
      { bg: 'bg-green-100', text: 'text-green-700' },
      { bg: 'bg-purple-100', text: 'text-purple-700' },
      { bg: 'bg-pink-100', text: 'text-pink-700' },
      { bg: 'bg-yellow-100', text: 'text-yellow-700' },
    ];

    const charSum = email
      .split('')
      .reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const colorIndex = charSum % colorPairs.length;

    return colorPairs[colorIndex];
  };

  return (
    <div className="space-y-1">
      <div
        className={cn(
          'border-input flex flex-wrap items-center gap-2 rounded-md border px-3 py-1 focus-within:ring-1 focus-within:ring-ring',
          error || localError ? 'border-red-500' : '',
          className
        )}
        onClick={handleContainerClick}
      >
        {value.map((email) => {
          const { bg, text } = getEmailColor(email);
          return (
            <Badge
              key={email}
              className={`${bg} ${text} flex items-center gap-1 rounded-md px-2 py-0.5 text-xs`}
              variant="outline"
            >
              {email}
              <Button
                variant="ghost"
                size="icon"
                className="h-3 w-3 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  removeEmail(email);
                }}
                type="button"
              >
                <X className="text-muted-foreground h-3 w-3" />
              </Button>
            </Badge>
          );
        })}
        <Input
          ref={inputRef}
          className="h-8 min-h-6 flex-1 border-none p-0 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          placeholder={value.length === 0 ? placeholder : ''}
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setLocalError(null);
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
        />
      </div>
      {(error || localError) && (
        <p className="text-xs text-red-500 mt-1">{error || localError}</p>
      )}
    </div>
  );
}
