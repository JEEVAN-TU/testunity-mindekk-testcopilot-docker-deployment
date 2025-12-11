import { Request as ExpressRequest, Response, NextFunction } from 'express';

// Extend the Express Request type to include the user property
interface AuthenticatedUser {
    userId: string;
    role?: string;
    [key: string]: any;
}

interface RequestWithUser extends ExpressRequest {
    user?: AuthenticatedUser;
}

/**
 * Middleware to check if the authenticated user owns the resource or is an admin.
 * It compares a specified request parameter (e.g., a user ID) against the authenticated user's ID.
 * 
 * @param {string} idParam - The name of the route parameter that holds the resource ID to check (e.g., 'userId', 'id').
 */
export const checkOwnership = (idParam: string = 'id') => {
    return (req: RequestWithUser, res: Response, next: NextFunction) => {
        const authenticatedUser = req.user;
        const resourceId = req.params?.[idParam];

        if (!authenticatedUser) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required. Please log in.'
            });
        }

        // Allow access if the user is an admin or if their ID matches the resource ID in the params
        if (authenticatedUser.role === 'admin' || authenticatedUser.userId === resourceId) {
            return next();
        }

        // If the check fails, deny access
        console.warn(`Ownership check failed: User ${authenticatedUser.userId} attempted to access a resource (${idParam}: ${resourceId}) they do not own.`);
        return res.status(403).json({
            success: false,
            message: 'Access Denied: You do not have permission to perform this action on this resource.'
        });
    };
};
