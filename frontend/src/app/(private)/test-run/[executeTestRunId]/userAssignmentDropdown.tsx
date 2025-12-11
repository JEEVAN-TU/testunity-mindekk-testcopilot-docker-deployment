'use client';

import { ProjectMember, useProjectMembers } from '@/hooks/useProjectMembers';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { User, UserX } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface UserAssignmentDropdownProps {
  testCaseId: string;
  currentAssignedUser?: string;
  onAssignmentChange?: (user: ProjectMember | null) => void;
}

interface AssignmentResponse {
  success: boolean;
  message: string;
}

export default function UserAssignmentDropdown({
  testCaseId,
  currentAssignedUser,
  onAssignmentChange,
}: UserAssignmentDropdownProps) {
  const [selectedUserId, setSelectedUserId] = useState<string>('unassigned');
  const [isAssigning, setIsAssigning] = useState(false);
  const { data: projectMembers, loading, error } = useProjectMembers();

  React.useEffect(() => {
    if (projectMembers.length > 0 && currentAssignedUser) {
      const currentUser = projectMembers.find(
        (member) => member.name === currentAssignedUser
      );
      if (currentUser) {
        setSelectedUserId(currentUser._id);
      }
    } else if (!currentAssignedUser) {
      setSelectedUserId('unassigned');
    }
  }, [projectMembers, currentAssignedUser]);

  const handleUserSelection = async (userId: string) => {
    if (selectedUserId === userId) return;
    setIsAssigning(true);

    try {
      let response;
      let selectedUser: ProjectMember | null = null;

      if (userId === 'unassigned') {
        response = await closeApiRequest<AssignmentResponse>({
          method: 'patch',
          url: `/api/v1/testCaseUnderTestRunRouter/TestCaseUnderTestRunUserAssignment/${testCaseId}`,
          data: { assignedTo: null },
        });
      } else {
        selectedUser =
          projectMembers.find((member) => member._id === userId) || null;
        response = await closeApiRequest<AssignmentResponse>({
          method: 'patch',
          url: `/api/v1/testCaseUnderTestRunRouter/TestCaseUnderTestRunUserAssignment/${testCaseId}`,
          data: { assignedTo: userId },
        });
      }

      if (response?.success) {
        setSelectedUserId(userId);
        toast.success(response.message || 'Assignment updated successfully');
        onAssignmentChange?.(selectedUser);
      } else {
        toast.error('Failed to update assignment');
      }
    } catch (error) {
      console.error('Error updating assignment:', error);
      toast.error('Failed to update assignment');
    } finally {
      setIsAssigning(false);
    }
  };

  if (error) {
    return (
      <span className="text-sm text-red-500 flex items-center gap-1">
        <User className="h-3 w-3" />
        Failed to load users
      </span>
    );
  }

  const getDisplayValue = () => {
    if (isAssigning) return 'Updating...';
    if (selectedUserId === 'unassigned') return 'Unassigned';
    const selectedUser = projectMembers.find(
      (member) => member._id === selectedUserId
    );
    return selectedUser?.name
      ? selectedUser.name
      : currentAssignedUser
        ? currentAssignedUser
        : 'Unassigned';
  };

  return (
    <Select
      value={selectedUserId}
      onValueChange={handleUserSelection}
      disabled={loading || isAssigning}
    >
      <SelectTrigger className="w-auto min-w-[120px] max-w-[200px] h-auto px-3 py-2 rounded-md border border-gray-200 bg-white hover:bg-gray-50 focus:ring-2 focus:ring-blue-100 focus:border-blue-500 text-sm transition-all shadow-xs">
        <SelectValue>
          <div className="flex items-center gap-2">
            {selectedUserId === 'unassigned' ? (
              <UserX className="h-3 w-3 text-gray-400" />
            ) : (
              <User className="h-3 w-3 text-gray-600" />
            )}
            <span className="text-sm text-gray-700 truncate">
              {getDisplayValue()}
            </span>
          </div>
        </SelectValue>
      </SelectTrigger>

      <SelectContent className="rounded-lg border border-gray-100 shadow-lg bg-white">
        <SelectItem
          value="unassigned"
          className="cursor-pointer px-3 py-2 hover:bg-gray-50 transition-all"
        >
          <div className="flex items-center gap-2 w-full pr-6">
            <UserX className="h-4 w-4 text-gray-400 flex-shrink-0" />
            <div className="flex flex-col flex-1">
              <span className="text-sm font-medium text-gray-800">
                Unassigned
              </span>
              {/* <span className="text-xs text-gray-500">Remove assignment</span> */}
            </div>
          </div>
        </SelectItem>

        {loading ? (
          <SelectItem value="loading" disabled>
            <div className="flex items-center gap-2 w-full pr-6">
              <User className="h-4 w-4 text-gray-400 flex-shrink-0" />
              <span className="text-sm flex-1">Loading users...</span>
            </div>
          </SelectItem>
        ) : (
          projectMembers.map((member) => (
            <SelectItem
              key={member._id}
              value={member._id}
              className="cursor-pointer px-3 py-2 hover:bg-gray-50 transition-all"
            >
              <div className="flex items-center gap-2 w-full pr-6">
                <User className="h-4 w-4 text-blue-500 flex-shrink-0" />
                <span className="text-sm font-medium text-gray-800 flex-1 truncate">
                  {member.name}
                </span>
              </div>
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
}
