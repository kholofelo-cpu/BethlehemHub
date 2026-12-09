
import type { Request, Response } from 'express';
import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import { pool } from '../config/database';
import { sendPasswordResetEmail } from '../services/emailService';

import {
  forgotPassword,
  resetPassword,
} from './passwordResetController';

jest.mock('../config/database', () => ({
  pool: {
    query: jest.fn(),
    connect: jest.fn(),
  },
}));

jest.mock('../services/emailService', () => ({
  sendPasswordResetEmail: jest.fn(),
}));

// Keep mocked functions flexible for database test responses.
const mockPoolQuery: any = pool.query;
const mockPoolConnect: any = pool.connect;
const mockSendEmail: any = sendPasswordResetEmail;

const mockClient: any = {
  query: jest.fn(),
  release: jest.fn(),
};

function createResponse(): Response {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
}

describe('Password Reset Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockPoolConnect.mockResolvedValue(mockClient);

    mockClient.query.mockResolvedValue({
      rows: [],
    });

    mockSendEmail.mockResolvedValue(undefined);

    process.env.FRONTEND_URL = 'http://localhost:5174';
  });

  describe('forgotPassword', () => {
    it('should reject a request without an email address', async () => {
      const req = {
        body: {},
      } as Request;

      const res = createResponse();

      await forgotPassword(req, res);

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Please provide your email address.',
      });

      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should return a generic response for an unknown email', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [],
      });

      const req = {
        body: {
          email: 'unknown@example.com',
        },
      } as Request;

      const res = createResponse();

      await forgotPassword(req, res);

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: expect.stringContaining('If an account exists'),
        })
      );

      expect(mockSendEmail).not.toHaveBeenCalled();
    });

    it('should create a reset token and send an email for an existing user', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [
          {
            id: 'user-123',
            email: 'user@example.com',
          },
        ],
      });

      const req = {
        body: {
          email: 'USER@example.com',
        },
      } as Request;

      const res = createResponse();

      await forgotPassword(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('LOWER(email)'),
        ['user@example.com']
      );

      expect(mockClient.query).toHaveBeenCalledWith('BEGIN');

      expect(mockClient.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO password_reset_tokens'),
        expect.arrayContaining([
          'user-123',
          expect.any(String),
          30,
        ])
      );

      expect(mockSendEmail).toHaveBeenCalledWith(
        'user@example.com',
        expect.stringMatching(
          /^http:\/\/localhost:5174\/reset-password\?token=/
        )
      );

      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  describe('resetPassword', () => {
    it('should reject a missing token or short password', async () => {
      const req = {
        body: {
          token: '',
          password: 'short',
        },
      } as Request;

      const res = createResponse();

      await resetPassword(req, res);

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message:
          'A valid reset token and a password of at least 8 characters are required.',
      });

      expect(mockPoolConnect).not.toHaveBeenCalled();
    });

    it('should reject an invalid, expired, or used token', async () => {
      mockClient.query.mockResolvedValue({
        rows: [],
      });

      const req = {
        body: {
          token: 'invalid-test-token',
          password: 'NewPassword123',
        },
      } as Request;

      const res = createResponse();

      await resetPassword(req, res);

      expect(mockClient.query).toHaveBeenCalledWith(
        expect.stringContaining('FOR UPDATE'),
        [expect.any(String)]
      );

      expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message:
          'This password reset link is invalid, expired, or has already been used.',
      });
    });

    it('should update the password and consume a valid reset token', async () => {
      mockClient.query.mockImplementation(async (...args: any[]) => {
        const sql = String(args[0]);

        if (sql.includes('SELECT id, user_id')) {
          return {
            rows: [
              {
                id: 'reset-token-123',
                user_id: 'user-123',
              },
            ],
          };
        }

        return {
          rows: [],
        };
      });

      const req = {
        body: {
          token: 'valid-test-token',
          password: 'NewPassword123',
        },
      } as Request;

      const res = createResponse();

      await resetPassword(req, res);

      const passwordUpdate = mockClient.query.mock.calls.find(
        (call: any[]) =>
          String(call[0]).includes('UPDATE users SET password')
      );

      expect(passwordUpdate).toBeDefined();

      expect(passwordUpdate[1][1]).toBe('user-123');

      expect(passwordUpdate[1][0]).not.toBe('NewPassword123');

      expect(mockClient.query).toHaveBeenCalledWith(
        expect.stringContaining('SET used_at = NOW()'),
        ['reset-token-123']
      );

      expect(mockClient.query).toHaveBeenCalledWith('COMMIT');

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message:
          'Your password has been reset successfully. You can now log in.',
      });
    });
  });
});
