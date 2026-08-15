import { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware';

export const adminGuard = (req: AuthRequest, res: Response, next: NextFunction): void => {
  // Check if the user exists and has the ADMIN role
  if (req.user && req.user.role === 'ADMIN') {
    next(); // Let them pass
  } else {
    res.status(403).json({ error: 'Access denied. Admin privileges required.' });
  }
};