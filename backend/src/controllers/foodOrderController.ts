
import type { Response } from 'express';

import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DELIVERY_FEE = 30;
const PAYMENT_METHODS = ['CASH', 'CARD', 'EFT'] as const;
const DELIVERY_TYPES = ['DELIVERY', 'PICKUP'] as const;

type PaymentMethod = (typeof PAYMENT_METHODS)[number];
type DeliveryType = (typeof DELIVERY_TYPES)[number];

function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

// POST /api/orders/:shop_id
export async function createFoodOrder(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const shopId = req.params.shop_id;

  const deliveryType = (
    req.body?.delivery_type || 'DELIVERY'
  ) as DeliveryType;

  const deliveryAddress =
    typeof req.body?.delivery_address === 'string'
      ? req.body.delivery_address.trim()
      : '';

  const paymentMethod = req.body?.payment_method as PaymentMethod;

  if (!isValidUuid(shopId)) {
    res.status(400).json({
      success: false,
      error: 'A valid shop ID is required.',
    });
    return;
  }

  if (!DELIVERY_TYPES.includes(deliveryType)) {
    res.status(400).json({
      success: false,
      error: 'Choose Delivery or Pickup.',
    });
    return;
  }

  if (deliveryType === 'DELIVERY' && !deliveryAddress) {
    res.status(400).json({
      success: false,
      error: 'A delivery address is required.',
    });
    return;
  }

  if (deliveryAddress.length > 500) {
    res.status(400).json({
      success: false,
      error: 'Delivery address cannot exceed 500 characters.',
    });
    return;
  }

  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    res.status(400).json({
      success: false,
      error: 'Choose Cash, Card or EFT as your payment method.',
    });
    return;
  }

  const finalDeliveryAddress =
    deliveryType === 'DELIVERY' ? deliveryAddress : null;

  const deliveryFee =
    deliveryType === 'DELIVERY' ? DELIVERY_FEE : 0;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const shopResult = await client.query(
      `SELECT shop_id, shop_name
       FROM shops
       WHERE shop_id = $1
         AND shop_type = 'FOOD'
         AND is_active = TRUE
       FOR SHARE`,
      [shopId]
    );

    if (shopResult.rows.length === 0) {
      await client.query('ROLLBACK');

      res.status(404).json({
        success: false,
        error: 'Food shop not found or unavailable.',
      });
      return;
    }

    const cartResult = await client.query(
      `SELECT cart_id
       FROM shopping_carts
       WHERE customer_id = $1
         AND shop_id = $2
       FOR UPDATE`,
      [req.user!.id, shopId]
    );

    if (cartResult.rows.length === 0) {
      await client.query('ROLLBACK');

      res.status(400).json({
        success: false,
        error: 'Your shopping cart is empty.',
      });
      return;
    }

    const cartId = cartResult.rows[0].cart_id;

    const itemsResult = await client.query(
      `SELECT
          sci.item_id,
          sci.quantity,
          mi.name,
          mi.price,
          mi.is_available
       FROM shopping_cart_items sci
       JOIN menu_items mi ON mi.item_id = sci.item_id
       WHERE sci.cart_id = $1
         AND sci.shop_id = $2
       ORDER BY sci.created_at ASC
       FOR UPDATE OF sci, mi`,
      [cartId, shopId]
    );

    if (itemsResult.rows.length === 0) {
      await client.query('ROLLBACK');

      res.status(400).json({
        success: false,
        error: 'Your shopping cart is empty.',
      });
      return;
    }

    const unavailableItem = itemsResult.rows.find(
      (item) => !item.is_available
    );

    if (unavailableItem) {
      await client.query('ROLLBACK');

      res.status(400).json({
        success: false,
        error: `${unavailableItem.name} is currently unavailable. Remove it from your cart before checking out.`,
      });
      return;
    }

    const subtotal = Number(
      itemsResult.rows
        .reduce(
          (total, item) =>
            total + Number(item.price) * Number(item.quantity),
          0
        )
        .toFixed(2)
    );

    const total = Number((subtotal + deliveryFee).toFixed(2));

    const paymentStatus =
      paymentMethod === 'EFT'
        ? 'AWAITING_VERIFICATION'
        : 'UNPAID';

    const orderResult = await client.query(
      `INSERT INTO food_orders (
          customer_id,
          shop_id,
          status,
          delivery_type,
          delivery_fee,
          subtotal,
          total,
          delivery_address,
          payment_method,
          payment_status
       )
       VALUES ($1, $2, 'PENDING', $3, $4, $5, $6, $7, $8, $9)
       RETURNING
          order_id,
          customer_id,
          shop_id,
          status,
          delivery_type,
          delivery_fee,
          subtotal,
          total,
          delivery_address,
          payment_method,
          payment_status,
          created_at`,
      [
        req.user!.id,
        shopId,
        deliveryType,
        deliveryFee,
        subtotal,
        total,
        finalDeliveryAddress,
        paymentMethod,
        paymentStatus,
      ]
    );

    const order = orderResult.rows[0];

    // Record the initial order status in the same transaction.
    await client.query(
      `INSERT INTO order_status_history (
          order_id,
          previous_status,
          new_status,
          changed_by
       )
       VALUES ($1, NULL, 'PENDING', $2)`,
      [order.order_id, req.user!.id]
    );

    await client.query(
      `INSERT INTO payments (
          order_id,
          customer_id,
          method,
          amount,
          status
       )
       VALUES ($1, $2, $3, $4, $5)`,
      [
        order.order_id,
        req.user!.id,
        paymentMethod,
        total,
        paymentStatus,
      ]
    );

    for (const item of itemsResult.rows) {
      await client.query(
        `INSERT INTO order_items (
            order_id,
            item_id,
            quantity,
            price_at_time
         )
         VALUES ($1, $2, $3, $4)`,
        [
          order.order_id,
          item.item_id,
          item.quantity,
          item.price,
        ]
      );
    }

    await client.query(
      `DELETE FROM shopping_cart_items
       WHERE cart_id = $1`,
      [cartId]
    );

    await client.query(
      `UPDATE shopping_carts
       SET updated_at = NOW()
       WHERE cart_id = $1`,
      [cartId]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Your food order has been placed successfully.',
      order,
      items: itemsResult.rows.map((item) => ({
        item_id: item.item_id,
        name: item.name,
        quantity: item.quantity,
        price_at_time: item.price,
        line_total: Number(
          (Number(item.price) * Number(item.quantity)).toFixed(2)
        ),
      })),
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// GET /api/orders
// Retrieve only the authenticated customer's food orders.
export async function getCustomerFoodOrders(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const result = await pool.query(
    `SELECT
        fo.order_id,
        fo.customer_id,
        fo.shop_id,
        s.shop_name,
        fo.status,
        fo.delivery_type,
        fo.delivery_fee,
        fo.subtotal,
        fo.total,
        fo.delivery_address,
        fo.payment_method,
        fo.payment_status,
        fo.created_at,
        COALESCE(
          json_agg(
            json_build_object(
              'item_id', mi.item_id,
              'name', mi.name,
              'quantity', oi.quantity,
              'price_at_time', oi.price_at_time,
              'line_total', oi.quantity * oi.price_at_time
            )
            ORDER BY mi.name
          ) FILTER (WHERE oi.order_item_id IS NOT NULL),
          '[]'::json
        ) AS items,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'previous_status', osh.previous_status,
                'new_status', osh.new_status,
                'changed_at', osh.changed_at
              )
              ORDER BY osh.changed_at ASC, osh.history_id ASC
            )
            FROM order_status_history osh
            WHERE osh.order_id = fo.order_id
          ),
          '[]'::json
        ) AS status_history
     FROM food_orders fo
     JOIN shops s ON s.shop_id = fo.shop_id
     LEFT JOIN order_items oi ON oi.order_id = fo.order_id
     LEFT JOIN menu_items mi ON mi.item_id = oi.item_id
     WHERE fo.customer_id = $1
     GROUP BY fo.order_id, s.shop_name
     ORDER BY fo.created_at DESC`,
    [req.user!.id]
  );

  res.status(200).json({
    success: true,
    orders: result.rows,
  });
}
