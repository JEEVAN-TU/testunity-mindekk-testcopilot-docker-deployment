'use client';

import { closeApiRequest } from '@/utils/api-resolver/api';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

// Interface for project member
interface ProjectMember {
  _id: string;
  name: string;
  email: string;
  role: string;
}

// Interface for pagination
interface Pagination {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

// Interface for API response
interface GetUsersInProjectResponse {
  success: boolean;
  users: ProjectMember[];
  pagination: Pagination;
}

interface UseProjectMembersReturn {
  data: ProjectMember[];
  loading: boolean;
  error: string | null;
  pagination: Pagination | null;
  refetch: () => Promise<void>;
}

export const useProjectMembers = (
  autoFetch: boolean = true
): UseProjectMembersReturn => {
  const [data, setData] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  const getProjectMembers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await closeApiRequest<GetUsersInProjectResponse>({
        method: 'get',
        url: `/api/v1/projects/getUsersInProject`,
      });

      if (response?.success && response.users) {
        setData(response.users);
        if (response.pagination) {
          setPagination(response.pagination);
        }
      } else {
        setError('Failed to fetch project members');
      }
    } catch (err) {
      console.error('Error fetching project members:', err);
      setError('Failed to fetch project members');
      toast.error('Failed to load project members');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (autoFetch) {
      getProjectMembers();
    }
  }, [autoFetch, getProjectMembers]);

  return {
    data,
    loading,
    error,
    pagination,
    refetch: getProjectMembers,
  };
};

// Export types for use in other components
export type { GetUsersInProjectResponse, Pagination, ProjectMember };
