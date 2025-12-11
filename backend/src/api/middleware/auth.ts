import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import ProjectUserModel from '../models/projectUser.model';
import jwt, { JwtPayload, VerifyErrors } from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';

// Validate required environment variables
const requiredEnvVars = ['ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET'];
for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
        throw new Error(`${envVar} is not defined in .env`);
    }
}

export const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET as string;
export const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET as string;

// Token expiration times
const ACCESS_TOKEN_EXPIRY = '15m';  // 15 minutes
const REFRESH_TOKEN_EXPIRY = '7d';  // 7 days

// Rate limiting for auth endpoints
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 requests per windowMs
    message: 'Too many login attempts, please try again later'
});

// Token types
type TokenType = 'access' | 'refresh';

interface TokenPayload extends JwtPayload {
    userId: string;
    type: TokenType;
}

// Enhanced error handling for authentication
class AuthError extends Error {
    statusCode: number;
    code: string;

    constructor(message: string, statusCode: number, code: string) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        Object.setPrototypeOf(this, AuthError.prototype);
    }
}

// Generate access and refresh tokens
export const generateTokens = (userId: string) => {
    try {
        const accessToken = jwt.sign(
            { userId, type: 'access' },
            ACCESS_TOKEN_SECRET,
            { expiresIn: ACCESS_TOKEN_EXPIRY }
        );

        const refreshToken = jwt.sign(
            { userId, type: 'refresh' },
            REFRESH_TOKEN_SECRET,
            { expiresIn: REFRESH_TOKEN_EXPIRY }
        );

        return { accessToken, refreshToken };
    } catch {
        throw new AuthError('Token generation failed', 500, 'TOKEN_GENERATION_FAILED');
    }
};

// Verify JWT token
const verifyToken = (token: string, secret: string): Promise<TokenPayload> => {
    return new Promise((resolve, reject) => {
        jwt.verify(token, secret, (err: VerifyErrors | null, decoded: any) => {
            if (err) {
                const error = err.name === 'TokenExpiredError'
                    ? new AuthError('Token has expired', 401, 'TOKEN_EXPIRED')
                    : new AuthError('Invalid token', 403, 'INVALID_TOKEN');
                return reject(error);
            }
            resolve(decoded as TokenPayload);
        });
    });
};

// Authentication middleware
export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    
    if (!authHeader) {
        return next(new AuthError('No authorization header provided', 401, 'NO_AUTH_HEADER'));
    }

    // Handle both 'Bearer token' and just 'token' formats
    const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
    
    if (!token) {
        return next(new AuthError('No token provided', 401, 'NO_TOKEN'));
    }

    jwt.verify(token, ACCESS_TOKEN_SECRET, (err: VerifyErrors | null, decoded: any) => {
        if (err) {
            console.error('Token verification failed:', err);
            // More specific error messages
            if (err.name === 'TokenExpiredError') {
                return next(new AuthError('Token has expired', 401, 'TOKEN_EXPIRED'));
            }
            return next(new AuthError('Invalid token', 403, 'INVALID_TOKEN'));
        }
        
        // Check token type if present
        if (decoded.type && decoded.type !== 'access') {
            return next(new AuthError('Invalid token type', 403, 'INVALID_TOKEN_TYPE'));
        }
        
        // Create a new object with the user data
        const userData = {
            ...decoded,
            userId: decoded.userId,
            email: decoded.email,
            type: decoded.type || 'access'
        };
        
        // Type assertion to bypass TypeScript error
        (req as any).user = userData;
        
        next();
    });
};

// Refresh token handler
export const handleRefreshToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            throw new AuthError('Refresh token is required', 400, 'REFRESH_TOKEN_REQUIRED');
        }

        const decoded = await verifyToken(refreshToken, REFRESH_TOKEN_SECRET);

        if (decoded.type !== 'refresh') {
            throw new AuthError('Invalid refresh token', 403, 'INVALID_REFRESH_TOKEN');
        }

        const tokens = generateTokens(decoded.userId);
        res.json({ status: 'success', data: tokens });
    } catch (error) {
        next(error);
    }
};

// Project role authorization
export const authorizeProjectRole = (roles: ('admin' | 'member')[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = (req as any).user?.userId;
            const projectId = req.headers['project-id'] as string;

            if (!projectId) {
                throw new AuthError('Project ID is required', 400, 'PROJECT_ID_REQUIRED');
            }

            const projectUser = await ProjectUserModel.findOne({
                userId: new mongoose.Types.ObjectId(userId),
                projectId: new mongoose.Types.ObjectId(projectId),
                status: 'accepted'
            });

            if (!projectUser) {
                throw new AuthError('Not a project member', 403, 'NOT_PROJECT_MEMBER');
            }

            if (roles.length && !roles.includes(projectUser.role)) {
                throw new AuthError('Insufficient permissions', 403, 'INSUFFICIENT_PERMISSIONS');
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};

// Error handling middleware
export const handleAuthError = (error: Error, req: Request, res: Response, next: NextFunction) => {
    if (error instanceof AuthError) {
        return res.status(error.statusCode).json({
            status: 'error',
            message: error.message,
            code: error.code
        });
    }
    next(error);
};