import rateLimit from 'express-rate-limit';

// A standard message to return when the rate limit is exceeded
const rateLimitExceededMessage = {
    success: false,
    message: 'Too many requests from this IP, please try again after a short break.',
};

/**
 * Rate limiter for sensitive authentication actions like login, password reset, and OTP requests.
 * More lenient in development to prevent 429 errors during testing.
 */
export const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'production' ? 10 : 100, // 10 in production, 100 in development
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    message: rateLimitExceededMessage,
});

/**
 * A general-purpose rate limiter for most other API endpoints.
 * Allows for a higher number of requests.
 * Limits to 100 requests per 15 minutes in production, 1000 in development.
 */
export const generalApiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'development' ? 1000 : 100, // Higher limit in development
    standardHeaders: true,
    legacyHeaders: false,
    message: rateLimitExceededMessage,
    skip: (req) => {
        // Skip rate limiting for localhost in development
        if (process.env.NODE_ENV === 'development' && (req.ip === '127.0.0.1' || req.ip === '::1' || req.ip?.includes('127.0.0.1'))) {
            return true;
        }
        return false;
    }
});
