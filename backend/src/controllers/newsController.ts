
import type { Request, Response } from 'express';
import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

export async function getNews(
  _req: Request,
  res: Response
): Promise<void> {
  const result = await pool.query(
    'SELECT * FROM news ORDER BY created_at DESC'
  );

  res.json(result.rows);
}

export async function createNews(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const { title, body, image_url } = req.body;

  const result = await pool.query(
    `INSERT INTO news
      (title, body, image_url, created_by)
     VALUES ($1,$2,$3,$4)
     RETURNING *`,
    [title, body, image_url, req.user!.id]
  );

  res.status(201).json(result.rows[0]);
}
