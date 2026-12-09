
import type { Request, Response } from 'express';
import { pool } from '../config/database';
import type { AuthRequest } from '../middleware/auth';

export async function getJobs(
  _req: Request,
  res: Response
): Promise<void> {
  const result = await pool.query(
    'SELECT * FROM jobs ORDER BY created_at DESC'
  );

  res.json(result.rows);
}

export async function createJob(
  req: AuthRequest,
  res: Response
): Promise<void> {
  const {
    title,
    company,
    description,
    location,
    salary,
    contact,
  } = req.body;

  const result = await pool.query(
    `INSERT INTO jobs
      (title, company, description, location, salary, contact, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     RETURNING *`,
    [
      title,
      company,
      description,
      location,
      salary,
      contact,
      req.user!.id,
    ]
  );

  res.status(201).json(result.rows[0]);
}
