
import type { Response, NextFunction } from 'express';
import type { AuthRequest } from './auth';

export const USER_ROLES = [
  'Admin',
  'Customer',
  'Food Owner',
  'Salon Owner',
  'Driver',
  'Stylist',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Authentication required.',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role as UserRole)) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to perform this action.',
      });
      return;
    }

    next();
  };
}
