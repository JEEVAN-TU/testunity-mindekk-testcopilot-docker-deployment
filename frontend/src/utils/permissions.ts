import Cookies from 'js-cookie';
import { closeApiRequest } from './api-resolver/api';
import { getCurrentProjectId } from './userUtils';

export const hasPermission = (requiredRoles: string[]): boolean => {
  try {
    const userCookie = Cookies.get('user');
    if (!userCookie) return false;

    const user = JSON.parse(userCookie);

    // Check primaryRole first
    if (user.primaryRole) {
      const userRole = user.primaryRole.toLowerCase();
      return requiredRoles.some((role) => role.toLowerCase() === userRole);
    }

    // Fallback to roles array
    if (Array.isArray(user.roles)) {
      const userRoles = user.roles.map((role: string) => role.toLowerCase());
      return requiredRoles.some((role) =>
        userRoles.includes(role.toLowerCase())
      );
    }

    return false;
  } catch (error) {
    console.error('Error checking permissions:', error);
    return false;
  }
};

export const checkTestPlanEditPermission = async (): Promise<boolean> => {
  try {
    const projectId = getCurrentProjectId();
    if (!projectId) {
      console.error('🔴 [checkTestPlanEditPermission] No project ID found');
      return false;
    }

    console.log(
      '🔍 [checkTestPlanEditPermission] Checking permission for project:',
      projectId
    );

    const userCookie = Cookies.get('user');
    if (!userCookie) {
      console.error('🔴 [checkTestPlanEditPermission] No user cookie found');
      return false;
    }

    const currentUser = JSON.parse(userCookie);
    const currentUserId = currentUser._id;
    console.log(
      '👤 [checkTestPlanEditPermission] Current user ID:',
      currentUserId
    );

    const response = await closeApiRequest<{
      success: boolean;
      users: Array<{ _id: string; role: string }>;
    }>({
      method: 'get',
      url: `/api/v1/projects/getUsersInProject?projectId=${projectId}`,
    });

    console.log('📥 [checkTestPlanEditPermission] API Response:', {
      success: response?.success,
      usersCount: response?.users?.length,
      hasUsers: !!response?.users,
    });

    if (!response?.success || !Array.isArray(response.users)) {
      console.error(
        '🔴 [checkTestPlanEditPermission] Failed to fetch project users data',
        {
          response,
          success: response?.success,
          hasUsers: !!response?.users,
        }
      );
      return false;
    }

    const currentUserInProject = response.users.find(
      (user) => user._id === currentUserId
    );

    if (!currentUserInProject) {
      console.error(
        '🔴 [checkTestPlanEditPermission] Current user not found in project'
      );
      return false;
    }

    const allowedRoles = ['admin', 'member'];
    const hasPermission = allowedRoles.includes(
      currentUserInProject.role?.toLowerCase()
    );

    console.log(
      '✅ [checkTestPlanEditPermission] Has permission?',
      hasPermission,
      {
        userRole: currentUserInProject.role,
      }
    );

    return hasPermission;
  } catch (error: unknown) {
    const err = error as {
      message?: string;
      response?: { data?: unknown; status?: number };
      config?: { url?: string };
    };
    console.error(
      '🔴 [checkTestPlanEditPermission] Error checking test plan edit permission:',
      {
        error,
        message: err?.message,
        response: err?.response?.data,
        status: err?.response?.status,
        url: err?.config?.url,
      }
    );
    return false;
  }
};

export const hasTestPlanEditPermission = (): boolean => {
  try {
    // For now, we'll return true to enable the functionality
    // In a real implementation, you would check the user's permissions here
    // For example, you might check if the user is an admin or has a specific role
    return true;
  } catch (error) {
    console.error('Error checking test plan edit permission:', error);
    return false;
  }
};

export const isCurrentUserProjectAdmin = async (): Promise<boolean> => {
  try {
    const projectId = getCurrentProjectId();
    if (!projectId) {
      console.error('🔴 [isCurrentUserProjectAdmin] No project ID found');
      return false;
    }

    console.log(
      '🔍 [isCurrentUserProjectAdmin] Checking admin status for project:',
      projectId
    );

    const response = await closeApiRequest<{
      success: boolean;
      users: Array<{ _id: string; role: string }>;
    }>({
      method: 'get',
      url: `/api/v1/projects/getUsersInProject?projectId=${projectId}`,
    });

    console.log('📥 [isCurrentUserProjectAdmin] API Response:', {
      success: response?.success,
      usersCount: response?.users?.length,
      hasUsers: !!response?.users,
    });

    if (!response?.success || !response.users) {
      console.error(
        '🔴 [isCurrentUserProjectAdmin] Failed to fetch project users',
        {
          response,
          success: response?.success,
          hasUsers: !!response?.users,
        }
      );
      return false;
    }

    // Get current user ID from cookies
    const userCookie = Cookies.get('user');
    if (!userCookie) {
      console.error('🔴 [isCurrentUserProjectAdmin] No user cookie found');
      return false;
    }

    const currentUser = JSON.parse(userCookie);
    const currentUserId = currentUser._id || currentUser.id;
    console.log(
      '👤 [isCurrentUserProjectAdmin] Current user ID:',
      currentUserId
    );

    // Check if current user is an admin in this project
    const isAdmin = response.users.some(
      (user) => user._id === currentUserId && user.role === 'admin'
    );

    console.log('✅ [isCurrentUserProjectAdmin] Is admin?', isAdmin, {
      userRole: response.users.find((u) => u._id === currentUserId)?.role,
    });

    return isAdmin;
  } catch (error: unknown) {
    const err = error as {
      message?: string;
      response?: { data?: unknown; status?: number };
      config?: { url?: string };
    };
    console.error(
      '🔴 [isCurrentUserProjectAdmin] Error checking project admin status:',
      {
        error,
        message: err?.message,
        response: err?.response?.data,
        status: err?.response?.status,
        url: err?.config?.url,
      }
    );
    return false;
  }
};
