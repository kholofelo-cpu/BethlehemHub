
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
  getFoodOwnerOrders,
  getFoodOwnerOrderDetails,
} from './foodOwnerOrderController';

jest.mock('../config/database', () => ({
  pool: {
    query: jest.fn(),
  },
}));

const mockPoolQuery = pool.query as any;

const ownerId = '11111111-1111-4111-8111-111111111111';
const orderId = '33333333-3333-4333-8333-333333333333';

const mockOrder = {
  order_id: orderId,
  customer_id: '44444444-4444-4444-8444-444444444444',
  customer_name: 'Test Customer',
  customer_email: 'customer@example.com',
  shop_id: '55555555-5555-4555-8555-555555555555',
  shop_name: 'Test Food Shop',
  status: 'PENDING',
  delivery_type: 'DELIVERY',
  delivery_fee: '30.00',
  subtotal: '100.00',
  total: '130.00',
  delivery_address: 'Test Address',
  payment_method: 'CASH',
  payment_status: 'UNPAID',
  created_at: new Date('2026-12-10T10:00:00.000Z'),
  items: [
    {
      item_id: '66666666-6666-4666-8666-666666666666',
      name: 'Beef Burger',
      quantity: 1,
      price_at_time: '100.00',
      line_total: '100.00',
    },
  ],
};

const createRequest = (
  query: Record<string, unknown> = {},
  params: Record<string, string> = {}
): AuthRequest =>
  ({
    user: {
      id: ownerId,
      email: 'owner@example.com',
      role: 'Food Owner',
    },
    query,
    params,
  }) as unknown as AuthRequest;

const createResponse = (): Response => {
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };

  return response as unknown as Response;
};

describe('Food Owner Order Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getFoodOwnerOrders', () => {
    it('returns orders belonging to the authenticated food owner', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [mockOrder],
      });

      const req = createRequest();
      const res = createResponse();

      await getFoodOwnerOrders(req, res);

      expect(mockPoolQuery).toHaveBeenCalledTimes(1);

      const [sql, values] = mockPoolQuery.mock.calls[0];

      expect(sql).toContain('s.owner_id = $1');
      expect(sql).toContain("s.shop_type = 'FOOD'");
      expect(values).toEqual([ownerId, null]);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          orders: [mockOrder],
        })
      );
    });

    it('filters orders by status when a valid status is supplied', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [mockOrder],
      });

      const req = createRequest({
        status: 'PENDING',
      });

      const res = createResponse();

      await getFoodOwnerOrders(req, res);

      expect(mockPoolQuery).toHaveBeenCalledTimes(1);

      const [sql, values] = mockPoolQuery.mock.calls[0];

      expect(sql).toContain('fo.status = $2');
      expect(values).toEqual([ownerId, 'PENDING']);

      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('rejects an invalid status without querying the database', async () => {
      const req = createRequest({
        status: 'INVALID_STATUS',
      });

      const res = createResponse();

      await getFoodOwnerOrders(req, res);

      expect(mockPoolQuery).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalled();
    });
  });

  describe('getFoodOwnerOrderDetails', () => {
    it('returns details for an order belonging to the authenticated owner', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [mockOrder],
      });

      const req = createRequest({}, {
        order_id: orderId,
      });

      const res = createResponse();

      await getFoodOwnerOrderDetails(req, res);

      expect(mockPoolQuery).toHaveBeenCalledTimes(1);

      const [sql, values] = mockPoolQuery.mock.calls[0];

      expect(sql).toContain('fo.order_id = $1');
      expect(sql).toContain('s.owner_id = $2');
      expect(sql).toContain("s.shop_type = 'FOOD'");
      expect(values).toEqual([orderId, ownerId]);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          order: mockOrder,
        })
      );
    });

    it('returns 404 when the order does not belong to the owner or does not exist', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [],
      });

      const req = createRequest({}, {
        order_id: orderId,
      });

      const res = createResponse();

      await getFoodOwnerOrderDetails(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.any(String),
        [orderId, ownerId]
      );

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalled();
    });

    it('rejects an invalid order ID without querying the database', async () => {
      const req = createRequest({}, {
        order_id: 'not-a-valid-uuid',
      });

      const res = createResponse();

      await getFoodOwnerOrderDetails(req, res);

      expect(mockPoolQuery).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalled();
    });
  });
});
