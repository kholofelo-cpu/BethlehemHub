import type { Response } from 'express';

import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

const ORDER_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'PREPARING',
  'READY',
  'ON_THE_WAY',
  'DELIVERED',
  'CANCELLED',
] as const;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

// GET /api/food-owner/orders
// Returns orders belonging only to the authenticated Food Owner.
export async function getFoodOwnerOrders(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const status =
    typeof req.query.status === 'string'
      ? req.query.status.trim().toUpperCase()
      : '';

  if (
    status &&
    !ORDER_STATUSES.includes(status as (typeof ORDER_STATUSES)[number])
  ) {
    res.status(400).json({
      success: false,
      error: 'Invalid order status filter.',
    });
    return;
  }

  const result = await pool.query(
    `SELECT
        fo.order_id,
        fo.customer_id,
        customer.name AS customer_name,
        customer.email AS customer_email,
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
              'item_id', oi.item_id,
              'name', COALESCE(mi.name, 'Unavailable item'),
              'quantity', oi.quantity,
              'price_at_time', oi.price_at_time,
              'line_total', oi.quantity * oi.price_at_time
            )
            ORDER BY mi.name
          ) FILTER (WHERE oi.order_item_id IS NOT NULL),
          '[]'::json
        ) AS items
     FROM food_orders fo
     INNER JOIN shops s
       ON s.shop_id = fo.shop_id
     INNER JOIN users customer
       ON customer.id = fo.customer_id
     LEFT JOIN order_items oi
       ON oi.order_id = fo.order_id
     LEFT JOIN menu_items mi
       ON mi.item_id = oi.item_id
     WHERE s.owner_id = $1
       AND s.shop_type = 'FOOD'
       AND ($2::text IS NULL OR fo.status = $2)
     GROUP BY
       fo.order_id,
       s.shop_name,
       customer.name,
       customer.email
     ORDER BY fo.created_at DESC`,
    [req.user!.id, status || null]
  );

  res.status(200).json({
    success: true,
    orders: result.rows,
  });
}

// GET /api/food-owner/orders/:order_id
// Returns one order only when it belongs to the authenticated Food Owner.
export async function getFoodOwnerOrderDetails(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { order_id } = req.params;

  if (!isValidUuid(order_id)) {
    res.status(400).json({
      success: false,
      error: 'A valid order ID is required.',
    });
    return;
  }

  const result = await pool.query(
    `SELECT
        fo.order_id,
        fo.customer_id,
        customer.name AS customer_name,
        customer.email AS customer_email,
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
              'item_id', oi.item_id,
              'name', COALESCE(mi.name, 'Unavailable item'),
              'quantity', oi.quantity,
              'price_at_time', oi.price_at_time,
              'line_total', oi.quantity * oi.price_at_time
            )
            ORDER BY mi.name
          ) FILTER (WHERE oi.order_item_id IS NOT NULL),
          '[]'::json
        ) AS items
     FROM food_orders fo
     INNER JOIN shops s
       ON s.shop_id = fo.shop_id
     INNER JOIN users customer
       ON customer.id = fo.customer_id
     LEFT JOIN order_items oi
       ON oi.order_id = fo.order_id
     LEFT JOIN menu_items mi
       ON mi.item_id = oi.item_id
     WHERE fo.order_id = $1
       AND s.owner_id = $2
       AND s.shop_type = 'FOOD'
     GROUP BY
       fo.order_id,
       s.shop_name,
       customer.name,
       customer.email`,
    [order_id, req.user!.id]
  );

  if (result.rows.length === 0) {
    res.status(404).json({
      success: false,
      error: 'Order not found.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    order: result.rows[0],
  });
}

// PATCH /api/food-owner/orders/:order_id/status
// Updates an order status and records the change in status history.
export async function updateFoodOwnerOrderStatus(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { order_id } = req.params;

  const newStatus =
    typeof req.body?.status === 'string'
      ? req.body.status.trim().toUpperCase()
      : '';

  if (!isValidUuid(order_id)) {
    res.status(400).json({
      success: false,
      error: 'A valid order ID is required.',
    });
    return;
  }

  if (
    !ORDER_STATUSES.includes(
      newStatus as (typeof ORDER_STATUSES)[number]
    )
  ) {
    res.status(400).json({
      success: false,
      error: 'A valid order status is required.',
    });
    return;
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the order while checking and updating its status.
    // This prevents concurrent requests from bypassing the workflow.
    const orderResult = await client.query(
      `SELECT
          fo.order_id,
          fo.status,
          fo.delivery_type
       FROM food_orders fo
       INNER JOIN shops s
         ON s.shop_id = fo.shop_id
       WHERE fo.order_id = $1
         AND s.owner_id = $2
         AND s.shop_type = 'FOOD'
       FOR UPDATE OF fo`,
      [order_id, req.user!.id]
    );

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');

      res.status(404).json({
        success: false,
        error: 'Order not found.',
      });
      return;
    }

    const order = orderResult.rows[0];
    const currentStatus = order.status as (typeof ORDER_STATUSES)[number];

    const allowedTransitions: Record<
      (typeof ORDER_STATUSES)[number],
      readonly (typeof ORDER_STATUSES)[number][]
    > = {
      PENDING: ['ACCEPTED', 'CANCELLED'],
      ACCEPTED: ['PREPARING', 'CANCELLED'],
      PREPARING: ['READY'],
      READY:
        order.delivery_type === 'PICKUP'
          ? ['DELIVERED']
          : ['ON_THE_WAY'],
      ON_THE_WAY: ['DELIVERED'],
      DELIVERED: [],
      CANCELLED: [],
    };

    if (
      !allowedTransitions[currentStatus].includes(
        newStatus as (typeof ORDER_STATUSES)[number]
      )
    ) {
      await client.query('ROLLBACK');

      res.status(409).json({
        success: false,
        error: `Cannot change order status from ${currentStatus} to ${newStatus}.`,
      });
      return;
    }

    const updatedOrder = await client.query(
      `UPDATE food_orders
       SET status = $1
       WHERE order_id = $2
       RETURNING order_id, status`,
      [newStatus, order_id]
    );

    await client.query(
      `INSERT INTO order_status_history (
          order_id,
          previous_status,
          new_status,
          changed_by
       )
       VALUES ($1, $2, $3, $4)`,
      [order_id, currentStatus, newStatus, req.user!.id]
    );

    await client.query('COMMIT');

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully.',
      order: updatedOrder.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
