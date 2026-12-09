
import dotenv from 'dotenv';

dotenv.config();

function getRequiredEnvironmentVariable(name: string): string {
  const value = process.env[name];

  if (!value || !value.trim()) {
    throw new Error(
      `Missing required environment variable: ${name}`
    );
  }

  return value;
}

export const env = {
  DATABASE_URL: getRequiredEnvironmentVariable('DATABASE_URL'),
  JWT_SECRET: getRequiredEnvironmentVariable('JWT_SECRET'),
  PORT: Number(process.env.PORT) || 5000,
};

if (!Number.isInteger(env.PORT) || env.PORT < 1 || env.PORT > 65535) {
  throw new Error('PORT must be a valid port number.');
}
