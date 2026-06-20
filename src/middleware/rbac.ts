import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../models/User';

interface AuthRequest extends Request {
  user?: { role: UserRole };
}

export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden.' });
    }

    next();
  };
};
