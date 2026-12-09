
import type { Response } from 'express';
import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

export async function getBusinesses(
  _req: AuthRequest,
  res: Response
): Promise<void> {
  const result = await pool.query(
    'SELECT * FROM businesses ORDER BY created_at DESC'
  );

  res.json(result.rows);
}

export async function createBusiness(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const {
    name,
    category,
    description,
    phone,
    whatsapp,
    location,
    image_url,
  } = req.body;

  const result = await pool.query(
    `INSERT INTO businesses
      (owner_id, name, category, description, phone, whatsapp, location, image_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING *`,
    [
      req.user!.id,
      name,
      category,
      description,
      phone,
      whatsapp,
      location,
      image_url,
    ]
  );

  res.status(201).json(result.rows[0]);
}
