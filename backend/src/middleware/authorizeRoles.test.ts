import { describe, it, expect, jest } from '@jest/globals';
import type { Response, NextFunction } from 'express';
import type { AuthRequest } from './auth';

import { authorizeRoles } from './authorizeRoles';

describe('authorizeRoles middleware', () => {
  const createMocks = (role?: string) => {
    const req = {
      user: role
        ? {
            id: 'test-user-id',
            email: 'test@example.com',
            role,
          }
        : undefined,
    } as AuthRequest;

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    } as unknown as Response;

    const next = jest.fn() as NextFunction;

    return { req, res, next };
  };

  it('should allow an Admin to access an Admin-only route', () => {
    const { req, res, next } = createMocks('Admin');

    authorizeRoles('Admin')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should reject a Customer accessing an Admin-only route', () => {
    const { req, res, next } = createMocks('Customer');

    authorizeRoles('Admin')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject a request without an authenticated user', () => {
    const { req, res, next } = createMocks();

    authorizeRoles('Admin')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should allow any role explicitly listed', () => {
    const { req, res, next } = createMocks('Food Owner');

    authorizeRoles('Admin', 'Food Owner')(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should reject an unknown role', () => {
    const { req, res, next } = createMocks('Unknown Role');

    authorizeRoles('Admin')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
