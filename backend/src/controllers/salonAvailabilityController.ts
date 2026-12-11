
import type { Response } from 'express';

import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const SLOT_INTERVAL_MINUTES = 30;
const DELIVERY_FEE = 30;

const ACTIVE_BOOKING_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'CONFIRMED',
  'STARTED',
];

interface WorkingDay {
  day_of_week: number;
  is_working_day: boolean;
  opening_time: string | null;
  closing_time: string | null;
}

interface BookingBody {
  shop_id?: string;
  service_id?: string;
  booking_date?: string;
  time_slot?: string;
  service_location?: string;
  payment_method?: string;
}

function sendError(
  res: Response,
  status: number,
  error: string
): void {
  res.status(status).json({
    success: false,
    error,
  });
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_REGEX.test(value);
}

function getDayOfWeek(date: string): number {
  const day = new Date(`${date}T00:00:00.000Z`).getUTCDay();

  return day === 0 ? 7 : day;
}

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function isValidShopId(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

/**
 * GET /api/shops/:shop_id/working-hours
 * Salon owners can view their own shop's working hours.
 */
export async function getSalonWorkingHours(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { shop_id } = req.params;

  if (!isValidShopId(shop_id)) {
    sendError(res, 400, 'Invalid salon ID.');
    return;
  }

  const result = await pool.query(
    `SELECT
       wh.working_hours_id,
       wh.shop_id,
       wh.day_of_week,
       wh.is_working_day,
       wh.opening_time,
       wh.closing_time
     FROM salon_working_hours wh
     INNER JOIN shops s ON s.shop_id = wh.shop_id
     WHERE wh.shop_id = $1
       AND s.owner_id = $2
       AND s.shop_type = 'SALON'
     ORDER BY wh.day_of_week`,
    [shop_id, req.user!.id]
  );

  const shopResult = await pool.query(
    `SELECT shop_id
     FROM shops
     WHERE shop_id = $1
       AND owner_id = $2
       AND shop_type = 'SALON'`,
    [shop_id, req.user!.id]
  );

  if (shopResult.rows.length === 0) {
    sendError(res, 404, 'Salon not found or you do not own this salon.');
    return;
  }

  res.status(200).json({
    success: true,
    data: result.rows,
  });
}

/**
 * PUT /api/shops/:shop_id/working-hours
 *
 * Body:
 * {
 *   "working_hours": [
 *     {
 *       "day_of_week": 1,
 *       "is_working_day": true,
 *       "opening_time": "08:00",
 *       "closing_time": "17:00"
 *     }
 *   ]
 * }
 */
export async function updateSalonWorkingHours(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { shop_id } = req.params;
  const { working_hours } = req.body as {
    working_hours?: WorkingDay[];
  };

  if (!isValidShopId(shop_id)) {
    sendError(res, 400, 'Invalid salon ID.');
    return;
  }

  if (!Array.isArray(working_hours) || working_hours.length !== 7) {
    sendError(
      res,
      400,
      'Working hours must contain exactly seven days.'
    );
    return;
  }

  const seenDays = new Set<number>();

  for (const day of working_hours) {
    if (
      !Number.isInteger(day.day_of_week) ||
      day.day_of_week < 1 ||
      day.day_of_week > 7 ||
      seenDays.has(day.day_of_week)
    ) {
      sendError(
        res,
        400,
        'Each day of the week must be included exactly once.'
      );
      return;
    }

    seenDays.add(day.day_of_week);

    if (typeof day.is_working_day !== 'boolean') {
      sendError(res, 400, 'Invalid working-day setting.');
      return;
    }

    if (day.is_working_day) {
      if (
        !isValidTime(day.opening_time) ||
        !isValidTime(day.closing_time) ||
        timeToMinutes(day.opening_time) >=
          timeToMinutes(day.closing_time)
      ) {
        sendError(
          res,
          400,
          'Working days require valid opening and closing times. Closing time must be later than opening time.'
        );
        return;
      }
    } else if (
      day.opening_time !== null ||
      day.closing_time !== null
    ) {
      sendError(
        res,
        400,
        'Non-working days must have null opening and closing times.'
      );
      return;
    }
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const shopResult = await client.query(
      `SELECT shop_id
       FROM shops
       WHERE shop_id = $1
         AND owner_id = $2
         AND shop_type = 'SALON'
       FOR UPDATE`,
      [shop_id, req.user!.id]
    );

    if (shopResult.rows.length === 0) {
      await client.query('ROLLBACK');
      sendError(
        res,
        404,
        'Salon not found or you do not own this salon.'
      );
      return;
    }

    for (const day of working_hours) {
      await client.query(
        `INSERT INTO salon_working_hours (
           shop_id,
           day_of_week,
           is_working_day,
           opening_time,
           closing_time
         )
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (shop_id, day_of_week)
         DO UPDATE SET
           is_working_day = EXCLUDED.is_working_day,
           opening_time = EXCLUDED.opening_time,
           closing_time = EXCLUDED.closing_time,
           updated_at = NOW()`,
        [
          shop_id,
          day.day_of_week,
          day.is_working_day,
          day.is_working_day ? day.opening_time : null,
          day.is_working_day ? day.closing_time : null,
        ]
      );
    }

    await client.query('COMMIT');

    res.status(200).json({
      success: true,
      message: 'Salon working hours updated successfully.',
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * GET /api/shops/:shop_id/availability?service_id=UUID&date=YYYY-MM-DD
 *
 * Returns available 30-minute start times for the selected service.
 */
export async function getSalonAvailability(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { shop_id } = req.params;
  const serviceId = req.query.service_id;
  const bookingDate = req.query.date;

  if (!isValidShopId(shop_id) || !isValidShopId(serviceId)) {
    sendError(res, 400, 'A valid salon ID and service ID are required.');
    return;
  }

  if (!isValidDate(bookingDate)) {
    sendError(res, 400, 'A valid booking date is required.');
    return;
  }

  const today = new Date().toISOString().slice(0, 10);

  if (bookingDate < today) {
    sendError(res, 400, 'Booking date cannot be in the past.');
    return;
  }

  const shopResult = await pool.query(
    `SELECT shop_id
     FROM shops
     WHERE shop_id = $1
       AND shop_type = 'SALON'
       AND is_active = TRUE`,
    [shop_id]
  );

  if (shopResult.rows.length === 0) {
    sendError(res, 404, 'Active salon not found.');
    return;
  }

  const serviceResult = await pool.query(
    `SELECT service_id, duration_minutes, price
     FROM services
     WHERE service_id = $1
       AND shop_id = $2
       AND is_available = TRUE`,
    [serviceId, shop_id]
  );

  if (serviceResult.rows.length === 0) {
    sendError(res, 404, 'Available service not found.');
    return;
  }

  const service = serviceResult.rows[0];

  const hoursResult = await pool.query(
    `SELECT opening_time, closing_time, is_working_day
     FROM salon_working_hours
     WHERE shop_id = $1
       AND day_of_week = $2`,
    [shop_id, getDayOfWeek(bookingDate)]
  );

  if (
    hoursResult.rows.length === 0 ||
    !hoursResult.rows[0].is_working_day
  ) {
    res.status(200).json({
      success: true,
      data: {
        date: bookingDate,
        service_id: serviceId,
        available_slots: [],
      },
    });
    return;
  }

  const openingTime = String(hoursResult.rows[0].opening_time).slice(0, 5);
  const closingTime = String(hoursResult.rows[0].closing_time).slice(0, 5);

  const openingMinutes = timeToMinutes(openingTime);
  const closingMinutes = timeToMinutes(closingTime);
  const duration = Number(service.duration_minutes);

  const bookingsResult = await pool.query(
    `SELECT
       b.time_slot,
       existing_service.duration_minutes
     FROM bookings b
     INNER JOIN services existing_service
       ON existing_service.service_id = b.service_id
     WHERE b.shop_id = $1
       AND b.booking_date = $2
       AND b.status NOT IN ('CANCELLED', 'REJECTED', 'COMPLETED')`,
    [shop_id, bookingDate]
  );

  const bookedIntervals = bookingsResult.rows.map((booking) => {
    const start = timeToMinutes(
      String(booking.time_slot).slice(0, 5)
    );

    return {
      start,
      end: start + Number(booking.duration_minutes),
    };
  });

  const availableSlots: string[] = [];

  for (
    let start = openingMinutes;
    start + duration <= closingMinutes;
    start += SLOT_INTERVAL_MINUTES
  ) {
    const end = start + duration;

    const conflicts = bookedIntervals.some(
      (booking) => booking.start < end && booking.end > start
    );

    if (!conflicts) {
      availableSlots.push(formatTime(start));
    }
  }

  res.status(200).json({
    success: true,
    data: {
      date: bookingDate,
      service_id: serviceId,
      duration_minutes: duration,
      available_slots: availableSlots,
    },
  });
}

/**
 * POST /api/bookings
 *
 * Creates a booking and its payment record in one transaction.
 */
export async function createSalonBooking(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const {
    shop_id,
    service_id,
    booking_date,
    time_slot,
    service_location,
    payment_method,
  } = req.body as BookingBody;

  if (
    !isValidShopId(shop_id) ||
    !isValidShopId(service_id)
  ) {
    sendError(res, 400, 'Valid salon and service IDs are required.');
    return;
  }

  if (!isValidDate(booking_date)) {
    sendError(res, 400, 'A valid booking date is required.');
    return;
  }

  if (!isValidTime(time_slot)) {
    sendError(res, 400, 'A valid time slot in HH:MM format is required.');
    return;
  }

  if (service_location !== 'SALON' && service_location !== 'HOME') {
    sendError(res, 400, 'Service location must be SALON or HOME.');
    return;
  }

  if (!['CASH', 'CARD', 'EFT'].includes(payment_method || '')) {
    sendError(res, 400, 'Invalid payment method.');
    return;
  }

  const today = new Date().toISOString().slice(0, 10);

  if (booking_date < today) {
    sendError(res, 400, 'Booking date cannot be in the past.');
    return;
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Serialize booking attempts for the same salon.
    const shopResult = await client.query(
      `SELECT shop_id
       FROM shops
       WHERE shop_id = $1
         AND shop_type = 'SALON'
         AND is_active = TRUE
       FOR UPDATE`,
      [shop_id]
    );

    if (shopResult.rows.length === 0) {
      await client.query('ROLLBACK');
      sendError(res, 404, 'Active salon not found.');
      return;
    }

    const serviceResult = await client.query(
      `SELECT service_id, price, duration_minutes
       FROM services
       WHERE service_id = $1
         AND shop_id = $2
         AND is_available = TRUE`,
      [service_id, shop_id]
    );

    if (serviceResult.rows.length === 0) {
      await client.query('ROLLBACK');
      sendError(res, 404, 'Available service not found.');
      return;
    }

    const service = serviceResult.rows[0];
    const duration = Number(service.duration_minutes);
    const startMinutes = timeToMinutes(time_slot);
    const endMinutes = startMinutes + duration;

    const hoursResult = await client.query(
      `SELECT is_working_day, opening_time, closing_time
       FROM salon_working_hours
       WHERE shop_id = $1
         AND day_of_week = $2`,
      [shop_id, getDayOfWeek(booking_date)]
    );

    if (
      hoursResult.rows.length === 0 ||
      !hoursResult.rows[0].is_working_day
    ) {
      await client.query('ROLLBACK');
      sendError(res, 409, 'The salon is closed on the selected day.');
      return;
    }

    const openingMinutes = timeToMinutes(
      String(hoursResult.rows[0].opening_time).slice(0, 5)
    );

    const closingMinutes = timeToMinutes(
      String(hoursResult.rows[0].closing_time).slice(0, 5)
    );

    if (
      startMinutes < openingMinutes ||
      endMinutes > closingMinutes ||
      startMinutes % SLOT_INTERVAL_MINUTES !== 0
    ) {
      await client.query('ROLLBACK');
      sendError(
        res,
        409,
        'The selected appointment time is outside salon working hours or is not a valid time slot.'
      );
      return;
    }

    const conflictResult = await client.query(
      `SELECT b.booking_id
       FROM bookings b
       INNER JOIN services existing_service
         ON existing_service.service_id = b.service_id
       WHERE b.shop_id = $1
         AND b.booking_date = $2
         AND b.status NOT IN ('CANCELLED', 'REJECTED', 'COMPLETED')
         AND b.time_slot::time <
             ($3::time + make_interval(mins => $4))
         AND
             (b.time_slot::time +
               make_interval(mins => existing_service.duration_minutes))
             > $3::time
       LIMIT 1`,
      [shop_id, booking_date, time_slot, duration]
    );

    if (conflictResult.rows.length > 0) {
      await client.query('ROLLBACK');
      sendError(
        res,
        409,
        'This appointment time is no longer available. Please select another time.'
      );
      return;
    }

    const travelFee =
      service_location === 'HOME' ? DELIVERY_FEE : 0;

    const total = Number(service.price) + travelFee;

    const paymentStatus =
      payment_method === 'EFT'
        ? 'AWAITING_VERIFICATION'
        : 'UNPAID';

    const bookingResult = await client.query(
      `INSERT INTO bookings (
         customer_id,
         shop_id,
         service_id,
         booking_date,
         time_slot,
         service_location,
         travel_fee,
         total,
         status,
         payment_method,
         payment_status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PENDING', $9, $10)
       RETURNING *`,
      [
        req.user!.id,
        shop_id,
        service_id,
        booking_date,
        time_slot,
        service_location,
        travelFee,
        total,
        payment_method,
        paymentStatus,
      ]
    );

    const booking = bookingResult.rows[0];

    await client.query(
      `INSERT INTO payments (
         booking_id,
         customer_id,
         method,
         amount,
         status
       )
       VALUES ($1, $2, $3, $4, $5)`,
      [
        booking.booking_id,
        req.user!.id,
        payment_method,
        total,
        paymentStatus,
      ]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Salon booking created successfully.',
      data: booking,
    });
  } catch (error) {
    await client.query('ROLLBACK');

    const databaseError = error as { code?: string };

    if (databaseError.code === '23505') {
      sendError(
        res,
        409,
        'This appointment time has already been booked.'
      );
      return;
    }

    throw error;
  } finally {
    client.release();
  }
}
