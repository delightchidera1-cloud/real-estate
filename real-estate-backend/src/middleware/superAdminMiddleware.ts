import { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware';
import { prisma } from '../utils/prisma';

export const isSuperAdmin = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const tokenUser = req.user;

    if (!tokenUser) {
      res.status(401).json({ error: 'Not authorized, no token provided' });
      return;
    }

    // Fast check on the token payload
    if (tokenUser.role !== 'SUPER_ADMIN') {
      res.status(403).json({ error: 'Forbidden: Super Admin access required' });
      return;
    }

    // Secure check: verify email in DB
    const dbUser = await prisma.user.findUnique({ where: { id: tokenUser.userId } });
    
    if (!dbUser || dbUser.email !== 'delightchidera1@gmail.com' || dbUser.role !== 'SUPER_ADMIN') {
      res.status(403).json({ error: 'Forbidden: Invalid Super Admin Identity' });
      return;
    }

    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during authorization' });
  }
};
