import dotenv from 'dotenv';
import path from 'path';
import cors from 'cors';
import express, { Request, Response, NextFunction, RequestHandler, ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { connectToDatabase } from './api/config/db';
import { authLimiter } from './api/middleware/auth';
import apiRoutes from './api/routes';

// Load environment variables
const env = process.env.NODE_ENV || 'development';
dotenv.config({ path: path.resolve(__dirname, `../.env.${env}`) });
console.log('Server running in', env, 'mode');

const app = express();
const PORT = process.env.PORT || 3001;
app.set('trust proxy', 1);

// CORS configuration
// Configure CORS with credentials support
const allowedOrigins = [
  'http://localhost:3000',  // Local development
  /^https?:\/\/localhost(:\d+)?$/,  // Localhost with any port
  /^https?:\/\/([a-zA-Z0-9-]+\.)*testbuddy\.io$/, // All subdomains of testbuddy.io
  /^https?:\/\/([a-zA-Z0-9-]+\.)*amazonaws\.com(:\d+)?$/, // All AWS subdomains with optional port
  /^https?:\/\/[a-zA-Z0-9-]+\.amazonaws\.com(:\d+)?$/, // AWS subdomains
  'https://dev-testcopilot.testbuddy.io',  // Staging
  'https://tb-copilot.testbuddy.io',  // Production
  'https://www.tb-copilot.testbuddy.io',  // Production with www
  'http://localhost:3001',  // Local backend
  'http://localhost:3002',   // Additional local port if needed
  'http://184.72.10.163' // Specific IP address
];

// CORS configuration
const corsOptions: cors.CorsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) {
      return callback(null, true);
    }

    // Check if the origin matches any of the allowed patterns
    if (allowedOrigins.some(pattern => {
      if (typeof pattern === 'string') {
        return pattern === origin;
      } else if (pattern instanceof RegExp) {
        return pattern.test(origin);
      }
      return false;
    })) {
      return callback(null, true);
    }

    console.log('CORS error - Origin not allowed:', origin);
    const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
    return callback(new Error(msg));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key', 'project-id', 'x-requested-with'],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400 // 24 hours
};

// Middleware
app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // Enable preflight
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Auth rate limiting
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/refresh-token', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);

// API rate limiting
const apiLimiter = rateLimit({
windowMs: 15 * 60 * 1000, // 15 minutes
max: env === 'development' ? 1000 : 100,
message: 'Too many requests from this IP, please try again after 15 minutes',
standardHeaders: true,
legacyHeaders: false,
skip: (req) => env === 'development' && ['127.0.0.1', '::1'].includes(req.ip ?? '')
});
app.use('/api', apiLimiter as RequestHandler);

// API routes
app.use('/api', apiRoutes as RequestHandler);

// 404 handler
app.use((req: Request, res: Response) => {
res.status(404).json({
status: 'error',
message: `Cannot ${req.method} ${req.originalUrl}`
});
});

// Add HSTS header
app.use((_req: Request, res: Response, next: NextFunction) => {
res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
next();
});

// Error handling
interface AppError extends Error {
statusCode?: number;
code?: string;
}

const errorHandler: ErrorRequestHandler = (err: AppError, req: Request, res: Response, next: NextFunction) => {
console.error('Error:', err);

// Apply CORS headers to error responses
const origin = req.headers.origin;
if (origin && allowedOrigins.some(pattern => {
    if (typeof pattern === 'string') {
        return pattern === origin;
    } else if (pattern instanceof RegExp) {
        return pattern.test(origin);
    }
    return false;
})) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
}

res.status(err.statusCode || 500).json({
status: 'error',
message: err.message || 'Internal Server Error',
...(env === 'development' && { stack: err.stack })
});
};

app.use(errorHandler);

// Start server with graceful shutdown
const startServer = async () => {
try {
await connectToDatabase();
const server = app.listen(PORT, () => {
console.log(`Server running on http://localhost:${PORT}`);
});

const gracefulShutdown = () => {
  console.log('Shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
  setTimeout(() => {
    console.error('Forcing shutdown...');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

} catch (error) {
console.error('Failed to start server:', error);
process.exit(1);
}
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: Error | string) => {
console.error('Unhandled Rejection:', reason instanceof Error ? reason : new Error(reason));
});

startServer();
