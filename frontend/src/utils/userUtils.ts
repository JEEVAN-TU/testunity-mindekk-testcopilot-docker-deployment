import Cookies from 'js-cookie';
import { closeApiRequest } from './api-resolver/api';

// Define the User interface
export interface User {
  name: string;
  email: string;
  avatar: string; // Required field
  _id: string;
  createdAt: string;
  updatedAt: string;
  isOnboardingTourCompleted: boolean;
  isOnboarded: boolean;
  primaryRole: string;
  __v: number;
}

// Type for update callbacks
type UserUpdateCallback = (user: User | null) => void;
const userUpdateCallbacks: UserUpdateCallback[] = [];

export const fetchUserFromApi = async (): Promise<User | null> => {
  try {
    const token = getAuthToken();
    if (!token) return null;

    const response = await closeApiRequest<{ user: User }>({
      method: 'get',
      url: '/api/v1/user/getAuthenticatedUser',
      headers: { 'Content-Type': 'application/json' },
    });

    if (response.user) {
      saveUserToCookies(response.user);
      return response.user;
    }
    return null;
  } catch (error) {
    console.error('Failed to fetch user from API:', error);
    return null;
  }
};

export const getCurrentUser = (): User | null => {
  try {
    const userCookie = Cookies.get('user');
    return userCookie ? JSON.parse(userCookie) : null;
  } catch (error) {
    console.error('Failed to parse user cookie', error);
    return null;
  }
};
export const getCurrentUserWithFallback = async (): Promise<User | null> => {
  try {
    const userCookie = Cookies.get('user');
    if (!userCookie) {
      return await fetchUserFromApi();
    }
    return JSON.parse(userCookie) as User;
  } catch (error) {
    console.error('Failed to parse user cookie', error);
    return await fetchUserFromApi();
  }
};

export const getUserId = (): string | null => {
  const user = getCurrentUser();
  return user?._id || null;
};

export const getUserIdWithFallback = async (): Promise<string | null> => {
  const user = await getCurrentUserWithFallback();
  return user?._id || null;
};
export const saveUserToCookies = (user: User, expiryDays = 7): void => {
  Cookies.set('user', JSON.stringify(user), {
    expires: expiryDays,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
  });
};
export const removeUserFromCookies = (): void => {
  Cookies.remove('user');
};

export const updateUserInCookies = (userUpdates: Partial<User>): void => {
  const currentUser = getCurrentUser();
  if (currentUser) {
    const updatedUser = { ...currentUser, ...userUpdates };
    saveUserToCookies(updatedUser);
    notifyUserUpdate(updatedUser);
  }
};

export const notifyUserUpdate = (user: User | null): void => {
  userUpdateCallbacks.forEach((callback) => callback(user));
};

export const onUserUpdate = (callback: UserUpdateCallback) => {
  userUpdateCallbacks.push(callback);
  return () => {
    const index = userUpdateCallbacks.indexOf(callback);
    if (index > -1) {
      userUpdateCallbacks.splice(index, 1);
    }
  };
};

// Helper to strip 'Bearer ' prefix if present
const cleanToken = (token: string | null | undefined): string | null => {
  if (!token) return null;
  return token.replace(/^Bearer\s+/i, '');
};

// Get authentication token from both cookie and localStorage for backward compatibility
export const getAuthToken = (): string | null => {
  // Check cookie first, then localStorage as fallback (only in browser)
  const cookieToken = Cookies.get('token');
  if (cookieToken) {
    return cleanToken(cookieToken);
  }

  // Only access localStorage in browser environment
  if (typeof window !== 'undefined') {
    const localStorageToken = localStorage.getItem('token');
    return cleanToken(localStorageToken);
  }

  return null;
};

// Remove token from both cookie and localStorage
export const removeAuthToken = (): void => {
  Cookies.remove('token');
  // Only access localStorage in browser environment
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
  }
};

// Set authentication token in both cookie and localStorage
export const setAuthToken = (token: string, rememberMe = false): void => {
  // Ensure token doesn't have Bearer prefix when storing
  const cleanTokenValue = cleanToken(token) || token;

  const options = {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    expires: rememberMe ? 7 : undefined, // 7 days if remember me is true, session cookie otherwise
  };

  Cookies.set('token', cleanTokenValue, options);

  // Only access localStorage in browser environment
  if (typeof window !== 'undefined') {
    localStorage.setItem('token', cleanTokenValue);
  }
};

export const getCurrentProjectId = (): string | null => {
  return Cookies.get('project-id') || null;
};

export const setCurrentProjectId = (
  projectId: string,
  expiryDays = 7
): void => {
  Cookies.set('project-id', projectId, {
    expires: expiryDays,
    secure: true,
    sameSite: 'strict',
  });
};
