
import type { Response } from 'express';
import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

import {
  getProfile,
  updateProfile,
} from './profileController';

jest.mock('../config/database', () => ({
  pool: {
    query: jest.fn(),
    connect: jest.fn(),
  },
}));

const mockPoolQuery: any = pool.query;

function createResponse(): Response {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
}

function createRequest(
  body: Record<string, unknown> = {}
): AuthRequest {
  return {
    user: {
      id: 'user-123',
      email: 'user@example.com',
      role: 'Customer',
    },
    body,
  } as unknown as AuthRequest;
}

describe('Profile Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getProfile', () => {
    it('should return the authenticated user profile', async () => {
      const profile = {
        id: 'user-123',
        name: 'Test User',
        email: 'user@example.com',
        role: 'Customer',
        phone: '0123456789',
        address: 'Bloemfontein',
        notification_preference: 'Email',
        created_at: '2026-12-09T10:00:00.000Z',
      };

      mockPoolQuery.mockResolvedValue({
        rows: [profile],
      });

      const req = createRequest();
      const res = createResponse();

      await getProfile(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('FROM users'),
        ['user-123']
      );

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        user: profile,
      });
    });

    it('should return 404 when the profile does not exist', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [],
      });

      const req = createRequest();
      const res = createResponse();

      await getProfile(req, res);

      expect(res.status).toHaveBeenCalledWith(404);

      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'User profile not found.',
      });
    });
  });

  describe('updateProfile', () => {
    it('should reject an empty name', async () => {
      const req = createRequest({
        name: '   ',
        phone: '0123456789',
        address: 'Bloemfontein',
        notification_preference: 'Email',
      });

      const res = createResponse();

      await updateProfile(req, res);

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'A valid name is required.',
      });

      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should reject an invalid notification preference', async () => {
      const req = createRequest({
        name: 'Test User',
        phone: '0123456789',
        address: 'Bloemfontein',
        notification_preference: 'WhatsApp',
      });

      const res = createResponse();

      await updateProfile(req, res);

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error:
          'Invalid notification preference. Choose Phone, Email or Both.',
      });

      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should reject a non-text phone number', async () => {
      const req = createRequest({
        name: 'Test User',
        phone: 123456789,
        address: 'Bloemfontein',
        notification_preference: 'Email',
      });

      const res = createResponse();

      await updateProfile(req, res);

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Phone number must be text.',
      });

      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should update the profile successfully', async () => {
      const updatedProfile = {
        id: 'user-123',
        name: 'Updated User',
        email: 'user@example.com',
        role: 'Customer',
        phone: '0123456789',
        address: 'Bloemfontein',
        notification_preference: 'Both',
        created_at: '2026-12-09T10:00:00.000Z',
      };

      mockPoolQuery.mockResolvedValue({
        rows: [updatedProfile],
      });

      const req = createRequest({
        name: ' Updated User ',
        phone: ' 0123456789 ',
        address: ' Bloemfontein ',
        notification_preference: 'Both',
      });

      const res = createResponse();

      await updateProfile(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        [
          'Updated User',
          '0123456789',
          'Bloemfontein',
          'Both',
          'user-123',
        ]
      );

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Profile updated successfully.',
        user: updatedProfile,
      });
    });

    it('should return 404 when the profile cannot be updated', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [],
      });

      const req = createRequest({
        name: 'Test User',
        phone: '0123456789',
        address: 'Bloemfontein',
        notification_preference: 'Email',
      });

      const res = createResponse();

      await updateProfile(req, res);

      expect(res.status).toHaveBeenCalledWith(404);

      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'User profile not found.',
      });
    });
  });
});
