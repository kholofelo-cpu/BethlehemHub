
import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import type { Response } from 'express';

import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';
import {
  getDriverDeliveries,
  getDriverDeliveryDetails,
} from './driverOrderController';

jest.mock('../config/database', () => ({
  pool: {
    query: jest.fn(),
    connect: jest.fn(),
  },
}));

const mockQuery = pool.query as jest.MockedFunction<typeof pool.query>;

const DRIVER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_DRIVER_ID = '22222222-2222-4222-8222-222222222222';
const ORDER_ID = '33333333-3333-4333-8333-333333333333';

function createRequest(
  params: Record<string, string> = {},
  driverId = DRIVER_ID
): AuthRequest {
  return {
    params,
    user: {
      id: driverId,
      email: 'driver@example.com',
      role: 'Driver',
    },
  } as unknown as AuthRequest;
}

function createResponse() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };

  return res as unknown as Response & typeof res;
}

describe('Driver Order Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getDriverDeliveries', () => {
    it('returns deliveries assigned to the authenticated driver', async () => {
      const orders = [
        {
          order_id: ORDER_ID,
          status: 'READY',
          delivery_type: 'DELIVERY',
          delivery_address: '123 Main Street',
          items: [],
        },
      ];

      mockQuery.mockResolvedValue({ rows: orders } as never);

      const req = createRequest();
      const res = createResponse();

      await getDriverDeliveries(req, res);

      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockQuery.mock.calls[0][0]).toContain(
        'fo.driver_id = $1'
      );
      expect(mockQuery.mock.calls[0][0]).toContain(
        "fo.delivery_type = 'DELIVERY'"
      );
      expect(mockQuery).toHaveBeenCalledWith(
        expect.any(String),
        [DRIVER_ID]
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        orders,
      });
    });

    it('returns an empty list when the driver has no assigned deliveries', async () => {
      mockQuery.mockResolvedValue({ rows: [] } as never);

      const req = createRequest();
      const res = createResponse();

      await getDriverDeliveries(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        orders: [],
      });
    });

    it('uses the authenticated driver ID rather than another driver ID', async () => {
      mockQuery.mockResolvedValue({ rows: [] } as never);

      const req = createRequest({}, OTHER_DRIVER_ID);
      const res = createResponse();

      await getDriverDeliveries(req, res);

      expect(mockQuery).toHaveBeenCalledWith(
        expect.any(String),
        [OTHER_DRIVER_ID]
      );
    });
  });

  describe('getDriverDeliveryDetails', () => {
    it('returns details for a delivery assigned to the authenticated driver', async () => {
      const order = {
        order_id: ORDER_ID,
        status: 'ON_THE_WAY',
        delivery_type: 'DELIVERY',
        delivery_address: '123 Main Street',
        items: [],
      };

      mockQuery.mockResolvedValue({ rows: [order] } as never);

      const req = createRequest({ order_id: ORDER_ID });
      const res = createResponse();

      await getDriverDeliveryDetails(req, res);

      expect(mockQuery).toHaveBeenCalledWith(
        expect.any(String),
        [ORDER_ID, DRIVER_ID]
      );

      expect(mockQuery.mock.calls[0][0]).toContain(
        'fo.order_id = $1'
      );
      expect(mockQuery.mock.calls[0][0]).toContain(
        'fo.driver_id = $2'
      );
      expect(mockQuery.mock.calls[0][0]).toContain(
        "fo.delivery_type = 'DELIVERY'"
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        order,
      });
    });

    it('rejects an invalid order ID', async () => {
      const req = createRequest({ order_id: 'invalid-id' });
      const res = createResponse();

      await getDriverDeliveryDetails(req, res);

      expect(mockQuery).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'A valid order ID is required.',
      });
    });

    it('returns 404 when the delivery is not assigned to the driver', async () => {
      mockQuery.mockResolvedValue({ rows: [] } as never);

      const req = createRequest({ order_id: ORDER_ID });
      const res = createResponse();

      await getDriverDeliveryDetails(req, res);

      expect(mockQuery).toHaveBeenCalledWith(
        expect.any(String),
        [ORDER_ID, DRIVER_ID]
      );

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Delivery not found.',
      });
    });

    it('checks details using the authenticated driver account', async () => {
      mockQuery.mockResolvedValue({ rows: [] } as never);

      const req = createRequest(
        { order_id: ORDER_ID },
        OTHER_DRIVER_ID
      );
      const res = createResponse();

      await getDriverDeliveryDetails(req, res);

      expect(mockQuery).toHaveBeenCalledWith(
        expect.any(String),
        [ORDER_ID, OTHER_DRIVER_ID]
      );
    });
  });
});
