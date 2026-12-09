
import type { Response } from 'express';

import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

const NOTIFICATION_PREFERENCES = ['Phone', 'Email', 'Both'] as const;

export async function getProfile(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const result = await pool.query(
    `SELECT id, name, email, role, phone, address,
            notification_preference, created_at
     FROM users
     WHERE id = $1`,
    [req.user!.id]
  );

  if (result.rows.length === 0) {
    res.status(404).json({
      success: false,
      error: 'User profile not found.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    user: result.rows[0],
  });
}

export async function updateProfile(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const {
    name,
    phone,
    address,
    notification_preference,
  } = req.body || {};

  if (typeof name !== 'string' || !name.trim()) {
    res.status(400).json({
      success: false,
      error: 'A valid name is required.',
    });
    return;
  }

  if (
    phone !== undefined &&
    phone !== null &&
    typeof phone !== 'string'
  ) {
    res.status(400).json({
      success: false,
      error: 'Phone number must be text.',
    });
    return;
  }

  if (
    address !== undefined &&
    address !== null &&
    typeof address !== 'string'
  ) {
    res.status(400).json({
      success: false,
      error: 'Address must be text.',
    });
    return;
  }

  if (
    typeof notification_preference !== 'string' ||
    !NOTIFICATION_PREFERENCES.includes(
      notification_preference as (typeof NOTIFICATION_PREFERENCES)[number]
    )
  ) {
    res.status(400).json({
      success: false,
      error: 'Invalid notification preference. Choose Phone, Email or Both.',
    });
    return;
  }

  const result = await pool.query(
    `UPDATE users
     SET name = $1,
         phone = $2,
         address = $3,
         notification_preference = $4
     WHERE id = $5
     RETURNING id, name, email, role, phone, address,
               notification_preference, created_at`,
    [
      name.trim(),
      typeof phone === 'string' ? phone.trim() || null : null,
      typeof address === 'string' ? address.trim() || null : null,
      notification_preference,
      req.user!.id,
    ]
  );

  if (result.rows.length === 0) {
    res.status(404).json({
      success: false,
      error: 'User profile not found.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: result.rows[0],
  });
}
