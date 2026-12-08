import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

pool.query('SELECT NOW()', (err, res) => {
  if (err) console.log('❌ DB ERROR:', err.message);
  else console.log('✅ DB CONNECTED:', res.rows[0].now);
});

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured in the environment.');
  }

  return secret;
}

const JWT_SECRET: string = getJwtSecret();

interface AuthRequest extends Request {
  user?: any;
}

function auth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// --- AUTH ---
app.post('/api/auth/register', async (req: Request, res: Response) => {
  const { name, email, password } = req.body;
  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password) VALUES ($1,$2,$3) RETURNING id, name, email, role',
      [name, email, hash]
    );
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET);
    res.json({ user, token });
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
    const user = result.rows[0];
    if (!user) return res.status(400).json({ error: 'User not found' });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ error: 'Wrong password' });
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET);
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, token });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// --- BUSINESSES ---
app.get('/api/businesses', async (_req: Request, res: Response) => {
  const r = await pool.query('SELECT * FROM businesses ORDER BY created_at DESC');
  res.json(r.rows);
});
app.post('/api/businesses', auth, async (req: AuthRequest, res: Response) => {
  const { name, category, description, phone, whatsapp, location, image_url } = req.body;
  const r = await pool.query(
    'INSERT INTO businesses (owner_id, name, category, description, phone, whatsapp, location, image_url) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
    [req.user.id, name, category, description, phone, whatsapp, location, image_url]
  );
  res.json(r.rows[0]);
});

// --- EVENTS ---
app.get('/api/events', async (_req: Request, res: Response) => {
  const r = await pool.query('SELECT * FROM events ORDER BY date ASC');
  res.json(r.rows);
});
app.post('/api/events', auth, async (req: AuthRequest, res: Response) => {
  const { title, description, date, location, image_url } = req.body;
  const r = await pool.query(
    'INSERT INTO events (title, description, date, location, image_url, created_by) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
    [title, description, date, location, image_url, req.user.id]
  );
  res.json(r.rows[0]);
});

// --- JOBS ---
app.get('/api/jobs', async (_req: Request, res: Response) => {
  const r = await pool.query('SELECT * FROM jobs ORDER BY created_at DESC');
  res.json(r.rows);
});
app.post('/api/jobs', auth, async (req: AuthRequest, res: Response) => {
  const { title, company, description, location, salary, contact } = req.body;
  const r = await pool.query(
    'INSERT INTO jobs (title, company, description, location, salary, contact, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
    [title, company, description, location, salary, contact, req.user.id]
  );
  res.json(r.rows[0]);
});

// --- PROPERTIES ---
app.get('/api/properties', async (_req: Request, res: Response) => {
  const r = await pool.query('SELECT * FROM properties ORDER BY created_at DESC');
  res.json(r.rows);
});
app.post('/api/properties', auth, async (req: AuthRequest, res: Response) => {
  const { title, type, price, location, description, image_url, contact } = req.body;
  const r = await pool.query(
    'INSERT INTO properties (title, type, price, location, description, image_url, contact, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
    [title, type, price, location, description, image_url, contact, req.user.id]
  );
  res.json(r.rows[0]);
});

// --- NEWS ---
app.get('/api/news', async (_req: Request, res: Response) => {
  const r = await pool.query('SELECT * FROM news ORDER BY created_at DESC');
  res.json(r.rows);
});
app.post('/api/news', auth, async (req: AuthRequest, res: Response) => {
  const { title, body, image_url } = req.body;
  const r = await pool.query(
    'INSERT INTO news (title, body, image_url, created_by) VALUES ($1,$2,$3,$4) RETURNING *',
    [title, body, image_url, req.user.id]
  );
  res.json(r.rows[0]);
});

// --- CHURCHES ---
app.get('/api/churches', async (_req: Request, res: Response) => {
  const r = await pool.query('SELECT * FROM churches ORDER BY created_at DESC');
  res.json(r.rows);
});

// --- SCHOOLS ---
app.get('/api/schools', async (_req: Request, res: Response) => {
  const r = await pool.query('SELECT * FROM schools ORDER BY created_at DESC');
  res.json(r.rows);
});

// --- ADS ---
app.get('/api/ads', async (_req: Request, res: Response) => {
  const r = await pool.query('SELECT * FROM ads WHERE active=true ORDER BY created_at DESC');
  res.json(r.rows);
});

app.get('/', (_req: Request, res: Response) => res.json({ message: 'Bethlehem Hub API running' }));

const PORT = Number(process.env.PORT) || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));