
import type { Request, Response } from 'express';
import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

export async function getEvents(
  _req: Request,
  res: Response
): Promise<void> {
  const result = await pool.query(
    'SELECT * FROM events ORDER BY date ASC'
  );

  res.json(result.rows);
}

export async function createEvent(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const {
    title,
    description,
    date,
    location,
    image_url,
  } = req.body;

  const result = await pool.query(
    `INSERT INTO events
      (title, description, date, location, image_url, created_by)
     VALUES ($1,$2,$3,$4,$5,$6)
     RETURNING *`,
    [
      title,
      description,
      date,
      location,
      image_url,
      req.user!.id,
    ]
  );

  res.status(201).json(result.rows[0]);
}
