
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

import { createFoodOrder } from './foodOrderController';

jest.mock('../config/database', () => ({
  pool: {
    query: jest.fn(),
    connect: jest.fn(),
  },
}));

const mockPoolConnect: any = pool.connect;

const mockClientQuery: any = jest.fn();
const mockClientRelease: any = jest.fn();

const mockClient = {
  query: mockClientQuery,
  release: mockClientRelease,
};

const validShopId = '11111111-1111-4111-8111-111111111111';
const validCustomerId = '22222222-2222-4222-8222-222222222222';
const validCartId = '33333333-3333-4333-8333-333333333333';
const validItemId = '44444444-4444-4444-8444-444444444444';
const validOrderId = '55555555-5555-4555-8555-555555555555';

const validItem = {
  item_id: validItemId,
  quantity: 2,
  name: 'Burger',
  price: '38.00',
  is_available: true,
};

const validOrder = {
  order_id: validOrderId,
  customer_id: validCustomerId,
  shop_id: validShopId,
  status: 'PENDING',
  delivery_type: 'DELIVERY',
  delivery_fee: '30.00',
  subtotal: '76.00',
  total: '106.00',
  delivery_address: '123 Main Street, Bethlehem',
  payment_method: 'CASH',
  payment_status: 'UNPAID',
};

function createRequest(
  body: Record<string, unknown> = {},
  shopId = validShopId
): AuthRequest {
  return {
    params: { shop_id: shopId },
    body,
    user: {
      id: validCustomerId,
      email: 'customer@example.com',
      role: 'Customer',
    },
  } as unknown as AuthRequest;
}

function createResponse() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };

  return res as unknown as Response & {
    status: jest.Mock;
    json: jest.Mock;
  };
}

function mockSuccessfulOrder(
  paymentMethod: 'CASH' | 'CARD' | 'EFT' = 'CASH'
) {
  const paymentStatus =
    paymentMethod === 'EFT'
      ? 'AWAITING_VERIFICATION'
      : 'UNPAID';

  mockClientQuery
    .mockResolvedValueOnce({ rows: [] }) // BEGIN
    .mockResolvedValueOnce({
      rows: [{ shop_id: validShopId, shop_name: 'Test Food Shop' }],
    })
    .mockResolvedValueOnce({
      rows: [{ cart_id: validCartId }],
    })
    .mockResolvedValueOnce({
      rows: [validItem],
    })
    .mockResolvedValueOnce({
      rows: [
        {
          ...validOrder,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
        },
      ],
    })
    .mockResolvedValueOnce({ rows: [] }) // INSERT payment
    .mockResolvedValueOnce({ rows: [] }) // INSERT order item
    .mockResolvedValueOnce({ rows: [] }) // DELETE cart items
    .mockResolvedValueOnce({ rows: [] }) // UPDATE cart
    .mockResolvedValueOnce({ rows: [] }); // COMMIT
}

describe('createFoodOrder', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockPoolConnect.mockResolvedValue(mockClient);
  });

  it('creates an order linked to the customer and shop', async () => {
    mockSuccessfulOrder();

    const req = createRequest({
      delivery_address: '123 Main Street, Bethlehem',
      payment_method: 'CASH',
    });

    const res = createResponse();

    await createFoodOrder(req, res);

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO food_orders'),
      expect.arrayContaining([
        validCustomerId,
        validShopId,
      ])
    );

    expect(res.status).toHaveBeenCalledWith(201);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        order: expect.objectContaining({
          customer_id: validCustomerId,
          shop_id: validShopId,
          status: 'PENDING',
        }),
      })
    );

    expect(mockClientRelease).toHaveBeenCalled();
  });

  it('saves order items with their quantities and prices', async () => {
    mockSuccessfulOrder();

    const req = createRequest({
      delivery_address: '123 Main Street, Bethlehem',
      payment_method: 'CASH',
    });

    const res = createResponse();

    await createFoodOrder(req, res);

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO order_items'),
      [
        validOrderId,
        validItemId,
        2,
        '38.00',
      ]
    );

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [
          expect.objectContaining({
            item_id: validItemId,
            name: 'Burger',
            quantity: 2,
            price_at_time: '38.00',
            line_total: 76,
          }),
        ],
      })
    );
  });

  it('creates a payment record linked to the food order', async () => {
    mockSuccessfulOrder('CARD');

    const req = createRequest({
      delivery_address: '123 Main Street, Bethlehem',
      payment_method: 'CARD',
    });

    const res = createResponse();

    await createFoodOrder(req, res);

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO payments'),
      [
        validOrderId,
        validCustomerId,
        'CARD',
        106,
        'UNPAID',
      ]
    );
  });

  it('creates card orders as PENDING and UNPAID', async () => {
    mockSuccessfulOrder('CARD');

    const req = createRequest({
      delivery_address: '123 Main Street, Bethlehem',
      payment_method: 'CARD',
    });

    const res = createResponse();

    await createFoodOrder(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        order: expect.objectContaining({
          status: 'PENDING',
          payment_method: 'CARD',
          payment_status: 'UNPAID',
        }),
      })
    );
  });

  it('creates cash orders as PENDING and UNPAID', async () => {
    mockSuccessfulOrder('CASH');

    const req = createRequest({
      delivery_address: '123 Main Street, Bethlehem',
      payment_method: 'CASH',
    });

    const res = createResponse();

    await createFoodOrder(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        order: expect.objectContaining({
          status: 'PENDING',
          payment_method: 'CASH',
          payment_status: 'UNPAID',
        }),
      })
    );
  });

  it('marks EFT payments as awaiting verification', async () => {
    mockSuccessfulOrder('EFT');

    const req = createRequest({
      delivery_address: '123 Main Street, Bethlehem',
      payment_method: 'EFT',
    });

    const res = createResponse();

    await createFoodOrder(req, res);

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO payments'),
      [
        validOrderId,
        validCustomerId,
        'EFT',
        106,
        'AWAITING_VERIFICATION',
      ]
    );

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        order: expect.objectContaining({
          status: 'PENDING',
          payment_method: 'EFT',
          payment_status: 'AWAITING_VERIFICATION',
        }),
      })
    );
  });

  it('rejects an invalid shop ID', async () => {
    const req = createRequest(
      {
        delivery_address: '123 Main Street',
        payment_method: 'CASH',
      },
      'invalid-shop-id'
    );

    const res = createResponse();

    await createFoodOrder(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockPoolConnect).not.toHaveBeenCalled();
  });

  it('rejects a missing delivery address', async () => {
    const req = createRequest({
      payment_method: 'CASH',
    });

    const res = createResponse();

    await createFoodOrder(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockPoolConnect).not.toHaveBeenCalled();
  });

  it('rejects an invalid payment method', async () => {
    const req = createRequest({
      delivery_address: '123 Main Street',
      payment_method: 'CRYPTO',
    });

    const res = createResponse();

    await createFoodOrder(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(mockPoolConnect).not.toHaveBeenCalled();
  });

  it('rejects an unavailable food shop', async () => {
    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // Shop not found
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    const req = createRequest({
      delivery_address: '123 Main Street',
      payment_method: 'CASH',
    });

    const res = createResponse();

    await createFoodOrder(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(mockClientQuery).toHaveBeenCalledWith('ROLLBACK');
    expect(mockClientRelease).toHaveBeenCalled();
  });

  it('rolls back the transaction if saving an order item fails', async () => {
    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({
        rows: [{ shop_id: validShopId, shop_name: 'Test Food Shop' }],
      })
      .mockResolvedValueOnce({
        rows: [{ cart_id: validCartId }],
      })
      .mockResolvedValueOnce({
        rows: [validItem],
      })
      .mockResolvedValueOnce({
        rows: [{ ...validOrder }],
      })
      .mockResolvedValueOnce({ rows: [] }) // INSERT payment
      .mockRejectedValueOnce(new Error('Order item insert failed'))
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    const req = createRequest({
      delivery_address: '123 Main Street',
      payment_method: 'CASH',
    });

    const res = createResponse();

    await expect(createFoodOrder(req, res)).rejects.toThrow(
      'Order item insert failed'
    );

    expect(mockClientQuery).toHaveBeenCalledWith('ROLLBACK');
    expect(mockClientRelease).toHaveBeenCalled();
  });

  it('rolls back the order if creating its payment record fails', async () => {
    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({
        rows: [{ shop_id: validShopId, shop_name: 'Test Food Shop' }],
      })
      .mockResolvedValueOnce({
        rows: [{ cart_id: validCartId }],
      })
      .mockResolvedValueOnce({
        rows: [validItem],
      })
      .mockResolvedValueOnce({
        rows: [{ ...validOrder }],
      })
      .mockRejectedValueOnce(new Error('Payment insert failed'))
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    const req = createRequest({
      delivery_address: '123 Main Street',
      payment_method: 'CARD',
    });

    const res = createResponse();

    await expect(createFoodOrder(req, res)).rejects.toThrow(
      'Payment insert failed'
    );

    expect(mockClientQuery).toHaveBeenCalledWith('ROLLBACK');
    expect(mockClientRelease).toHaveBeenCalled();
  });
});
