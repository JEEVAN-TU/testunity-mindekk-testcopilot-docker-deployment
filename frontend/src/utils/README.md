# Utility Functions

This directory contains utility functions used throughout the application.

## User Utilities (`userUtils.ts`)

A set of utility functions for managing user data stored in cookies.

### Functions

- `getCurrentUser()`: Retrieves the current user from cookies
- `getUserId()`: Gets the current user's ID from cookies
- `saveUserToCookies(user, expiryDays)`: Saves user data to cookies
- `removeUserFromCookies()`: Removes user data from cookies
- `updateUserInCookies(userUpdates)`: Updates specific user properties in cookies

### Usage

```typescript
import {
  getCurrentUser,
  getUserId,
  saveUserToCookies,
} from '@/utils/userUtils';

// Get the current user
const user = getCurrentUser();
if (user) {
  console.log(`Hello, ${user.name}!`);
}

// Get just the user ID
const userId = getUserId();
if (userId) {
  // Use userId for API calls
  fetchUserData(userId);
}

// Save user data to cookies
saveUserToCookies({
  name: 'John Doe',
  email: 'john@example.com',
  avatar: '/avatars/john.jpg',
  _id: '123456',
  createdAt: '2023-01-01T00:00:00Z',
  updatedAt: '2023-01-01T00:00:00Z',
  __v: 0,
});

// Update specific user properties
updateUserInCookies({
  name: 'John Smith',
  avatar: '/avatars/john-updated.jpg',
});

// Remove user data (e.g., on logout)
removeUserFromCookies();
```

## API Utilities (`api-resolver/api.ts`)

Functions for making API requests with proper authentication.

- `closeApiRequest()`: For authenticated API requests
- `openApiRequest()`: For public API requests

## S3 Upload (`s3Upload.ts`)

Utilities for uploading files to Amazon S3.
