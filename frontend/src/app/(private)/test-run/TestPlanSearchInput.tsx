import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

interface TestPlan {
  _id: string;
  testPlanId: string;
  title: string;
  // Add other properties as needed
}

interface ApiResponse {
  success: boolean;
  data?: TestPlan[];
  message?: string;
  error?: string;
}

interface TestPlanSearchInputProps {
  value?: string;
  onChange: (testPlanId: string | undefined) => void;
  placeholder?: string;
  className?: string;
  initialTestPlan?: TestPlan | null;
}

export function TestPlanSearchInput({
  value,
  onChange,
  placeholder = 'Search test plan by ID...',
  className = '',
  initialTestPlan = null,
}: TestPlanSearchInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [testPlans, setTestPlans] = useState<TestPlan[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTestPlan, setSelectedTestPlan] = useState<TestPlan | null>(
    null
  );
  const searchTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Set initial test plan when provided (for edit mode)
  useEffect(() => {
    if (initialTestPlan) {
      setSelectedTestPlan(initialTestPlan);
    } else {
      setSelectedTestPlan(null);
    }
  }, [initialTestPlan]);

  // Find selected test plan when value changes
  useEffect(() => {
    if (value && !selectedTestPlan) {
      // If we have a value but no selected test plan, we might need to fetch it
      // For now, we'll just clear the selection if value is cleared
    } else if (!value && selectedTestPlan) {
      setSelectedTestPlan(null);
    }
  }, [value, selectedTestPlan]);

  const searchTestPlans = async (query: string) => {
    if (!query.trim()) {
      setTestPlans([]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await closeApiRequest<ApiResponse>({
        method: 'get',
        url: `/api/v1/testPlan/getFilteredTestPlans?search=${encodeURIComponent(query)}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.success && response.data) {
        setTestPlans(response.data);
      } else {
        setTestPlans([]);
        if (response.error) {
          toast.error(response.error);
        }
      }
    } catch (error) {
      console.error('Error searching test plans:', error);
      setTestPlans([]);
      toast.error('Failed to search test plans');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);

    // Clear existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Set new timeout for debounced search
    searchTimeoutRef.current = setTimeout(() => {
      searchTestPlans(query);
    }, 300);
  };

  const handleSelectTestPlan = (testPlan: TestPlan) => {
    setSelectedTestPlan(testPlan);
    onChange(testPlan._id);
    setIsOpen(false);
    setSearchQuery('');
    setTestPlans([]);
  };

  const handleRemoveTestPlan = () => {
    setSelectedTestPlan(null);
    onChange(undefined);
    setSearchQuery('');
    setTestPlans([]);
  };

  const handleInputFocus = () => {
    if (!selectedTestPlan) {
      setIsOpen(true);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (selectedTestPlan) {
      // If there's a selected test plan, clear it when user starts typing
      handleRemoveTestPlan();
    }
    handleSearchChange(e.target.value);
    setIsOpen(true);
  };

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative">
        {selectedTestPlan ? (
          // Show selected test plan as chip
          <div className="flex items-center gap-2 w-full p-2 border rounded-md bg-gray-50">
            <div className="flex items-center gap-2 bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-sm">
              <span>{selectedTestPlan.title}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 hover:bg-blue-200"
                onClick={handleRemoveTestPlan}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ) : (
          // Show search input
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              ref={inputRef}
              value={searchQuery}
              onChange={handleInputChange}
              onFocus={handleInputFocus}
              placeholder={placeholder}
              className="pl-10"
            />
          </div>
        )}
      </div>

      {/* Custom dropdown */}
      {isOpen && !selectedTestPlan && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-[60] max-h-60 overflow-auto">
          {isLoading ? (
            <div className="p-4 text-center text-sm text-gray-500">
              Searching...
            </div>
          ) : testPlans.length > 0 ? (
            <div className="py-1">
              {testPlans.map((testPlan) => (
                <button
                  key={testPlan.testPlanId}
                  type="button"
                  className="w-full text-left px-4 py-2 hover:bg-gray-100 focus:bg-gray-100 outline-none transition-colors"
                  onClick={() => handleSelectTestPlan(testPlan)}
                >
                  <div className="font-medium text-sm">{testPlan.title}</div>
                  <div className="text-xs text-gray-500">
                    {testPlan.testPlanId}
                  </div>
                </button>
              ))}
            </div>
          ) : searchQuery.trim() ? (
            <div className="p-4 text-center text-sm text-gray-500">
              {`No test plans found for ${searchQuery}`}
            </div>
          ) : (
            <div className="p-4 text-center text-sm text-gray-500">
              Start typing to search test plans...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
