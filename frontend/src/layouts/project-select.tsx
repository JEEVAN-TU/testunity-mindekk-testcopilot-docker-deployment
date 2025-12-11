'use client';

import Loader from '@/components/custom/loder';
import { CreateProjectModal } from '@/components/project/create-project-modal';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SidebarMenuButton, useSidebar } from '@/components/ui/sidebar';
import { closeApiRequest } from '@/utils/api-resolver/api';
import {
  getCurrentProjectId,
  getUserIdWithFallback,
  setCurrentProjectId,
  removeAuthToken,
} from '@/utils/userUtils';
import { FolderOpen, Plus } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

// Define Project interface based on the API response
interface Project {
  _id: string;
  title: string;
  testingType: string[];
  createdBy: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export function ProjectSelect(): React.JSX.Element {
  const { state } = useSidebar();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [isSelectOpen, setIsSelectOpen] = useState<boolean>(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  // Memoize the modal open handler to prevent unnecessary re-renders
  const handleOpenProjectModal = useCallback((e: React.MouseEvent) => {
    // Stop propagation to prevent the Select from closing unexpectedly
    e.stopPropagation();
    e.preventDefault();

    // First close the select dropdown
    setIsSelectOpen(false);

    // Then open the modal after a small delay
    setTimeout(() => {
      setIsOpen(true);
    }, 10);
  }, []);

  // Memoize the modal close handler to prevent unnecessary re-renders
  const handleCloseModal = useCallback(() => {
    setIsOpen(false);
    // Force the select to close and reopen properly
    setIsSelectOpen(false);
  }, []);

  // Memoize the getUserProjects function to prevent unnecessary re-renders
  const getUserProjects = useCallback(async () => {
    try {
      setIsLoading(true);
      const userId = await getUserIdWithFallback();

      if (!userId) {
        console.error('User ID not found');
        // If no user ID, clear any existing tokens and redirect to login
        removeAuthToken();
        if (
          typeof window !== 'undefined' &&
          window.location.pathname !== '/login'
        ) {
          window.location.href = '/login';
        }
        return;
      }

      const response = await closeApiRequest<{
        success: boolean;
        data: Project[];
      }>({
        method: 'get',
        url: `/api/v1/projects/getProjectsForUser/${userId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.success && Array.isArray(response.data)) {
        setProjects(response.data);
        // If no projects remain, clear active project and redirect
        if (response.data.length === 0) {
          setCurrentProjectId('');
          if (typeof window !== 'undefined') {
            window.location.replace('/onboarding');
          }
        }
      } else {
        console.error('Invalid response format:', response);
      }
    } catch (error: unknown) {
      console.error('Error fetching projects:', error);

      // Type guard to narrow down the error type
      if (error && typeof error === 'object') {
        // Handle Axios response errors
        if ('response' in error) {
          const axiosError = error as {
            response?: {
              status?: number;
              data?: { message?: string };
            };
          };

          if (axiosError.response) {
            const { status, data } = axiosError.response;

            // Handle 401/403 errors
            if (status === 401 || status === 403) {
              console.error(
                'Authentication error:',
                data?.message || 'Session expired'
              );
              removeAuthToken();
              if (typeof window !== 'undefined') {
                window.location.href = '/login';
              }
              return;
            }

            // Handle 404
            if (status === 404) {
              console.error('User not found');
              removeAuthToken();
              if (typeof window !== 'undefined') {
                window.location.href = '/login';
              }
              return;
            }

            // Handle other 4xx errors
            if (status && status >= 400 && status < 500) {
              console.error(
                'Client error:',
                data?.message || 'Invalid request'
              );
              return;
            }

            // Handle 5xx errors
            if (status && status >= 500) {
              console.error(
                'Server error:',
                data?.message || 'Internal server error'
              );
              return;
            }
          }
        }
        // Handle network errors (no response)
        else if ('request' in error) {
          console.error(
            'No response from server. Please check your connection.'
          );
          return;
        }
        // Handle other Error objects
        else if ('message' in error) {
          const err = error as { message?: string };
          console.error('Error:', err.message || 'An unknown error occurred');

          // Show a user-friendly message for non-authentication errors
          if (
            err.message !== 'Your session has expired. Please log in again.'
          ) {
            console.error('Failed to load projects. Please try again.');
          }
          return;
        }
      }

      // Fallback for any other error type
      console.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load projects and set the selected project from cookies when component mounts
  useEffect(() => {
    // Get the project ID from cookies
    const savedProjectId = getCurrentProjectId();
    if (savedProjectId) {
      setSelectedProject(savedProjectId);
    }

    // Only fetch projects if we have a valid user ID
    const fetchData = async () => {
      const userId = await getUserIdWithFallback();
      if (userId) {
        await getUserProjects();
      } else if (
        typeof window !== 'undefined' &&
        window.location.pathname !== '/login'
      ) {
        // If no user ID and not on login page, redirect to login
        removeAuthToken();
        window.location.href = '/login';
      }
    };

    fetchData();

    // Only run this effect once on component mount
  }, [getUserProjects]);

  // Separate effect to handle project creation - only refresh projects when modal closes
  useEffect(() => {
    // Only refresh projects when the modal closes (isOpen changes from true to false)
    if (isOpen === false) {
      getUserProjects();
    }
  }, [isOpen, getUserProjects]);

  const handleProjectChange = useCallback(
    async (projectId: string) => {
      if (projectId !== selectedProject) {
        try {
          setIsUpdating(true);
          const response = await closeApiRequest<{
            message: string;
            success: boolean;
          }>({
            method: 'post',
            url: `/api/v1/projects/setActiveProject/${projectId}`,
            headers: { 'Content-Type': 'application/json' },
          });

          if (response.success) {
            setCurrentProjectId(projectId);
            setSelectedProject(projectId);
            // After switching project, always go to the new project's dashboard
            router.push('/dashboard');
          } else {
            console.error('Failed to set active project:', response);
            setIsUpdating(false);
          }
        } catch (error) {
          console.error('Error setting active project:', error);
          setIsUpdating(false);
        }
      }
    },
    [selectedProject, router]
  );

  // Memoize the project list to prevent unnecessary re-renders
  const memoizedProjectList = useMemo(() => {
    return projects.length > 0 ? (
      projects.map((project) => (
        <SelectItem
          key={project._id}
          value={project._id}
          className="font-medium text-gray-600 transition-colors duration-200 hover:text-black"
        >
          {project.title}
        </SelectItem>
      ))
    ) : (
      <div className="px-2 py-1 text-sm text-gray-500">
        {isLoading ? 'Loading projects...' : 'No projects found'}
      </div>
    );
  }, [projects, isLoading]);

  // Get the current project name for display
  const currentProjectName = useMemo(() => {
    if (isUpdating) {
      return 'Updating...';
    }
    if (!selectedProject || projects.length === 0) {
      return isLoading ? 'Loading...' : 'Select Project';
    }
    const project = projects.find((p) => p._id === selectedProject);
    return project ? project.title : 'Select Project';
  }, [selectedProject, projects, isLoading, isUpdating]);

  // If sidebar is collapsed, show only an icon with tooltip
  if (state === 'collapsed') {
    return (
      <div className="flex h-auto w-full items-center justify-center py-1 create-project-section">
        <SidebarMenuButton
          tooltip={currentProjectName}
          className="w-full justify-center"
          onClick={() => setIsSelectOpen(true)}
          disabled={isLoading || isUpdating}
        >
          <FolderOpen className="h-4 w-4" />
        </SidebarMenuButton>

        {/* Hidden select for functionality when collapsed */}
        <Select
          value={selectedProject}
          onValueChange={handleProjectChange}
          open={isSelectOpen}
          onOpenChange={setIsSelectOpen}
          disabled={isLoading || isUpdating}
        >
          <SelectTrigger className="hidden">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="focus:ring-0">
            <SelectGroup>{memoizedProjectList}</SelectGroup>
            <div className="px-1 py-1 border-t mt-1">
              <Button
                onClick={handleOpenProjectModal}
                variant={'outline'}
                className="w-full justify-start gap-2 text-sm font-medium"
                type="button"
              >
                <Plus className="h-4 w-4" />
                Create a project
              </Button>
            </div>
          </SelectContent>
        </Select>

        <CreateProjectModal isOpen={isOpen} onClose={handleCloseModal} />
      </div>
    );
  }

  // If sidebar is expanded, show the full select dropdown
  return (
    <div className="flex h-auto w-full items-center justify-center py-1 create-project-section">
      <Select
        value={selectedProject}
        onValueChange={handleProjectChange}
        open={isSelectOpen}
        onOpenChange={setIsSelectOpen}
        disabled={isLoading || isUpdating}
      >
        <SelectTrigger className="h-6 w-[220px] text-sm font-medium text-gray-600 transition-colors duration-200 hover:text-black focus:ring-0 focus:ring-offset-0">
          <div className="flex items-center gap-2">
            <SelectValue
              className="border text-sm"
              placeholder={
                isLoading ? 'Loading projects...' : 'Select a project'
              }
            />
            {isUpdating && <Loader size="small" />}
          </div>
        </SelectTrigger>
        <SelectContent className="focus:ring-0">
          <SelectGroup>{memoizedProjectList}</SelectGroup>

          <div className="px-1 py-1 border-t mt-1">
            <Button
              onClick={handleOpenProjectModal}
              variant={'outline'}
              className="w-full justify-start gap-2 text-sm font-medium"
              type="button"
            >
              <Plus className="h-4 w-4" />
              Create a project
            </Button>
          </div>
        </SelectContent>
      </Select>

      <CreateProjectModal isOpen={isOpen} onClose={handleCloseModal} />
    </div>
  );
}
