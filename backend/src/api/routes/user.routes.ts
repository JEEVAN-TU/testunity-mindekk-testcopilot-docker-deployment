import { Router, Request, Response, NextFunction } from 'express';
import { 
    // User controller exports
    createUser, 
    verifyEmail, 
    resendOtp, 
    forgotPassword, 
    resetPassword,
    // Protected user operations
    getUserById,
    updateUserProfile,
    updateFigmaKeysByUserId,
    updateUserPersonalization,
    softDeleteUser,
    resetUserPassword,
    // Self-service endpoints
    getAuthenticatedUser,
    updateMyProfile,
    updateMyPersonalization
} from "../controllers/user.controller";
import { loginUser } from "../controllers/auth.controller";

import { 
    // OAuth controller exports
    githubCall, 
    githubCallBack, 
    googleLogin, 
    googleCallback, 
    microsoftLogin, 
    microsoftCallback 
} from "../controllers/oauth.controller";

// Middleware imports
import { authenticateToken } from '../middleware/auth';
import { checkOwnership } from '../middleware/ownership';
import { authRateLimiter, generalApiLimiter } from '../middleware/rateLimiter';
import { 
    createUserValidator, 
    loginUserValidator, 
    updateUserProfileValidator, 
    resetPasswordValidator, 
    updateFigmaKeysValidator, 
    updateUserPersonalizationValidator, 
    handleValidationErrors 
} from '../middleware/validators';

const router = Router();

// Type for async request handlers
type AsyncRequestHandler = (req: Request, res: Response, next: NextFunction) => Promise<any>;

// Helper function to handle async errors
const asyncHandler = (fn: AsyncRequestHandler) => 
    (req: Request, res: Response, next: NextFunction) => 
        Promise.resolve(fn(req, res, next)).catch(next);
 
// Apply a general rate limiter to all routes
router.use(generalApiLimiter);

// Auth routes with stricter rate limiting and input validation
router.post("/signup", authRateLimiter, createUserValidator, handleValidationErrors, asyncHandler(createUser));
router.post("/login", authRateLimiter, loginUserValidator, handleValidationErrors, asyncHandler(loginUser));
// Add full path for frontend compatibility
router.post("/api/v1/user/login", authRateLimiter, loginUserValidator, handleValidationErrors, asyncHandler(loginUser));
router.post("/verifyEmail", asyncHandler(verifyEmail)); // Less sensitive, can use general limiter
router.post("/resendOtp", authRateLimiter, asyncHandler(resendOtp));

// Protected routes that require ownership or admin rights
router.get("/getUserById/:id", authenticateToken, checkOwnership('id'), asyncHandler(getUserById));
router.patch("/updateUserProfile/:userId", authenticateToken, checkOwnership('userId'), updateUserProfileValidator, handleValidationErrors, asyncHandler(updateUserProfile));
router.patch("/updateFigmaKeyByUserId/:userId", authenticateToken, checkOwnership('userId'), updateFigmaKeysValidator, handleValidationErrors, asyncHandler(updateFigmaKeysByUserId));
router.patch("/updateUserPersonalization/:userId", authenticateToken, checkOwnership('userId'), updateUserPersonalizationValidator, handleValidationErrors, asyncHandler(updateUserPersonalization));
router.delete("/deleteAccount/:userId", authenticateToken, checkOwnership('userId'), asyncHandler(softDeleteUser));

// Self-service routes (use authenticated user's ID from JWT)
router.get("/me", authenticateToken, asyncHandler(getAuthenticatedUser));
router.patch("/me/profile", authenticateToken, updateUserProfileValidator, handleValidationErrors, asyncHandler(updateMyProfile));
router.patch("/me/personalization", authenticateToken, updateUserPersonalizationValidator, handleValidationErrors, asyncHandler(updateMyPersonalization));

// Other protected and public routes
router.post("/resetUserPassword/:userId", authenticateToken, asyncHandler(resetUserPassword)); // Authenticated, less risk
router.post("/forgotPassword", authRateLimiter, asyncHandler(forgotPassword)); // Sensitive, apply strict limiter
router.post("/resetPassword", authRateLimiter, resetPasswordValidator, handleValidationErrors, asyncHandler(resetPassword));

// Deprecated - kept for backward compatibility
router.get("/getAuthenticatedUser", authenticateToken, asyncHandler(getAuthenticatedUser));

// OAuth routes
router.get("/github", asyncHandler(githubCall));
router.post("/githubCallback", asyncHandler(githubCallBack));
router.get("/googleLogin", asyncHandler(googleLogin));
router.post("/google-callback", asyncHandler(googleCallback));

// Microsoft OAuth routes
router.get("/microsoftLogin", asyncHandler(microsoftLogin));
router.post("/microSoftCallback", asyncHandler(microsoftCallback));




 
export default router;