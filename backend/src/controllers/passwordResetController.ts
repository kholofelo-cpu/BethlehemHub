
import type { Request, Response } from 'express';
import { createHash, randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../config/database';
import { sendPasswordResetEmail } from '../services/emailService';

const RESET_TOKEN_EXPIRY_MINUTES = 30;

const GENERIC_RESPONSE =
  'If an account exists with that email address, a password reset link will be sent shortly.';

export async function forgotPassword(
  req: Request,
  res: Response
): Promise<void> {
  const email =
    typeof req.body.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';

  if (!email) {
    res.status(400).json({
      success: false,
      message: 'Please provide your email address.',
    });
    return;
  }

  const userResult = await pool.query(
    'SELECT id, email FROM users WHERE LOWER(email) = $1 LIMIT 1',
    [email]
  );

  // Always return the same response for unknown email addresses.
  if (userResult.rows.length === 0) {
    res.status(200).json({
      success: true,
      message: GENERIC_RESPONSE,
    });
    return;
  }

  const user = userResult.rows[0];

  // Generate a secure token and store only its SHA-256 hash.
  const rawToken = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256')
    .update(rawToken)
    .digest('hex');

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Invalidate previous unused reset tokens for this user.
    await client.query(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE user_id = $1
         AND used_at IS NULL`,
      [user.id]
    );

    await client.query(
      `INSERT INTO password_reset_tokens
        (user_id, token_hash, expires_at)
       VALUES
        ($1, $2, NOW() + ($3 * INTERVAL '1 minute'))`,
      [user.id, tokenHash, RESET_TOKEN_EXPIRY_MINUTES]
    );

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  const frontendUrl = (
    process.env.FRONTEND_URL || 'http://localhost:5173'
  ).replace(/\/+$/, '');

  const resetUrl =
    `${frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

  try {
    await sendPasswordResetEmail(user.email, resetUrl);
  } catch (error) {
    console.error('Password reset email delivery failed:', error);
  }

  res.status(200).json({
    success: true,
    message: GENERIC_RESPONSE,
  });
}

export async function resetPassword(
  req: Request,
  res: Response
): Promise<void> {
  const { token, password } = req.body;

  if (
    typeof token !== 'string' ||
    !token.trim() ||
    typeof password !== 'string' ||
    password.length < 8
  ) {
    res.status(400).json({
      success: false,
      message: 'A valid reset token and a password of at least 8 characters are required.',
    });
    return;
  }

  const tokenHash = createHash('sha256')
    .update(token)
    .digest('hex');

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the token row so it cannot be used concurrently.
    const tokenResult = await client.query(
      `SELECT id, user_id
       FROM password_reset_tokens
       WHERE token_hash = $1
         AND expires_at > NOW()
         AND used_at IS NULL
       FOR UPDATE`,
      [tokenHash]
    );

    if (tokenResult.rows.length === 0) {
      await client.query('ROLLBACK');

      res.status(400).json({
        success: false,
        message: 'This password reset link is invalid, expired, or has already been used.',
      });
      return;
    }

    const resetRecord = tokenResult.rows[0];

    const passwordHash = await bcrypt.hash(password, 10);

    await client.query(
      'UPDATE users SET password = $1 WHERE id = $2',
      [passwordHash, resetRecord.user_id]
    );

    // Mark this token as used.
    await client.query(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE id = $1`,
      [resetRecord.id]
    );

    // Invalidate any other outstanding reset tokens.
    await client.query(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE user_id = $1
         AND used_at IS NULL`,
      [resetRecord.user_id]
    );

    await client.query('COMMIT');

    res.status(200).json({
      success: true,
      message: 'Your password has been reset successfully. You can now log in.',
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
