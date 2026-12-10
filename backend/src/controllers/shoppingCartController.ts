
import type { Response } from 'express';

import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function validateShopId(shopId: string, res: Response): boolean {
  if (!isValidUuid(shopId)) {
    res.status(400).json({
      success: false,
      error: 'A valid shop ID is required.',
    });
    return false;
  }

  return true;
}

// GET /api/cart/:shop_id
export async function getShoppingCart(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const shopId = req.params.shop_id;

  if (!validateShopId(shopId, res)) return;

  const cartResult = await pool.query(
    `SELECT sc.cart_id, sc.customer_id, sc.shop_id,
            sc.created_at, sc.updated_at,
            s.shop_name, s.is_active
     FROM shopping_carts sc
     JOIN shops s ON s.shop_id = sc.shop_id
     WHERE sc.customer_id = $1
       AND sc.shop_id = $2`,
    [req.user!.id, shopId]
  );

  if (cartResult.rows.length === 0) {
    res.status(200).json({
      success: true,
      cart: null,
      items: [],
      subtotal: 0,
      item_count: 0,
    });
    return;
  }

  const cart = cartResult.rows[0];

  const itemsResult = await pool.query(
    `SELECT
        sci.cart_item_id,
        sci.item_id,
        sci.quantity,
        sci.created_at,
        sci.updated_at,
        mi.name,
        mi.description,
        mi.price,
        mi.image_url,
        mi.is_available,
        (mi.price * sci.quantity) AS line_total
     FROM shopping_cart_items sci
     JOIN menu_items mi ON mi.item_id = sci.item_id
     WHERE sci.cart_id = $1
     ORDER BY sci.created_at ASC`,
    [cart.cart_id]
  );

  const subtotal = itemsResult.rows.reduce(
    (total, item) => total + Number(item.line_total),
    0
  );

  const itemCount = itemsResult.rows.reduce(
    (total, item) => total + Number(item.quantity),
    0
  );

  res.status(200).json({
    success: true,
    cart,
    items: itemsResult.rows,
    subtotal: Number(subtotal.toFixed(2)),
    item_count: itemCount,
  });
}

// POST /api/cart/:shop_id/items
export async function addCartItem(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const shopId = req.params.shop_id;
  const { item_id, quantity } = req.body || {};

  if (!validateShopId(shopId, res)) return;

  if (typeof item_id !== 'string' || !isValidUuid(item_id)) {
    res.status(400).json({
      success: false,
      error: 'A valid menu item ID is required.',
    });
    return;
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    res.status(400).json({
      success: false,
      error: 'Quantity must be a positive whole number.',
    });
    return;
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const cartResult = await client.query(
      `INSERT INTO shopping_carts (customer_id, shop_id)
       SELECT $1, s.shop_id
       FROM shops s
       WHERE s.shop_id = $2
         AND s.shop_type = 'FOOD'
         AND s.is_active = TRUE
       ON CONFLICT (customer_id, shop_id)
       DO UPDATE SET updated_at = NOW()
       RETURNING cart_id`,
      [req.user!.id, shopId]
    );

    if (cartResult.rows.length === 0) {
      await client.query('ROLLBACK');

      res.status(404).json({
        success: false,
        error: 'Food shop not found or unavailable.',
      });
      return;
    }

    const cartId = cartResult.rows[0].cart_id;

    const itemResult = await client.query(
      `INSERT INTO shopping_cart_items
        (cart_id, item_id, shop_id, quantity)
       SELECT $1, mi.item_id, mi.shop_id, $3
       FROM menu_items mi
       JOIN shops s ON s.shop_id = mi.shop_id
       WHERE mi.item_id = $2
         AND mi.shop_id = $4
         AND mi.is_available = TRUE
         AND s.is_active = TRUE
         AND s.shop_type = 'FOOD'
       ON CONFLICT (cart_id, item_id)
       DO UPDATE SET
         quantity = shopping_cart_items.quantity + EXCLUDED.quantity,
         updated_at = NOW()
       RETURNING *`,
      [cartId, item_id, quantity, shopId]
    );

    if (itemResult.rows.length === 0) {
      await client.query('ROLLBACK');

      res.status(404).json({
        success: false,
        error: 'Menu item not found or unavailable in this shop.',
      });
      return;
    }

    await client.query(
      `UPDATE shopping_carts
       SET updated_at = NOW()
       WHERE cart_id = $1`,
      [cartId]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Item added to shopping cart successfully.',
      cart_item: itemResult.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// PATCH /api/cart/:shop_id/items/:item_id
export async function updateCartItemQuantity(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const shopId = req.params.shop_id;
  const itemId = req.params.item_id;
  const { quantity } = req.body || {};

  if (!validateShopId(shopId, res)) return;

  if (!isValidUuid(itemId)) {
    res.status(400).json({
      success: false,
      error: 'A valid menu item ID is required.',
    });
    return;
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    res.status(400).json({
      success: false,
      error: 'Quantity must be a positive whole number.',
    });
    return;
  }

  const result = await pool.query(
    `UPDATE shopping_cart_items sci
     SET quantity = $1,
         updated_at = NOW()
     FROM shopping_carts sc
     WHERE sci.cart_id = sc.cart_id
       AND sc.customer_id = $2
       AND sc.shop_id = $3
       AND sci.item_id = $4
     RETURNING sci.*`,
    [quantity, req.user!.id, shopId, itemId]
  );

  if (result.rows.length === 0) {
    res.status(404).json({
      success: false,
      error: 'Shopping cart item not found.',
    });
    return;
  }

  await pool.query(
    `UPDATE shopping_carts
     SET updated_at = NOW()
     WHERE customer_id = $1 AND shop_id = $2`,
    [req.user!.id, shopId]
  );

  res.status(200).json({
    success: true,
    message: 'Shopping cart quantity updated.',
    cart_item: result.rows[0],
  });
}

// DELETE /api/cart/:shop_id/items/:item_id
export async function removeCartItem(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const shopId = req.params.shop_id;
  const itemId = req.params.item_id;

  if (!validateShopId(shopId, res)) return;

  if (!isValidUuid(itemId)) {
    res.status(400).json({
      success: false,
      error: 'A valid menu item ID is required.',
    });
    return;
  }

  const result = await pool.query(
    `DELETE FROM shopping_cart_items sci
     USING shopping_carts sc
     WHERE sci.cart_id = sc.cart_id
       AND sc.customer_id = $1
       AND sc.shop_id = $2
       AND sci.item_id = $3
     RETURNING sci.*`,
    [req.user!.id, shopId, itemId]
  );

  if (result.rows.length === 0) {
    res.status(404).json({
      success: false,
      error: 'Shopping cart item not found.',
    });
    return;
  }

  await pool.query(
    `UPDATE shopping_carts
     SET updated_at = NOW()
     WHERE customer_id = $1 AND shop_id = $2`,
    [req.user!.id, shopId]
  );

  res.status(200).json({
    success: true,
    message: 'Item removed from shopping cart.',
  });
}

// DELETE /api/cart/:shop_id/items
export async function clearShoppingCart(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const shopId = req.params.shop_id;

  if (!validateShopId(shopId, res)) return;

  const result = await pool.query(
    `DELETE FROM shopping_carts
     WHERE customer_id = $1
       AND shop_id = $2
     RETURNING cart_id`,
    [req.user!.id, shopId]
  );

  res.status(200).json({
    success: true,
    message: result.rows.length > 0
      ? 'Shopping cart cleared successfully.'
      : 'Shopping cart is already empty.',
  });
}
