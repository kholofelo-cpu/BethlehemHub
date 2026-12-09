
import 'dotenv/config';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'DATABASE_URL is missing. Please configure it in the backend .env file.'
  );
}

export const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false,
  },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

// Handle unexpected errors from idle database connections.
pool.on('error', (error: Error) => {
  console.error('Unexpected PostgreSQL connection error:', error.message);
});

// Verify that the database is reachable.
export async function verifyDatabaseConnection(): Promise<void> {
  const client = await pool.connect();

  try {
    const result = await client.query(
      'SELECT NOW() AS current_time'
    );

    console.log(
      'Database connected successfully:',
      result.rows[0].current_time
    );
  } finally {
    client.release();
  }
}
