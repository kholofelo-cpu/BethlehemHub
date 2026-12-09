
import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { pool } from '../config/database';
import { env } from '../config/env';

const PUBLIC_ROLES = [
  'Customer',
  'Food Owner',
  'Salon Owner',
  'Driver',
  'Stylist',
] as const;

const NOTIFICATION_PREFERENCES = [
  'Phone',
  'Email',
  'Both',
] as const;

export async function register(
  req: Request,
  res: Response
): Promise<void> {
  const {
    name,
    email,
    password,
    phone,
    address,
    notification_preference,
    role,
  } = req.body || {};

  const normalizedName =
    typeof name === 'string' ? name.trim() : '';

  const normalizedEmail =
    typeof email === 'string' ? email.trim().toLowerCase() : '';

  const normalizedPhone =
    typeof phone === 'string' ? phone.trim() : '';

  const normalizedAddress =
    typeof address === 'string' ? address.trim() : '';

  const selectedRole = role || 'Customer';

  const notificationPreference =
    notification_preference || 'Email';

  if (
    !normalizedName ||
    !normalizedEmail ||
    !password ||
    typeof password !== 'string' ||
    password.length < 8 ||
    !normalizedPhone ||
    !normalizedAddress
  ) {
    res.status(400).json({
      success: false,
      error:
        'Name, email, password of at least 8 characters, phone number and address are required.',
    });
    return;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(normalizedEmail)) {
    res.status(400).json({
      success: false,
      error: 'Please provide a valid email address.',
    });
    return;
  }

  if (
    typeof selectedRole !== 'string' ||
    !PUBLIC_ROLES.includes(
      selectedRole as (typeof PUBLIC_ROLES)[number]
    )
  ) {
    res.status(400).json({
      success: false,
      error: 'Invalid registration role.',
    });
    return;
  }

  if (
    typeof notificationPreference !== 'string' ||
    !NOTIFICATION_PREFERENCES.includes(
      notificationPreference as (typeof NOTIFICATION_PREFERENCES)[number]
    )
  ) {
    res.status(400).json({
      success: false,
      error: 'Invalid notification preference.',
    });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const result = await pool.query(
      `INSERT INTO users (
        name,
        email,
        password,
        role,
        phone,
        address,
        notification_preference
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING
        id,
        name,
        email,
        role,
        phone,
        address,
        notification_preference,
        created_at`,
      [
        normalizedName,
        normalizedEmail,
        passwordHash,
        selectedRole,
        normalizedPhone,
        normalizedAddress,
        notificationPreference,
      ]
    );

    const user = result.rows[0];

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      env.JWT_SECRET
    );

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      user,
      token,
    });
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      res.status(409).json({
        success: false,
        error: 'An account with this email already exists.',
      });
      return;
    }

    throw error;
  }
}

export async function login(
  req: Request,
  res: Response
): Promise<void> {
  const { email, password } = req.body || {};

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email.trim() ||
    !password
  ) {
    res.status(400).json({
      success: false,
      error: 'Email and password are required.',
    });
    return;
  }

  const result = await pool.query(
    'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
    [email.trim()]
  );

  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password))) {
    res.status(401).json({
      success: false,
      error: 'Invalid email or password.',
    });
    return;
  }

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    env.JWT_SECRET
  );

  res.json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      address: user.address,
      notification_preference: user.notification_preference,
    },
    token,
  });
}
