
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

import { env } from '../config/env';
import { SESSION_COOKIE_NAME } from '../config/session';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export function auth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];

  const authorization = req.headers.authorization;
  const bearerToken =
    authorization?.startsWith('Bearer ')
      ? authorization.slice(7)
      : undefined;

  const token = cookieToken || bearerToken;

  if (!token) {
    res.status(401).json({
      success: false,
      error: 'Authentication required.',
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (
      typeof decoded === 'string' ||
      !decoded.id ||
      !decoded.email ||
      !decoded.role
    ) {
      res.status(401).json({
        success: false,
        error: 'Invalid authentication token.',
      });
      return;
    }

    req.user = {
      id: String(decoded.id),
      email: String(decoded.email),
      role: String(decoded.role),
    };

    next();
  } catch {
    res.status(401).json({
      success: false,
      error: 'Invalid or expired authentication session.',
    });
  }
}
