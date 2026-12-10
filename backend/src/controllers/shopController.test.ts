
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
  getPublicShops,
  getShopDetails,
  getManagedShops,
  createShop,
  updateShop,
  updateShopStatus,
} from './shopController';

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
  role = 'Food Owner',
  body: Record<string, unknown> = {},
  params: Record<string, string> = {}
): AuthRequest {
  return {
    user: {
      id: 'user-123',
      email: 'owner@example.com',
      role,
    },
    body,
    params,
  } as unknown as AuthRequest;
}

const validShop = {
  shop_id: 'shop-123',
  owner_id: 'user-123',
  shop_name: 'Test Shop',
  shop_type: 'FOOD',
  location: 'Bethlehem',
  address: 'Main Street',
  phone: '0123456789',
  opening_hours: '08:00 - 17:00',
  is_active: true,
};

describe('Shop Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getPublicShops', () => {
    it('should return active Food and Salon shops only', async () => {
      const salonShop = {
        ...validShop,
        shop_id: 'shop-456',
        shop_name: 'Beauty Salon',
        shop_type: 'SALON',
      };

      mockPoolQuery.mockResolvedValue({
        rows: [validShop, salonShop],
      });

      const req = createRequest('Customer');
      const res = createResponse();

      await getPublicShops(req, res);

      const query = mockPoolQuery.mock.calls[0][0] as string;

      expect(query).toContain('WHERE is_active = TRUE');
      expect(query).toContain('ORDER BY created_at DESC');

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        shops: [validShop, salonShop],
      });
    });

    it('should return an empty list when no active shops exist', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [],
      });

      const req = createRequest('Customer');
      const res = createResponse();

      await getPublicShops(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE is_active = TRUE')
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        shops: [],
      });
    });
  });

  describe('getShopDetails', () => {
    it('should return food shop details and menu items', async () => {
      const menuItems = [
        {
          item_id: 'item-123',
          name: 'Burger',
          description: 'Beef burger',
          price: '85.00',
          image_url: null,
          is_available: true,
        },
      ];

      mockPoolQuery
        .mockResolvedValueOnce({
          rows: [validShop],
        })
        .mockResolvedValueOnce({
          rows: menuItems,
        });

      const req = createRequest(
        'Customer',
        {},
        { shop_id: 'shop-123' }
      );
      const res = createResponse();

      await getShopDetails(req, res);

      expect(mockPoolQuery).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('WHERE shop_id = $1'),
        ['shop-123']
      );

      expect(mockPoolQuery).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('FROM menu_items'),
        ['shop-123']
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        shop: validShop,
        menu_items: menuItems,
        services: [],
      });
    });

    it('should return salon shop details and services', async () => {
      const salonShop = {
        ...validShop,
        shop_type: 'SALON',
      };

      const services = [
        {
          service_id: 'service-123',
          name: 'Haircut',
          category: 'Hair',
          price: '150.00',
          duration_minutes: 45,
          is_available: true,
        },
      ];

      mockPoolQuery
        .mockResolvedValueOnce({
          rows: [salonShop],
        })
        .mockResolvedValueOnce({
          rows: services,
        });

      const req = createRequest(
        'Customer',
        {},
        { shop_id: 'shop-123' }
      );
      const res = createResponse();

      await getShopDetails(req, res);

      expect(mockPoolQuery).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('FROM services'),
        ['shop-123']
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        shop: salonShop,
        menu_items: [],
        services,
      });
    });

    it('should return 404 when the shop does not exist or is inactive', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [],
      });

      const req = createRequest(
        'Customer',
        {},
        { shop_id: 'missing-shop' }
      );
      const res = createResponse();

      await getShopDetails(req, res);

      expect(mockPoolQuery).toHaveBeenCalledTimes(1);
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Shop not found or is currently unavailable.',
      });
    });
  });

  describe('getManagedShops', () => {
    it('should return all shops for Admin', async () => {
      const adminRequest = createRequest('Admin');

      mockPoolQuery.mockResolvedValue({
        rows: [validShop],
      });

      const res = createResponse();

      await getManagedShops(adminRequest, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('JOIN users')
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        shops: [validShop],
      });
    });

    it('should return only the authenticated owner shops', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [validShop],
      });

      const req = createRequest('Food Owner');
      const res = createResponse();

      await getManagedShops(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE owner_id = $1'),
        ['user-123']
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        shops: [validShop],
      });
    });
  });

  describe('createShop', () => {
    it('should allow Food Owners to register FOOD shops', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [validShop],
      });

      const req = createRequest('Food Owner', {
        shop_name: ' Test Shop ',
        shop_type: 'FOOD',
        location: ' Bethlehem ',
        address: ' Main Street ',
        phone: '0123456789',
        opening_hours: '08:00 - 17:00',
      });

      const res = createResponse();

      await createShop(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO shops'),
        [
          'user-123',
          'Test Shop',
          'FOOD',
          'Bethlehem',
          'Main Street',
          '0123456789',
          '08:00 - 17:00',
        ]
      );

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Shop registered successfully.',
        shop: validShop,
      });
    });

    it('should allow Salon Owners to register SALON shops', async () => {
      const salonShop = {
        ...validShop,
        shop_type: 'SALON',
      };

      mockPoolQuery.mockResolvedValue({
        rows: [salonShop],
      });

      const req = createRequest('Salon Owner', {
        shop_name: 'Beauty Salon',
        shop_type: 'SALON',
        address: 'Main Street',
      });

      const res = createResponse();

      await createShop(req, res);

      expect(mockPoolQuery).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
    });

    it('should reject a Food Owner registering a SALON shop', async () => {
      const req = createRequest('Food Owner', {
        shop_name: 'Beauty Salon',
        shop_type: 'SALON',
        address: 'Main Street',
      });

      const res = createResponse();

      await createShop(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should reject a Salon Owner registering a FOOD shop', async () => {
      const req = createRequest('Salon Owner', {
        shop_name: 'Food Shop',
        shop_type: 'FOOD',
        address: 'Main Street',
      });

      const res = createResponse();

      await createShop(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should reject users who are not shop owners', async () => {
      const req = createRequest('Customer', {
        shop_name: 'Test Shop',
        shop_type: 'FOOD',
        address: 'Main Street',
      });

      const res = createResponse();

      await createShop(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should reject missing shop name', async () => {
      const req = createRequest('Food Owner', {
        shop_type: 'FOOD',
        address: 'Main Street',
      });

      const res = createResponse();

      await createShop(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should reject missing address', async () => {
      const req = createRequest('Food Owner', {
        shop_name: 'Test Shop',
        shop_type: 'FOOD',
      });

      const res = createResponse();

      await createShop(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });
  });

  describe('updateShop', () => {
    it('should update a shop owned by the authenticated user', async () => {
      const updatedShop = {
        ...validShop,
        shop_name: 'Updated Shop',
      };

      mockPoolQuery.mockResolvedValue({
        rows: [updatedShop],
      });

      const req = createRequest(
        'Food Owner',
        {
          shop_name: 'Updated Shop',
          location: 'Bethlehem',
          address: 'New Street',
          phone: '0123456789',
          opening_hours: '09:00 - 18:00',
        },
        { shop_id: 'shop-123' }
      );

      const res = createResponse();

      await updateShop(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('AND owner_id = $7'),
        [
          'Updated Shop',
          'Bethlehem',
          'New Street',
          '0123456789',
          '09:00 - 18:00',
          'shop-123',
          'user-123',
        ]
      );

      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('should reject updating a shop not owned by the user', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [],
      });

      const req = createRequest(
        'Food Owner',
        {
          shop_name: 'Updated Shop',
          address: 'New Street',
        },
        { shop_id: 'another-shop' }
      );

      const res = createResponse();

      await updateShop(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Shop not found or you do not own this shop.',
      });
    });
  });

  describe('updateShopStatus', () => {
    it('should update shop status when called by Admin', async () => {
      const inactiveShop = {
        ...validShop,
        is_active: false,
      };

      mockPoolQuery.mockResolvedValue({
        rows: [inactiveShop],
      });

      const req = createRequest(
        'Admin',
        { is_active: false },
        { shop_id: 'shop-123' }
      );

      const res = createResponse();

      await updateShopStatus(req, res);

      expect(mockPoolQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE shops'),
        [false, 'shop-123']
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Shop deactivated successfully.',
        shop: inactiveShop,
      });
    });

    it('should reject an invalid active status', async () => {
      const req = createRequest(
        'Admin',
        { is_active: 'false' },
        { shop_id: 'shop-123' }
      );

      const res = createResponse();

      await updateShopStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockPoolQuery).not.toHaveBeenCalled();
    });

    it('should return 404 when the shop does not exist', async () => {
      mockPoolQuery.mockResolvedValue({
        rows: [],
      });

      const req = createRequest(
        'Admin',
        { is_active: false },
        { shop_id: 'missing-shop' }
      );

      const res = createResponse();

      await updateShopStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });
});
