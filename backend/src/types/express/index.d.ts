import { JwtPayload } from 'jsonwebtoken';

declare global {
  namespace Express {
    interface User extends JwtPayload {
      userId: string;
      email?: string;
      type?: string;
      [key: string]: any;
    }

    interface Request {
      user?: User;
      // For backward compatibility
      userId?: string;
      userEmail?: string;
    }
  }
}
