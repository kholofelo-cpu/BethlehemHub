
import type { Response } from 'express';

import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

const SHOP_TYPES = ['FOOD', 'SALON'] as const;

type ShopType = (typeof SHOP_TYPES)[number];

const OWNER_SHOP_TYPES: Record<string, ShopType> = {
  'Food Owner': 'FOOD',
  'Salon Owner': 'SALON',
};

export async function getPublicShops(
  _req: AuthRequest,
  res: Response
): Promise<void> {
  const result = await pool.query(
    `SELECT shop_id, shop_name, shop_type, location, address,
            phone, opening_hours, rating, created_at
     FROM shops
     WHERE is_active = TRUE
     ORDER BY created_at DESC`
  );

  res.status(200).json({
    success: true,
    shops: result.rows,
  });
}

export async function getShopDetails(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { shop_id } = req.params;

  const shopResult = await pool.query(
    `SELECT shop_id, shop_name, shop_type, location, address,
            phone, opening_hours, rating, is_active, created_at
     FROM shops
     WHERE shop_id = $1
       AND is_active = TRUE`,
    [shop_id]
  );

  if (shopResult.rows.length === 0) {
    res.status(404).json({
      success: false,
      error: 'Shop not found or is currently unavailable.',
    });
    return;
  }

  const shop = shopResult.rows[0];

  if (shop.shop_type === 'FOOD') {
    const menuResult = await pool.query(
      `SELECT item_id, name, description, price, image_url,
              is_available, created_at
       FROM menu_items
       WHERE shop_id = $1
       ORDER BY created_at DESC`,
      [shop_id]
    );

    res.status(200).json({
      success: true,
      shop,
      menu_items: menuResult.rows,
      services: [],
    });

    return;
  }

  if (shop.shop_type === 'SALON') {
    const servicesResult = await pool.query(
      `SELECT service_id, name, category, price, duration_minutes,
              is_available, created_at
       FROM services
       WHERE shop_id = $1
       ORDER BY created_at DESC`,
      [shop_id]
    );

    res.status(200).json({
      success: true,
      shop,
      menu_items: [],
      services: servicesResult.rows,
    });

    return;
  }

  res.status(500).json({
    success: false,
    error: 'Unsupported shop category.',
  });
}

export async function getManagedShops(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const isAdmin = req.user!.role === 'Admin';

  const result = isAdmin
    ? await pool.query(
        `SELECT s.*, u.name AS owner_name, u.email AS owner_email
         FROM shops s
         JOIN users u ON u.id = s.owner_id
         ORDER BY s.created_at DESC`
      )
    : await pool.query(
        `SELECT *
         FROM shops
         WHERE owner_id = $1
         ORDER BY created_at DESC`,
        [req.user!.id]
      );

  res.status(200).json({
    success: true,
    shops: result.rows,
  });
}

export async function createShop(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const {
    shop_name,
    shop_type,
    location,
    address,
    phone,
    opening_hours,
  } = req.body || {};

  const allowedShopType = OWNER_SHOP_TYPES[req.user!.role];

  if (!allowedShopType) {
    res.status(403).json({
      success: false,
      error: 'Only food and salon owners can register shops.',
    });
    return;
  }

  if (
    typeof shop_name !== 'string' ||
    !shop_name.trim() ||
    typeof address !== 'string' ||
    !address.trim()
  ) {
    res.status(400).json({
      success: false,
      error: 'Shop name and address are required.',
    });
    return;
  }

  if (shop_type !== allowedShopType) {
    res.status(403).json({
      success: false,
      error: `Your account can only register ${allowedShopType.toLowerCase()} shops.`,
    });
    return;
  }

  const optionalTextFields = [
    ['location', location],
    ['phone', phone],
    ['opening hours', opening_hours],
  ] as const;

  for (const [field, value] of optionalTextFields) {
    if (value !== undefined && value !== null && typeof value !== 'string') {
      res.status(400).json({
        success: false,
        error: `${field} must be text.`,
      });
      return;
    }
  }

  const result = await pool.query(
    `INSERT INTO shops
      (owner_id, shop_name, shop_type, location, address, phone, opening_hours)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      req.user!.id,
      shop_name.trim(),
      allowedShopType,
      typeof location === 'string' && location.trim()
        ? location.trim()
        : 'Bethlehem',
      address.trim(),
      typeof phone === 'string' ? phone.trim() || null : null,
      typeof opening_hours === 'string'
        ? opening_hours.trim() || null
        : null,
    ]
  );

  res.status(201).json({
    success: true,
    message: 'Shop registered successfully.',
    shop: result.rows[0],
  });
}

export async function updateShop(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { shop_id } = req.params;

  const {
    shop_name,
    location,
    address,
    phone,
    opening_hours,
  } = req.body || {};

  if (
    typeof shop_name !== 'string' ||
    !shop_name.trim() ||
    typeof address !== 'string' ||
    !address.trim()
  ) {
    res.status(400).json({
      success: false,
      error: 'Shop name and address are required.',
    });
    return;
  }

  const optionalTextFields = [
    ['location', location],
    ['phone', phone],
    ['opening hours', opening_hours],
  ] as const;

  for (const [field, value] of optionalTextFields) {
    if (value !== undefined && value !== null && typeof value !== 'string') {
      res.status(400).json({
        success: false,
        error: `${field} must be text.`,
      });
      return;
    }
  }

  const result = await pool.query(
    `UPDATE shops
     SET shop_name = $1,
         location = $2,
         address = $3,
         phone = $4,
         opening_hours = $5
     WHERE shop_id = $6
       AND owner_id = $7
     RETURNING *`,
    [
      shop_name.trim(),
      typeof location === 'string' && location.trim()
        ? location.trim()
        : 'Bethlehem',
      address.trim(),
      typeof phone === 'string' ? phone.trim() || null : null,
      typeof opening_hours === 'string'
        ? opening_hours.trim() || null
        : null,
      shop_id,
      req.user!.id,
    ]
  );

  if (result.rows.length === 0) {
    res.status(404).json({
      success: false,
      error: 'Shop not found or you do not own this shop.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: 'Shop updated successfully.',
    shop: result.rows[0],
  });
}

export async function updateShopStatus(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { shop_id } = req.params;
  const { is_active } = req.body || {};

  if (typeof is_active !== 'boolean') {
    res.status(400).json({
      success: false,
      error: 'A valid active status is required.',
    });
    return;
  }

  const result = await pool.query(
    `UPDATE shops
     SET is_active = $1
     WHERE shop_id = $2
     RETURNING *`,
    [is_active, shop_id]
  );

  if (result.rows.length === 0) {
    res.status(404).json({
      success: false,
      error: 'Shop not found.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: `Shop ${is_active ? 'activated' : 'deactivated'} successfully.`,
    shop: result.rows[0],
  });
}
