import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/prisma';

// Extend the standard Express Request so TypeScript knows we are adding a 'user' to it
export interface AuthRequest extends Request {
  user?: {
    userId: string;
    role: string;
  };
}

export const protect = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    // 1. Look for the "Authorization" header
    const authHeader = req.headers.authorization;
    
    // Tokens usually look like this: "Bearer eyJhbGci..."
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Not authorized, no token provided' });
      return;
    }

    // 2. Split the string to grab just the token part
    const token = authHeader.split(' ')[1];

    // 3. Verify the token using your secret key
    const secret = process.env.JWT_SECRET as string;
    const decoded = jwt.verify(token, secret) as { userId: string; role: string };

    // Check if the user is suspended
    const dbUser = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { isSuspended: true }
    });

    if (!dbUser) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    if (dbUser.isSuspended) {
      res.status(403).json({ error: 'Your account is suspended. Access denied.' });
      return;
    }

    // 4. Attach the decoded user data to the request
    req.user = decoded;

    // 5. Let the user pass through to the actual route!
    next();
  } catch (error) {
    res.status(401).json({ error: 'Not authorized, invalid token' });
  }
};