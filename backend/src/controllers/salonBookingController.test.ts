
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { Response } from 'express';
import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

import {
  getSalonOwnerBookings,
  getSalonOwnerBookingDetails,
  updateSalonOwnerBookingStatus,
} from './salonBookingController';

jest.mock('../config/database', () => ({
  pool: {
    query: jest.fn(),
    connect: jest.fn(),
  },
}));

const mockPoolQuery: any = pool.query;
const mockPoolConnect: any = pool.connect;

const BOOKING_ID = '33333333-3333-4333-8333-333333333333';

function createResponse(): Response {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
}

function createRequest(
  options: {
    params?: Record<string, string>;
    query?: Record<string, unknown>;
    body?: Record<string, unknown>;
  } = {}
): AuthRequest {
  return {
    user: {
      id: 'owner-123',
      email: 'owner@example.com',
      role: 'Salon Owner',
    },
    params: options.params || {},
    query: options.query || {},
    body: options.body || {},
  } as unknown as AuthRequest;
}

function createMockClient(
  implementation: (sql: string, values?: unknown[]) => Promise<any>
) {
  return {
    query: jest.fn(implementation),
    release: jest.fn(),
  };
}

describe('Salon Booking Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getSalonOwnerBookings', () => {
    it('returns bookings belonging to the authenticated owner', async () => {
      mockPoolQuery.mockResolvedValueOnce({
        rows: [{ booking_id: BOOKING_ID, status: 'PENDING' }],
      });

      const req = createRequest();
      const res = createResponse();

      await getSalonOwnerBookings(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('s.owner_id = $1'),
        ['owner-123', null]
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        bookings: [{ booking_id: BOOKING_ID, status: 'PENDING' }],
      });
    });

    it('filters bookings by status', async () => {
      mockPoolQuery.mockResolvedValueOnce({
        rows: [{ booking_id: BOOKING_ID, status: 'CONFIRMED' }],
      });

      const req = createRequest({
        query: { status: 'confirmed' },
      });
      const res = createResponse();

      await getSalonOwnerBookings(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('b.status = $2'),
        ['owner-123', 'CONFIRMED']
      );

      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('rejects an invalid status filter', async () => {
      const req = createRequest({
        query: { status: 'INVALID' },
      });
      const res = createResponse();

      await getSalonOwnerBookings(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });
  });

  describe('getSalonOwnerBookingDetails', () => {
    it('returns booking details for an owned salon', async () => {
      mockPoolQuery.mockResolvedValueOnce({
        rows: [{ booking_id: BOOKING_ID, status: 'PENDING' }],
      });

      const req = createRequest({
        params: { booking_id: BOOKING_ID },
      });
      const res = createResponse();

      await getSalonOwnerBookingDetails(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('s.owner_id = $1'),
        ['owner-123', BOOKING_ID]
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        booking: { booking_id: BOOKING_ID, status: 'PENDING' },
      });
    });

    it('rejects an invalid booking ID', async () => {
      const req = createRequest({
        params: { booking_id: 'invalid-id' },
      });
      const res = createResponse();

      await getSalonOwnerBookingDetails(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('returns 404 when the booking does not belong to the owner', async () => {
      mockPoolQuery.mockResolvedValueOnce({ rows: [] });

      const req = createRequest({
        params: { booking_id: BOOKING_ID },
      });
      const res = createResponse();

      await getSalonOwnerBookingDetails(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('updateSalonOwnerBookingStatus', () => {
    it('rejects an invalid booking ID', async () => {
      const req = createRequest({
        params: { booking_id: 'invalid-id' },
        body: { status: 'ACCEPTED' },
      });
      const res = createResponse();

      await updateSalonOwnerBookingStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolConnect).not.toHaveBeenCalled();
    });

    it('rejects an invalid status', async () => {
      const req = createRequest({
        params: { booking_id: BOOKING_ID },
        body: { status: 'INVALID' },
      });
      const res = createResponse();

      await updateSalonOwnerBookingStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolConnect).not.toHaveBeenCalled();
    });

    it('accepts a pending booking successfully', async () => {
      const client = createMockClient(async (sql) => {
        if (sql === 'BEGIN' || sql === 'COMMIT') {
          return { rows: [] };
        }

        if (sql.includes('SELECT') && sql.includes('FROM bookings')) {
          return {
            rows: [{ booking_id: BOOKING_ID, status: 'PENDING' }],
          };
        }

        if (sql.includes('UPDATE bookings')) {
          return {
            rows: [{ booking_id: BOOKING_ID, status: 'ACCEPTED' }],
          };
        }

        return { rows: [] };
      });

      mockPoolConnect.mockResolvedValueOnce(client);

      const req = createRequest({
        params: { booking_id: BOOKING_ID },
        body: { status: 'ACCEPTED' },
      });
      const res = createResponse();

      await updateSalonOwnerBookingStatus(req, res);

      expect(client.query).toHaveBeenCalledWith('BEGIN');
      expect(client.query).toHaveBeenCalledWith(
        expect.stringContaining('FOR UPDATE OF b'),
        [BOOKING_ID, 'owner-123']
      );
      expect(client.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE bookings'),
        ['ACCEPTED', BOOKING_ID]
      );
      expect(client.query).toHaveBeenCalledWith('COMMIT');

      expect(res.status).toHaveBeenCalledWith(200);
      expect(client.release).toHaveBeenCalled();
    });

    it('rejects an invalid status transition', async () => {
      const client = createMockClient(async (sql) => {
        if (sql === 'BEGIN' || sql === 'ROLLBACK') {
          return { rows: [] };
        }

        if (sql.includes('SELECT') && sql.includes('FROM bookings')) {
          return {
            rows: [{ booking_id: BOOKING_ID, status: 'COMPLETED' }],
          };
        }

        return { rows: [] };
      });

      mockPoolConnect.mockResolvedValueOnce(client);

      const req = createRequest({
        params: { booking_id: BOOKING_ID },
        body: { status: 'ACCEPTED' },
      });
      const res = createResponse();

      await updateSalonOwnerBookingStatus(req, res);

      expect(client.query).toHaveBeenCalledWith('ROLLBACK');
      expect(res.status).toHaveBeenCalledWith(409);
      expect(client.release).toHaveBeenCalled();
    });

    it('returns 404 when the owner does not own the booking', async () => {
      const client = createMockClient(async (sql) => {
        if (sql === 'BEGIN' || sql === 'ROLLBACK') {
          return { rows: [] };
        }

        if (sql.includes('SELECT') && sql.includes('FROM bookings')) {
          return { rows: [] };
        }

        return { rows: [] };
      });

      mockPoolConnect.mockResolvedValueOnce(client);

      const req = createRequest({
        params: { booking_id: BOOKING_ID },
        body: { status: 'ACCEPTED' },
      });
      const res = createResponse();

      await updateSalonOwnerBookingStatus(req, res);

      expect(client.query).toHaveBeenCalledWith('ROLLBACK');
      expect(res.status).toHaveBeenCalledWith(404);
      expect(client.release).toHaveBeenCalled();
    });
  });
});
