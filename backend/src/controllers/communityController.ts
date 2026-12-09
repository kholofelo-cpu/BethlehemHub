
import type { Request, Response } from 'express';
import { pool } from '../config/database';

export async function getChurches(
  _req: Request,
  res: Response
): Promise<void> {
  const result = await pool.query(
    'SELECT * FROM churches ORDER BY created_at DESC'
  );

  res.json(result.rows);
}

export async function getSchools(
  _req: Request,
  res: Response
): Promise<void> {
  const result = await pool.query(
    'SELECT * FROM schools ORDER BY created_at DESC'
  );

  res.json(result.rows);
}

export async function getAds(
  _req: Request,
  res: Response
): Promise<void> {
  const result = await pool.query(
    'SELECT * FROM ads WHERE active = true ORDER BY created_at DESC'
  );

  res.json(result.rows);
}
