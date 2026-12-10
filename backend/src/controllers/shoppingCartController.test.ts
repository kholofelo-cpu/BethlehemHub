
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
  getShoppingCart,
  addCartItem,
  updateCartItemQuantity,
  removeCartItem,
  clearShoppingCart,
} from './shoppingCartController';

jest.mock('../config/database', () => ({
  pool: {
    query: jest.fn(),
    connect: jest.fn(),
  },
}));

const mockPoolQuery: any = pool.query;
const mockPoolConnect: any = pool.connect;

const mockClientQuery: any = jest.fn();
const mockClientRelease: any = jest.fn();

const mockClient = {
  query: mockClientQuery,
  release: mockClientRelease,
};

const SHOP_ID = '11111111-1111-4111-8111-111111111111';
const ITEM_ID = '22222222-2222-4222-8222-222222222222';
const CART_ID = '33333333-3333-4333-8333-333333333333';
const USER_ID = '44444444-4444-4444-8444-444444444444';

function createResponse(): Response {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
}

function createRequest(
  body: Record<string, unknown> = {},
  params: Record<string, string> = {}
): AuthRequest {
  return {
    user: {
      id: USER_ID,
      email: 'customer@example.com',
      role: 'Customer',
    },
    body,
    params,
  } as unknown as AuthRequest;
}

const validCart = {
  cart_id: CART_ID,
  customer_id: USER_ID,
  shop_id: SHOP_ID,
  shop_name: 'Test Food Shop',
  is_active: true,
};

const validCartItem = {
  cart_item_id: '55555555-5555-4555-8555-555555555555',
  item_id: ITEM_ID,
  quantity: 2,
  name: 'Burger',
  price: '85.00',
  line_total: '170.00',
};

describe('Shopping Cart Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getShoppingCart', () => {
    it('should return an empty cart when the customer has no cart', async () => {
      mockPoolQuery.mockResolvedValueOnce({ rows: [] });

      const req = createRequest({}, { shop_id: SHOP_ID });
      const res = createResponse();

      await getShoppingCart(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE sc.customer_id = $1'),
        [USER_ID, SHOP_ID]
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        cart: null,
        items: [],
        subtotal: 0,
        item_count: 0,
      });
    });

    it('should return cart items and calculate subtotal and item count', async () => {
      mockPoolQuery
        .mockResolvedValueOnce({ rows: [validCart] })
        .mockResolvedValueOnce({
          rows: [
            validCartItem,
            {
              ...validCartItem,
              cart_item_id: '66666666-6666-4666-8666-666666666666',
              item_id: '77777777-7777-4777-8777-777777777777',
              quantity: 1,
              name: 'Chips',
              line_total: '30.00',
            },
          ],
        });

      const req = createRequest({}, { shop_id: SHOP_ID });
      const res = createResponse();

      await getShoppingCart(req, res);

      expect(mockPoolQuery).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('WHERE sc.customer_id = $1'),
        [USER_ID, SHOP_ID]
      );

      expect(mockPoolQuery).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('FROM shopping_cart_items'),
        [CART_ID]
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        cart: validCart,
        items: expect.any(Array),
        subtotal: 200,
        item_count: 3,
      });
    });

    it('should reject an invalid shop ID', async () => {
      const req = createRequest({}, { shop_id: 'invalid-id' });
      const res = createResponse();

      await getShoppingCart(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should only retrieve the authenticated customer cart', async () => {
      mockPoolQuery.mockResolvedValueOnce({ rows: [] });

      const req = createRequest({}, { shop_id: SHOP_ID });
      const res = createResponse();

      await getShoppingCart(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.any(String),
        [USER_ID, SHOP_ID]
      );
    });
  });

  describe('addCartItem', () => {
    it('should add an available menu item to the customer cart', async () => {
      mockPoolConnect.mockResolvedValue(mockClient);

      mockClientQuery
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ cart_id: CART_ID }] })
        .mockResolvedValueOnce({ rows: [validCartItem] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      const req = createRequest(
        { item_id: ITEM_ID, quantity: 2 },
        { shop_id: SHOP_ID }
      );
      const res = createResponse();

      await addCartItem(req, res);

      expect(mockPoolConnect).toHaveBeenCalled();

      expect(mockClientQuery).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('INSERT INTO shopping_carts'),
        [USER_ID, SHOP_ID]
      );

      expect(mockClientQuery).toHaveBeenNthCalledWith(
        3,
        expect.stringContaining('INSERT INTO shopping_cart_items'),
        [CART_ID, ITEM_ID, 2, SHOP_ID]
      );

      expect(mockClientQuery).toHaveBeenCalledWith('COMMIT');

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Item added to shopping cart successfully.',
        cart_item: validCartItem,
      });

      expect(mockClientRelease).toHaveBeenCalled();
    });

    it('should reject an invalid menu item ID', async () => {
      const req = createRequest(
        { item_id: 'invalid-id', quantity: 1 },
        { shop_id: SHOP_ID }
      );
      const res = createResponse();

      await addCartItem(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolConnect).not.toHaveBeenCalled();
    });

    it('should reject a zero or negative quantity', async () => {
      const req = createRequest(
        { item_id: ITEM_ID, quantity: 0 },
        { shop_id: SHOP_ID }
      );
      const res = createResponse();

      await addCartItem(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolConnect).not.toHaveBeenCalled();
    });

    it('should reject a decimal quantity', async () => {
      const req = createRequest(
        { item_id: ITEM_ID, quantity: 1.5 },
        { shop_id: SHOP_ID }
      );
      const res = createResponse();

      await addCartItem(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolConnect).not.toHaveBeenCalled();
    });

    it('should reject an unavailable food shop', async () => {
      mockPoolConnect.mockResolvedValue(mockClient);

      mockClientQuery
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      const req = createRequest(
        { item_id: ITEM_ID, quantity: 1 },
        { shop_id: SHOP_ID }
      );
      const res = createResponse();

      await addCartItem(req, res);

      expect(mockClientQuery).toHaveBeenCalledWith('ROLLBACK');
      expect(res.status).toHaveBeenCalledWith(404);
      expect(mockClientRelease).toHaveBeenCalled();
    });

    it('should reject an unavailable or incorrectly assigned menu item', async () => {
      mockPoolConnect.mockResolvedValue(mockClient);

      mockClientQuery
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ cart_id: CART_ID }] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      const req = createRequest(
        { item_id: ITEM_ID, quantity: 1 },
        { shop_id: SHOP_ID }
      );
      const res = createResponse();

      await addCartItem(req, res);

      expect(mockClientQuery).toHaveBeenNthCalledWith(
        3,
        expect.stringContaining('mi.is_available = TRUE'),
        [CART_ID, ITEM_ID, 1, SHOP_ID]
      );

      expect(mockClientQuery).toHaveBeenCalledWith('ROLLBACK');
      expect(res.status).toHaveBeenCalledWith(404);
      expect(mockClientRelease).toHaveBeenCalled();
    });
  });

  describe('updateCartItemQuantity', () => {
    it('should update the quantity of the authenticated customer cart item', async () => {
      mockPoolQuery
        .mockResolvedValueOnce({ rows: [validCartItem] })
        .mockResolvedValueOnce({ rows: [] });

      const req = createRequest(
        { quantity: 5 },
        { shop_id: SHOP_ID, item_id: ITEM_ID }
      );
      const res = createResponse();

      await updateCartItemQuantity(req, res);

      expect(mockPoolQuery).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('UPDATE shopping_cart_items'),
        [5, USER_ID, SHOP_ID, ITEM_ID]
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Shopping cart quantity updated.',
        cart_item: validCartItem,
      });
    });

    it('should reject an invalid quantity', async () => {
      const req = createRequest(
        { quantity: -1 },
        { shop_id: SHOP_ID, item_id: ITEM_ID }
      );
      const res = createResponse();

      await updateCartItemQuantity(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should return 404 when the item does not belong to the customer cart', async () => {
      mockPoolQuery.mockResolvedValueOnce({ rows: [] });

      const req = createRequest(
        { quantity: 3 },
        { shop_id: SHOP_ID, item_id: ITEM_ID }
      );
      const res = createResponse();

      await updateCartItemQuantity(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(mockPoolQuery).toHaveBeenCalledTimes(1);
    });
  });

  describe('removeCartItem', () => {
    it('should remove an item from the authenticated customer cart', async () => {
      mockPoolQuery
        .mockResolvedValueOnce({ rows: [validCartItem] })
        .mockResolvedValueOnce({ rows: [] });

      const req = createRequest(
        {},
        { shop_id: SHOP_ID, item_id: ITEM_ID }
      );
      const res = createResponse();

      await removeCartItem(req, res);

      expect(mockPoolQuery).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('DELETE FROM shopping_cart_items'),
        [USER_ID, SHOP_ID, ITEM_ID]
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Item removed from shopping cart.',
      });
    });

    it('should return 404 when the item is not in the customer cart', async () => {
      mockPoolQuery.mockResolvedValueOnce({ rows: [] });

      const req = createRequest(
        {},
        { shop_id: SHOP_ID, item_id: ITEM_ID }
      );
      const res = createResponse();

      await removeCartItem(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('should reject an invalid item ID', async () => {
      const req = createRequest(
        {},
        { shop_id: SHOP_ID, item_id: 'invalid-id' }
      );
      const res = createResponse();

      await removeCartItem(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });
  });

  describe('clearShoppingCart', () => {
    it('should clear the authenticated customer cart', async () => {
      mockPoolQuery.mockResolvedValueOnce({
        rows: [{ cart_id: CART_ID }],
      });

      const req = createRequest({}, { shop_id: SHOP_ID });
      const res = createResponse();

      await clearShoppingCart(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM shopping_carts'),
        [USER_ID, SHOP_ID]
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Shopping cart cleared successfully.',
      });
    });

    it('should return a successful response when the cart is already empty', async () => {
      mockPoolQuery.mockResolvedValueOnce({ rows: [] });

      const req = createRequest({}, { shop_id: SHOP_ID });
      const res = createResponse();

      await clearShoppingCart(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Shopping cart is already empty.',
      });
    });
  });
});
