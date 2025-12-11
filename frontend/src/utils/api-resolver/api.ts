import axios, {
  AxiosError,
  AxiosHeaders,
  AxiosRequestConfig,
  AxiosResponse,
} from 'axios';
import { getAuthToken, getCurrentProjectId } from '../userUtils';

// Common configuration for both clients
const commonConfig: AxiosRequestConfig = {
  baseURL:
    process.env.NEXT_PUBLIC_BASE_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://tb-copilot-api.testbuddy.io'
      : 'http://localhost:3001'),
  headers: new AxiosHeaders({
    'Content-Type': 'application/json',
  }),
  timeout: 300000, // 5 minutes timeout for long-running operations like AI generation
};

// Create authenticated client
const authApiClient = axios.create(commonConfig);
const publicApiClient = axios.create(commonConfig);

// Request interceptor for logging
const requestLogger = (config) => {
  console.log('[API] Request:', {
    url: config.url,
    method: config.method?.toUpperCase(),
    headers: config.headers,
    data: config.data,
  });
  return config;
};

// Response interceptor for logging
const responseLogger = (response) => {
  console.log(`[API] Response ${response.status} ${response.statusText}:`, {
    url: response.config.url,
    method: response.config.method?.toUpperCase(),
    data: response.data,
  });
  return response;
};

// Error interceptor for logging
const errorLogger = (error) => {
  // Don't log canceled/aborted requests as errors - they're expected behavior
  if (
    error.message === 'canceled' ||
    error.code === 'ERR_CANCELED' ||
    error.name === 'AbortError' ||
    error.message?.includes('canceled')
  ) {
    // Silently ignore canceled requests - they're intentional
    return Promise.reject(error);
  }

  if (error.response) {
    // The request was made and the server responded with a status code
    // that falls out of the range of 2xx
    console.error('[API] Response Error:', {
      url: error.config?.url,
      method: error.config?.method?.toUpperCase(),
      status: error.response.status,
      statusText: error.response.statusText,
      data: error.response.data,
      headers: error.response.headers,
    });
  } else if (error.request) {
    // The request was made but no response was received
    console.error('[API] No Response Error:', {
      message: error.message,
      request: error.request,
    });
  } else {
    // Something happened in setting up the request that triggered an Error
    console.error('[API] Request Setup Error:', error.message);
  }
  return Promise.reject(error);
};

// Add interceptors to auth client
authApiClient.interceptors.request.use(requestLogger, errorLogger);
authApiClient.interceptors.response.use(responseLogger, errorLogger);

// Add interceptors to public client
publicApiClient.interceptors.request.use(requestLogger, errorLogger);
publicApiClient.interceptors.response.use(responseLogger, errorLogger);

// Add request interceptor to include auth token and project ID
publicApiClient.interceptors.request.use((config) => {
  // Skip if it's a refresh token request to avoid infinite loops
  if (config.url?.includes('/auth/refresh')) {
    return config;
  }

  const token = getAuthToken();
  const projectId = getCurrentProjectId();
  const headers: Record<string, string> = {};

  // Only add Authorization header if token exists
  if (token) {
    // Ensure we don't add Bearer prefix if it's already there
    const authHeader = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    headers['Authorization'] = authHeader;
  }

  // Add project ID if it exists
  if (projectId) {
    headers['project-id'] = projectId;
  }

  // Merge headers
  config.headers = new AxiosHeaders({
    ...(config.headers instanceof AxiosHeaders ? config.headers.toJSON() : {}),
    ...headers,
  });

  return config;
});

// Add response interceptor to handle token refresh and authentication errors
// const setupResponseInterceptor = (navigateToLogin: () => void) => {
//   const interceptor = publicApiClient.interceptors.response.use(
//     (response) => response,
//     async (error) => {
//       const originalRequest = error.config;

//       // If this is a refresh token request that failed, clear tokens and redirect
//       if (originalRequest.url?.includes('/auth/refresh')) {
//         removeAuthToken();
//         localStorage.removeItem('refreshToken');
//         navigateToLogin();
//         return Promise.reject(error);
//       }

//       // If the error is 401/403 and we haven't already tried to refresh the token
//       if ((error.response?.status === 401 || error.response?.status === 403) && !originalRequest._retry) {
//         originalRequest._retry = true;

//         try {
//           // Try to refresh the token
//           const refreshToken = localStorage.getItem('refreshToken');
//           if (refreshToken) {
//             // Make sure we're not in the middle of a refresh
//             if (!window.__refreshPromise) {
//               window.__refreshPromise = publicApiClient.post('/auth/refresh', { refreshToken })
//                 .then(response => {
//                   const { accessToken } = response.data;
//                   if (accessToken) {
//                     setAuthToken(accessToken, true);
//                     return accessToken;
//                   }
//                   return null;
//                 })
//                 .finally(() => {
//                   window.__refreshPromise = null;
//                 });
//             }

//             const accessToken = await window.__refreshPromise;

//             if (accessToken) {
//               // Update the Authorization header
//               originalRequest.headers.Authorization = `Bearer ${accessToken}`;

//               // Retry the original request with the new token
//               return publicApiClient(originalRequest);
//             }
//           }
//         } catch (refreshError) {
//           console.error('Token refresh failed:', refreshError);
//         }

//         // If we get here, token refresh failed or no refresh token available
//         removeAuthToken();
//         localStorage.removeItem('refreshToken');

//         // Only redirect if not already on login page
//         if (window.location.pathname !== '/login') {
//           navigateToLogin();
//         }

//         return Promise.reject(new Error('Your session has expired. Please log in again.'));
//       }

//       return Promise.reject(error);
//     }
//   );

//   return () => {
//     publicApiClient.interceptors.response.eject(interceptor);
//   };
// };

// Add global type for refresh promise
declare global {
  interface Window {
    __refreshPromise: Promise<string | null> | null;
  }
}

// Initialize the refresh promise
if (typeof window !== 'undefined') {
  window.__refreshPromise = null;
}

// Initialize the response interceptor
// let cleanupInterceptor: (() => void) | null = null;

// if (typeof window !== 'undefined') {
//   const navigateToLogin = () => {
//     const currentPath = window.location.pathname + window.location.search;
//     if (currentPath !== '/login') {
//       localStorage.setItem('redirectAfterLogin', currentPath);
//     }
//     window.location.href = '/login';
//   };

//   cleanupInterceptor = setupResponseInterceptor(navigateToLogin);
// }

// Add auth interceptor only to the authenticated client
authApiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  const projectId = getCurrentProjectId();

  config.headers = new AxiosHeaders({
    ...(config.headers instanceof AxiosHeaders ? config.headers.toJSON() : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(projectId ? { 'project-id': projectId } : {}),
  });

  return config;
});

/**
 * API request options type
 */
interface ApiRequestOptions {
  method: 'get' | 'post' | 'put' | 'delete' | 'patch';
  url: string;
  data?: unknown; // ✅ Replaced `any` with `unknown` for stricter typing
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

/**
 * Authenticated API request (closed API)
 * Automatically adds authorization token
 */
export const closeApiRequest = async <T>({
  method,
  url,
  data,
  headers = {},
  signal,
}: ApiRequestOptions): Promise<T> => {
  try {
    // Get the token directly to ensure it's included
    const token = getAuthToken();

    // Get the project ID from cookies using utility function
    const projectId = getCurrentProjectId();

    const response: AxiosResponse<T> = await authApiClient({
      method,
      url,
      data,
      signal,
      headers: new AxiosHeaders({
        ...(authApiClient.defaults.headers instanceof AxiosHeaders
          ? authApiClient.defaults.headers.toJSON()
          : {}),
        ...headers,
        // Explicitly add the Authorization header with the token
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        // Add project-id to headers if available
        ...(projectId ? { 'project-id': projectId } : {}),
      }),
    });
    return response.data;
  } catch (error: unknown) {
    // ✅ Explicitly define `error` as `unknown`
    handleApiError(error as AxiosError); // ✅ Cast `error` to `AxiosError`
    throw error;
  }
};

/**
 * Public API request (open API)
 * Now includes authentication token for backward compatibility
 */
export const openApiRequest = async <T>({
  method,
  url,
  data,
  headers = {},
  signal,
}: ApiRequestOptions): Promise<AxiosResponse<T>> => {
  try {
    // Get the project ID from cookies using utility function
    const projectId = getCurrentProjectId();
    // Get the token directly to ensure it's included
    const token = getAuthToken();

    const response: AxiosResponse<T> = await publicApiClient({
      method,
      url,
      data,
      signal,
      headers: new AxiosHeaders({
        ...(publicApiClient.defaults.headers instanceof AxiosHeaders
          ? publicApiClient.defaults.headers.toJSON()
          : {}),
        ...headers,
        // Add project-id to headers if available
        ...(projectId ? { 'project-id': projectId } : {}),
        // Explicitly add the Authorization header with the token
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      }),
      validateStatus: () => true, // ✅ Allows all status codes
    });

    return response; // ✅ Returns all responses, including non-2xx
  } catch (error: unknown) {
    handleApiError(error as AxiosError);
    throw error;
  }
};

/**
 * Shared error handling function
 */
const handleApiError = (error: AxiosError): void => {
  // Don't handle errors that have already been handled by the interceptor
  if (error.config?._retry) {
    const responseData = error.response?.data as {
      message?: string;
      error?: string;
    };
    const errorMessage =
      responseData?.message ||
      responseData?.error ||
      'Authentication failed. Please log in again.';
    throw new Error(errorMessage);
  }

  // Handle network errors
  if (error.code === 'ERR_NETWORK') {
    throw new Error(
      'Unable to connect to the server. Please check your internet connection.'
    );
  }

  // Handle timeout errors
  if (error.code === 'ECONNABORTED') {
    throw new Error('Request timed out. Please try again.');
  }

  // Handle other types of errors
  if (error.response) {
    const responseData = error.response.data as {
      message?: string;
      error?: string;
    };
    const errorMessage =
      responseData?.message || responseData?.error || 'An error occurred';

    // For 5xx errors, show a more user-friendly message
    if (error.response.status >= 500) {
      throw new Error('A server error occurred. Please try again later.');
    }

    // For 4xx errors (except 401/403 which are handled by the interceptor)
    if (error.response.status >= 400 && error.response.status < 500) {
      const newError = new Error(
        errorMessage ||
          'Invalid request. Please check your input and try again.'
      ) as Error & { response?: AxiosResponse; responseData?: unknown };
      // Preserve the original response data for detailed error handling
      newError.response = error.response;
      newError.responseData = error.response.data;
      throw newError;
    }

    throw new Error(errorMessage);
  } else if (error.request) {
    throw new Error('No response from server. Please check your connection.');
  } else {
    throw new Error(error.message || 'An unexpected error occurred');
  }
};
