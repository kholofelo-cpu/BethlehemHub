
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { Response } from 'express';
import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

import {
  getSalonWorkingHours,
  updateSalonWorkingHours,
  getSalonAvailability,
  createSalonBooking,
} from './salonAvailabilityController';

jest.mock('../config/database', () => ({
  pool: {
    query: jest.fn(),
    connect: jest.fn(),
  },
}));

const mockPoolQuery: any = pool.query;
const mockPoolConnect: any = pool.connect;

function createResponse(): Response {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
}

function createRequest(
  options: {
    role?: string;
    params?: Record<string, string>;
    query?: Record<string, unknown>;
    body?: Record<string, unknown>;
  } = {}
): AuthRequest {
  return {
    user: {
      id: 'owner-123',
      email: 'owner@example.com',
      role: options.role || 'Salon Owner',
    },
    params: options.params || {},
    query: options.query || {},
    body: options.body || {},
  } as unknown as AuthRequest;
}

const SHOP_ID = '11111111-1111-4111-8111-111111111111';
const SERVICE_ID = '22222222-2222-4222-8222-222222222222';
const BOOKING_ID = '33333333-3333-4333-8333-333333333333';

const validWorkingHours = [
  {
    day_of_week: 1,
    is_working_day: true,
    opening_time: '08:00',
    closing_time: '17:00',
  },
  {
    day_of_week: 2,
    is_working_day: true,
    opening_time: '08:00',
    closing_time: '17:00',
  },
  {
    day_of_week: 3,
    is_working_day: true,
    opening_time: '08:00',
    closing_time: '17:00',
  },
  {
    day_of_week: 4,
    is_working_day: true,
    opening_time: '08:00',
    closing_time: '17:00',
  },
  {
    day_of_week: 5,
    is_working_day: true,
    opening_time: '08:00',
    closing_time: '17:00',
  },
  {
    day_of_week: 6,
    is_working_day: true,
    opening_time: '08:00',
    closing_time: '14:00',
  },
  {
    day_of_week: 7,
    is_working_day: false,
    opening_time: null,
    closing_time: null,
  },
];

function createMockClient(
  queryImplementation: (...args: any[]) => Promise<any>
) {
  return {
    query: jest.fn(queryImplementation),
    release: jest.fn(),
  };
}

describe('Salon Availability Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getSalonWorkingHours', () => {
    it('returns working hours for the salon owner', async () => {
      mockPoolQuery
        .mockResolvedValueOnce({
          rows: [{ day_of_week: 1, opening_time: '08:00' }],
        })
        .mockResolvedValueOnce({
          rows: [{ shop_id: SHOP_ID }],
        });

      const req = createRequest({
        params: { shop_id: SHOP_ID },
      });
      const res = createResponse();

      await getSalonWorkingHours(req, res);

      expect(mockPoolQuery).toHaveBeenCalledTimes(2);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: [{ day_of_week: 1, opening_time: '08:00' }],
      });
    });

    it('rejects an invalid salon ID', async () => {
      const req = createRequest({
        params: { shop_id: 'invalid-id' },
      });
      const res = createResponse();

      await getSalonWorkingHours(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('returns 404 when the salon does not belong to the owner', async () => {
      mockPoolQuery
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      const req = createRequest({
        params: { shop_id: SHOP_ID },
      });
      const res = createResponse();

      await getSalonWorkingHours(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('updateSalonWorkingHours', () => {
    it('rejects fewer than seven working-day entries', async () => {
      const req = createRequest({
        params: { shop_id: SHOP_ID },
        body: { working_hours: validWorkingHours.slice(0, 6) },
      });
      const res = createResponse();

      await updateSalonWorkingHours(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolConnect).not.toHaveBeenCalled();
    });

    it('rejects duplicate weekdays', async () => {
      const duplicateDays = [
        ...validWorkingHours.slice(0, 6),
        {
          ...validWorkingHours[0],
        },
      ];

      const req = createRequest({
        params: { shop_id: SHOP_ID },
        body: { working_hours: duplicateDays },
      });
      const res = createResponse();

      await updateSalonWorkingHours(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolConnect).not.toHaveBeenCalled();
    });

    it('rejects closing times earlier than opening times', async () => {
      const invalidHours = validWorkingHours.map((day) =>
        day.day_of_week === 1
          ? { ...day, opening_time: '17:00', closing_time: '08:00' }
          : day
      );

      const req = createRequest({
        params: { shop_id: SHOP_ID },
        body: { working_hours: invalidHours },
      });
      const res = createResponse();

      await updateSalonWorkingHours(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolConnect).not.toHaveBeenCalled();
    });

    it('saves all seven working days successfully', async () => {
      const client = createMockClient(async () => {
        return { rows: [{ shop_id: SHOP_ID }] };
      });

      client.query.mockImplementation(async (sql: string) => {
        if (sql === 'BEGIN' || sql === 'COMMIT') {
          return { rows: [] };
        }

        if (sql.includes('SELECT shop_id')) {
          return { rows: [{ shop_id: SHOP_ID }] };
        }

        return { rows: [] };
      });

      mockPoolConnect.mockResolvedValueOnce(client);

      const req = createRequest({
        params: { shop_id: SHOP_ID },
        body: { working_hours: validWorkingHours },
      });
      const res = createResponse();

      await updateSalonWorkingHours(req, res);

      expect(client.query).toHaveBeenCalledTimes(10);
      expect(client.query).toHaveBeenCalledWith('COMMIT');
      expect(client.release).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  describe('getSalonAvailability', () => {
    it('rejects invalid salon and service IDs', async () => {
      const req = createRequest({
        params: { shop_id: 'invalid' },
        query: {
          service_id: SERVICE_ID,
          date: '2026-12-14',
        },
      });
      const res = createResponse();

      await getSalonAvailability(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('returns no available slots when the salon is closed', async () => {
      mockPoolQuery
        .mockResolvedValueOnce({
          rows: [{ shop_id: SHOP_ID }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              service_id: SERVICE_ID,
              duration_minutes: 60,
              price: 100,
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [{ is_working_day: false }],
        });

      const req = createRequest({
        params: { shop_id: SHOP_ID },
        query: {
          service_id: SERVICE_ID,
          date: '2026-12-13',
        },
      });
      const res = createResponse();

      await getSalonAvailability(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: {
          date: '2026-12-13',
          service_id: SERVICE_ID,
          available_slots: [],
        },
      });
    });
  });

  describe('createSalonBooking', () => {
    it('rejects invalid booking time', async () => {
      const req = createRequest({
        role: 'Customer',
        body: {
          shop_id: SHOP_ID,
          service_id: SERVICE_ID,
          booking_date: '2026-12-14',
          time_slot: '25:90',
          service_location: 'SALON',
          payment_method: 'CASH',
        },
      });
      const res = createResponse();

      await createSalonBooking(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolConnect).not.toHaveBeenCalled();
    });

    it('rejects booking on a closed day', async () => {
      const client = createMockClient(async () => ({ rows: [] }));

      client.query.mockImplementation(async (sql: string) => {
        if (sql === 'BEGIN') {
          return { rows: [] };
        }

        if (sql.includes('SELECT shop_id')) {
          return { rows: [{ shop_id: SHOP_ID }] };
        }

        if (sql.includes('FROM services')) {
          return {
            rows: [
              {
                service_id: SERVICE_ID,
                price: 100,
                duration_minutes: 60,
              },
            ],
          };
        }

        if (sql.includes('FROM salon_working_hours')) {
          return {
            rows: [
              {
                is_working_day: false,
                opening_time: null,
                closing_time: null,
              },
            ],
          };
        }

        return { rows: [] };
      });

      mockPoolConnect.mockResolvedValueOnce(client);

      const req = createRequest({
        role: 'Customer',
        body: {
          shop_id: SHOP_ID,
          service_id: SERVICE_ID,
          booking_date: '2026-12-13',
          time_slot: '09:00',
          service_location: 'SALON',
          payment_method: 'CASH',
        },
      });
      const res = createResponse();

      await createSalonBooking(req, res);

      expect(client.query).toHaveBeenCalledWith('ROLLBACK');
      expect(res.status).toHaveBeenCalledWith(409);
      expect(client.release).toHaveBeenCalled();
    });

    it('creates the booking and payment successfully', async () => {
      const client = createMockClient(async () => ({ rows: [] }));

      client.query.mockImplementation(async (sql: string) => {
        if (
          sql === 'BEGIN' ||
          sql === 'COMMIT' ||
          sql === 'ROLLBACK'
        ) {
          return { rows: [] };
        }

        if (sql.includes('SELECT shop_id')) {
          return { rows: [{ shop_id: SHOP_ID }] };
        }

        if (sql.includes('FROM services')) {
          return {
            rows: [
              {
                service_id: SERVICE_ID,
                price: '100.00',
                duration_minutes: 60,
              },
            ],
          };
        }

        if (sql.includes('FROM salon_working_hours')) {
          return {
            rows: [
              {
                is_working_day: true,
                opening_time: '08:00',
                closing_time: '17:00',
              },
            ],
          };
        }

        if (sql.includes('SELECT b.booking_id')) {
          return { rows: [] };
        }

        if (sql.includes('INSERT INTO bookings')) {
          return {
            rows: [
              {
                booking_id: BOOKING_ID,
                shop_id: SHOP_ID,
                service_id: SERVICE_ID,
                total: '100.00',
                status: 'PENDING',
              },
            ],
          };
        }

        if (sql.includes('INSERT INTO payments')) {
          return { rows: [] };
        }

        return { rows: [] };
      });

      mockPoolConnect.mockResolvedValueOnce(client);

      const req = createRequest({
        role: 'Customer',
        body: {
          shop_id: SHOP_ID,
          service_id: SERVICE_ID,
          booking_date: '2026-12-14',
          time_slot: '09:00',
          service_location: 'SALON',
          payment_method: 'CASH',
        },
      });
      const res = createResponse();

      await createSalonBooking(req, res);

      expect(client.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO bookings'),
        expect.any(Array)
      );

      expect(client.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO payments'),
        expect.any(Array)
      );

      expect(client.query).toHaveBeenCalledWith('COMMIT');
      expect(res.status).toHaveBeenCalledWith(201);
      expect(client.release).toHaveBeenCalled();
    });

    it('rolls back when a booking conflicts with an existing appointment', async () => {
      const client = createMockClient(async () => ({ rows: [] }));

      client.query.mockImplementation(async (sql: string) => {
        if (sql === 'BEGIN' || sql === 'ROLLBACK') {
          return { rows: [] };
        }

        if (sql.includes('SELECT shop_id')) {
          return { rows: [{ shop_id: SHOP_ID }] };
        }

        if (sql.includes('FROM services')) {
          return {
            rows: [
              {
                service_id: SERVICE_ID,
                price: '100.00',
                duration_minutes: 60,
              },
            ],
          };
        }

        if (sql.includes('FROM salon_working_hours')) {
          return {
            rows: [
              {
                is_working_day: true,
                opening_time: '08:00',
                closing_time: '17:00',
              },
            ],
          };
        }

        if (sql.includes('SELECT b.booking_id')) {
          return {
            rows: [{ booking_id: BOOKING_ID }],
          };
        }

        return { rows: [] };
      });

      mockPoolConnect.mockResolvedValueOnce(client);

      const req = createRequest({
        role: 'Customer',
        body: {
          shop_id: SHOP_ID,
          service_id: SERVICE_ID,
          booking_date: '2026-12-14',
          time_slot: '09:00',
          service_location: 'SALON',
          payment_method: 'CASH',
        },
      });
      const res = createResponse();

      await createSalonBooking(req, res);

      expect(client.query).toHaveBeenCalledWith('ROLLBACK');
      expect(res.status).toHaveBeenCalledWith(409);
      expect(client.release).toHaveBeenCalled();
    });
  });
});
