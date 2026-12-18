import 'dotenv/config';

/**
 * Reads environment variables once and fails fast when a required one is missing,
 * so a misconfigured server never starts half-working.
 */
function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const isTest = process.env.NODE_ENV === 'test';

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isTest,
  port: Number(process.env.PORT ?? 5000),
  mongoUri: process.env.MONGO_URI ?? '',
  jwtSecret: required('JWT_SECRET', isTest ? 'test-secret' : undefined),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  // Max sign-in / sign-up attempts per IP per 15 minutes.
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT ?? 20),
  // Folder with the built React app, served by Express in production (single deploy).
  clientDist: process.env.CLIENT_DIST ?? '',
  clientOrigins: (process.env.CLIENT_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
