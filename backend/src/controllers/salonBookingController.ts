
import type { Response } from 'express';

import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

const BOOKING_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'CONFIRMED',
  'STARTED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
] as const;

type BookingStatus = (typeof BOOKING_STATUSES)[number];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function isValidStatus(value: string): value is BookingStatus {
  return BOOKING_STATUSES.includes(value as BookingStatus);
}

const BOOKING_SELECT = `
  SELECT
    b.booking_id,
    b.customer_id,
    customer.name AS customer_name,
    customer.email AS customer_email,
    b.shop_id,
    s.shop_name,
    b.service_id,
    sv.name AS service_name,
    sv.duration_minutes,
    sv.price AS service_price,
    b.booking_date,
    b.time_slot,
    b.service_location,
    b.travel_fee,
    b.total,
    b.status,
    b.payment_method,
    b.payment_status,
    b.created_at
  FROM bookings b
  INNER JOIN shops s
    ON s.shop_id = b.shop_id
  INNER JOIN users customer
    ON customer.id = b.customer_id
  INNER JOIN services sv
    ON sv.service_id = b.service_id
  WHERE s.owner_id = $1
    AND s.shop_type = 'SALON'
`;

// GET /api/bookings
// Returns salon bookings belonging only to the authenticated Customer.
export async function getCustomerBookings(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const result = await pool.query(
    `SELECT
       b.booking_id,
       b.shop_id,
       s.shop_name,
       b.service_id,
       sv.name AS service_name,
       sv.duration_minutes,
       sv.price AS service_price,
       b.booking_date,
       b.time_slot,
       b.service_location,
       b.travel_fee,
       b.total,
       b.status,
       b.payment_method,
       b.payment_status,
       b.created_at
     FROM bookings b
     INNER JOIN shops s
       ON s.shop_id = b.shop_id
     INNER JOIN services sv
       ON sv.service_id = b.service_id
     WHERE b.customer_id = $1
       AND s.shop_type = 'SALON'
     ORDER BY
       b.booking_date DESC,
       b.time_slot DESC,
       b.created_at DESC`,
    [req.user!.id]
  );

  res.status(200).json({
    success: true,
    bookings: result.rows,
  });
}

// GET /api/bookings/owner
// Returns bookings belonging only to the authenticated Salon Owner.
export async function getSalonOwnerBookings(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const status =
    typeof req.query.status === 'string'
      ? req.query.status.trim().toUpperCase()
      : '';

  if (status && !isValidStatus(status)) {
    res.status(400).json({
      success: false,
      error: 'Invalid booking status filter.',
    });
    return;
  }

  const result = await pool.query(
    `${BOOKING_SELECT}
     AND ($2::text IS NULL OR b.status = $2)
     ORDER BY b.booking_date ASC, b.time_slot ASC`,
    [req.user!.id, status || null]
  );

  res.status(200).json({
    success: true,
    bookings: result.rows,
  });
}

// GET /api/bookings/owner/:booking_id
// Returns a booking only when it belongs to the authenticated Salon Owner.
export async function getSalonOwnerBookingDetails(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { booking_id } = req.params;

  if (!isValidUuid(booking_id)) {
    res.status(400).json({
      success: false,
      error: 'A valid booking ID is required.',
    });
    return;
  }

  const result = await pool.query(
    `${BOOKING_SELECT}
     AND b.booking_id = $2`,
    [req.user!.id, booking_id]
  );

  if (result.rows.length === 0) {
    res.status(404).json({
      success: false,
      error: 'Booking not found.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    booking: result.rows[0],
  });
}

// PATCH /api/bookings/:booking_id/status
// Updates a booking only when it belongs to the authenticated Salon Owner.
export async function updateSalonOwnerBookingStatus(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { booking_id } = req.params;

  const newStatus =
    typeof req.body?.status === 'string'
      ? req.body.status.trim().toUpperCase()
      : '';

  if (!isValidUuid(booking_id)) {
    res.status(400).json({
      success: false,
      error: 'A valid booking ID is required.',
    });
    return;
  }

  if (!newStatus || !isValidStatus(newStatus)) {
    res.status(400).json({
      success: false,
      error: 'A valid booking status is required.',
    });
    return;
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const bookingResult = await client.query(
      `SELECT
          b.booking_id,
          b.status
       FROM bookings b
       INNER JOIN shops s
         ON s.shop_id = b.shop_id
       WHERE b.booking_id = $1
         AND s.owner_id = $2
         AND s.shop_type = 'SALON'
       FOR UPDATE OF b`,
      [booking_id, req.user!.id]
    );

    if (bookingResult.rows.length === 0) {
      await client.query('ROLLBACK');

      res.status(404).json({
        success: false,
        error: 'Booking not found.',
      });
      return;
    }

    const currentStatus = bookingResult.rows[0]
      .status as BookingStatus;

    const allowedTransitions: Record<
      BookingStatus,
      readonly BookingStatus[]
    > = {
      PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
      ACCEPTED: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['STARTED', 'CANCELLED'],
      STARTED: ['COMPLETED'],
      COMPLETED: [],
      REJECTED: [],
      CANCELLED: [],
    };

    if (!allowedTransitions[currentStatus].includes(newStatus)) {
      await client.query('ROLLBACK');

      res.status(409).json({
        success: false,
        error: `Cannot change booking status from ${currentStatus} to ${newStatus}.`,
      });
      return;
    }

    const updatedBooking = await client.query(
      `UPDATE bookings
       SET status = $1
       WHERE booking_id = $2
       RETURNING booking_id, status`,
      [newStatus, booking_id]
    );

    await client.query('COMMIT');

    res.status(200).json({
      success: true,
      message: 'Booking status updated successfully.',
      booking: updatedBooking.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
