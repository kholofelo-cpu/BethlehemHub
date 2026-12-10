
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import type { Response } from 'express';
import type { PoolClient } from 'pg';
import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

import {
  getFoodOwnerOrders,
  getFoodOwnerOrderDetails,
  updateFoodOwnerOrderStatus,
} from './foodOwnerOrderController';

jest.mock('../config/database', () => ({
  pool: {
    query: jest.fn(),
    connect: jest.fn(),
  },
}));

type MockQueryResult = {
  rows: Record<string, unknown>[];
  rowCount?: number;
};

type MockQuery = (...args: unknown[]) => Promise<MockQueryResult>;

const mockPoolQuery = pool.query as unknown as jest.Mock<MockQuery>;
const mockPoolConnect = pool.connect as unknown as jest.Mock<
  () => Promise<PoolClient>
>;

const ownerId = '11111111-1111-4111-8111-111111111111';
const orderId = '33333333-3333-4333-8333-333333333333';

const mockOrder = {
  order_id: orderId,
  customer_id: '44444444-4444-4444-8444-444444444444',
  shop_id: '55555555-5555-4555-8555-555555555555',
  status: 'PENDING',
  delivery_type: 'DELIVERY',
  subtotal: 76,
  delivery_fee: 30,
  total: 106,
};

const createRequest = (
  overrides: Record<string, unknown> = {}
): AuthRequest =>
  ({
    user: { id: ownerId },
    params: {},
    query: {},
    body: {},
    ...overrides,
  }) as unknown as AuthRequest;

const createResponse = () => {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };

  return res as unknown as Response & {
    status: jest.Mock;
    json: jest.Mock;
  };
};

const createMockClient = (
  order: Record<string, unknown> | null = mockOrder
) => {
  const query = jest.fn<MockQuery>(async (...args: unknown[]) => {
    const sql = String(args[0] ?? '').trim().toUpperCase();

    if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(sql)) {
      return { rows: [], rowCount: 0 };
    }

    if (sql.startsWith('SELECT')) {
      return {
        rows: order ? [order] : [],
        rowCount: order ? 1 : 0,
      };
    }

    if (sql.startsWith('UPDATE')) {
      return {
        rows: order
          ? [{ order_id: order.order_id, status: 'ACCEPTED' }]
          : [],
        rowCount: order ? 1 : 0,
      };
    }

    if (sql.startsWith('INSERT')) {
      return { rows: [], rowCount: 1 };
    }

    return { rows: [], rowCount: 0 };
  });

  const client = {
    query,
    release: jest.fn(),
  };

  mockPoolConnect.mockResolvedValue(client as unknown as PoolClient);

  return client;
};

describe('Food Owner Order Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getFoodOwnerOrders', () => {
    it('returns orders belonging to the authenticated food owner', async () => {
      const req = createRequest();
      const res = createResponse();

      mockPoolQuery.mockResolvedValueOnce({
        rows: [mockOrder],
      });

      await getFoodOwnerOrders(req, res);

      expect(mockPoolQuery).toHaveBeenCalledTimes(1);
      expect(String(mockPoolQuery.mock.calls[0][0])).toContain(
        's.owner_id = $1'
      );
      expect(String(mockPoolQuery.mock.calls[0][0])).toContain(
        "s.shop_type = 'FOOD'"
      );
      expect(mockPoolQuery.mock.calls[0][1]).toEqual([ownerId, null]);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        orders: [mockOrder],
      });
    });

    it('filters orders by status when a valid status is supplied', async () => {
      const req = createRequest({
        query: { status: 'PENDING' },
      });
      const res = createResponse();

      mockPoolQuery.mockResolvedValueOnce({
        rows: [mockOrder],
      });

      await getFoodOwnerOrders(req, res);

      expect(mockPoolQuery.mock.calls[0][1]).toEqual([
        ownerId,
        'PENDING',
      ]);
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('rejects an invalid status without querying the database', async () => {
      const req = createRequest({
        query: { status: 'INVALID_STATUS' },
      });
      const res = createResponse();

      await getFoodOwnerOrders(req, res);

      expect(mockPoolQuery).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Invalid order status filter.',
      });
    });
  });

  describe('getFoodOwnerOrderDetails', () => {
    it('returns details for an order belonging to the authenticated owner', async () => {
      const orderWithItems = {
        ...mockOrder,
        items: [],
      };

      const req = createRequest({
        params: { order_id: orderId },
      });
      const res = createResponse();

      mockPoolQuery.mockResolvedValueOnce({
        rows: [orderWithItems],
      });

      await getFoodOwnerOrderDetails(req, res);

      expect(mockPoolQuery).toHaveBeenCalledTimes(1);
      expect(String(mockPoolQuery.mock.calls[0][0])).toContain(
        's.owner_id = $2'
      );
      expect(mockPoolQuery.mock.calls[0][1]).toEqual([
        orderId,
        ownerId,
      ]);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        order: orderWithItems,
      });
    });

    it('returns 404 when the order does not belong to the owner or does not exist', async () => {
      const req = createRequest({
        params: { order_id: orderId },
      });
      const res = createResponse();

      mockPoolQuery.mockResolvedValueOnce({
        rows: [],
      });

      await getFoodOwnerOrderDetails(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Order not found.',
      });
    });

    it('rejects an invalid order ID without querying the database', async () => {
      const req = createRequest({
        params: { order_id: 'invalid-id' },
      });
      const res = createResponse();

      await getFoodOwnerOrderDetails(req, res);

      expect(mockPoolQuery).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
    });
  });

  describe('updateFoodOwnerOrderStatus', () => {
    it('accepts a pending order and records the status change', async () => {
      const req = createRequest({
        params: { order_id: orderId },
        body: { status: 'ACCEPTED' },
      });
      const res = createResponse();
      const client = createMockClient();

      await updateFoodOwnerOrderStatus(req, res);

      expect(client.query).toHaveBeenCalledTimes(5);
      expect(client.query.mock.calls[0][0]).toBe('BEGIN');

      expect(String(client.query.mock.calls[1][0])).toContain(
        'FOR UPDATE OF fo'
      );

      expect(String(client.query.mock.calls[2][0])).toContain(
        'UPDATE food_orders'
      );

      expect(String(client.query.mock.calls[3][0])).toContain(
        'order_status_history'
      );

      expect(client.query.mock.calls[3][1]).toEqual([
        orderId,
        'PENDING',
        'ACCEPTED',
        ownerId,
      ]);

      expect(client.query.mock.calls[4][0]).toBe('COMMIT');
      expect(client.release).toHaveBeenCalled();

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Order status updated successfully.',
        order: {
          order_id: orderId,
          status: 'ACCEPTED',
        },
      });
    });

    it('rejects an invalid status without connecting to the database', async () => {
      const req = createRequest({
        params: { order_id: orderId },
        body: { status: 'INVALID_STATUS' },
      });
      const res = createResponse();

      await updateFoodOwnerOrderStatus(req, res);

      expect(mockPoolConnect).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('rejects an invalid order ID without connecting to the database', async () => {
      const req = createRequest({
        params: { order_id: 'invalid-id' },
        body: { status: 'ACCEPTED' },
      });
      const res = createResponse();

      await updateFoodOwnerOrderStatus(req, res);

      expect(mockPoolConnect).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('rejects an invalid transition and rolls back the transaction', async () => {
      const req = createRequest({
        params: { order_id: orderId },
        body: { status: 'DELIVERED' },
      });
      const res = createResponse();

      const client = createMockClient({
        ...mockOrder,
        status: 'PENDING',
      });

      await updateFoodOwnerOrderStatus(req, res);

      expect(client.query).toHaveBeenCalledWith('ROLLBACK');
      expect(client.release).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(409);
    });

    it('returns 404 when the order does not belong to the food owner', async () => {
      const req = createRequest({
        params: { order_id: orderId },
        body: { status: 'ACCEPTED' },
      });
      const res = createResponse();

      const client = createMockClient(null);

      await updateFoodOwnerOrderStatus(req, res);

      expect(client.query).toHaveBeenCalledWith('ROLLBACK');
      expect(client.release).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('allows pickup orders to move from READY directly to DELIVERED', async () => {
      const req = createRequest({
        params: { order_id: orderId },
        body: { status: 'DELIVERED' },
      });
      const res = createResponse();

      const client = createMockClient({
        ...mockOrder,
        status: 'READY',
        delivery_type: 'PICKUP',
      });

      await updateFoodOwnerOrderStatus(req, res);

      expect(client.query.mock.calls[3][1]).toEqual([
        orderId,
        'READY',
        'DELIVERED',
        ownerId,
      ]);

      expect(client.query).toHaveBeenCalledWith('COMMIT');
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('rejects delivery orders moving directly from READY to DELIVERED', async () => {
      const req = createRequest({
        params: { order_id: orderId },
        body: { status: 'DELIVERED' },
      });
      const res = createResponse();

      const client = createMockClient({
        ...mockOrder,
        status: 'READY',
        delivery_type: 'DELIVERY',
      });

      await updateFoodOwnerOrderStatus(req, res);

      expect(client.query).toHaveBeenCalledWith('ROLLBACK');
      expect(res.status).toHaveBeenCalledWith(409);
    });

    it('does not allow a completed order to be changed again', async () => {
      const req = createRequest({
        params: { order_id: orderId },
        body: { status: 'ACCEPTED' },
      });
      const res = createResponse();

      const client = createMockClient({
        ...mockOrder,
        status: 'DELIVERED',
      });

      await updateFoodOwnerOrderStatus(req, res);

      expect(client.query).toHaveBeenCalledWith('ROLLBACK');
      expect(res.status).toHaveBeenCalledWith(409);
    });
  });
});
