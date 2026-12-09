
const SESSION_DURATION = 8 * 60 * 60 * 1000;

export const SESSION_COOKIE_NAME = 'bethlehemhub_session';

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: SESSION_DURATION,
};

export const SESSION_DURATION_SECONDS = SESSION_DURATION / 1000;
