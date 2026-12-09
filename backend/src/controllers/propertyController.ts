
import type { Request, Response } from 'express';
import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

export async function getProperties(
  _req: Request,
  res: Response
): Promise<void> {
  const result = await pool.query(
    'SELECT * FROM properties ORDER BY created_at DESC'
  );

  res.json(result.rows);
}

export async function createProperty(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const {
    title,
    type,
    price,
    location,
    description,
    image_url,
    contact,
  } = req.body;

  const result = await pool.query(
    `INSERT INTO properties
      (title, type, price, location, description, image_url, contact, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING *`,
    [
      title,
      type,
      price,
      location,
      description,
      image_url,
      contact,
      req.user!.id,
    ]
  );

  res.status(201).json(result.rows[0]);
}
