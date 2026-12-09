
import app from './app';
import { env } from './config/env';
import { verifyDatabaseConnection, pool } from './config/database';

async function startServer(): Promise<void> {
  try {
    await verifyDatabaseConnection();

    const server = app.listen(env.PORT, () => {
      console.log(
        `Bethlehem Hub API running on http://localhost:${env.PORT}`
      );
    });

    const shutdown = (signal: string): void => {
      console.log(`${signal} received. Shutting down server...`);

      server.close(() => {
        pool.end()
          .then(() => {
            console.log('Database connection pool closed.');
            process.exit(0);
          })
          .catch((error: Error) => {
            console.error('Error closing database pool:', error.message);
            process.exit(1);
          });
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    console.error(
      'Failed to start Bethlehem Hub API:',
      error instanceof Error ? error.message : error
    );

    await pool.end();
    process.exit(1);
  }
}

void startServer();
