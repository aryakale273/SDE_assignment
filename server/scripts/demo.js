/**
 * Zero-setup demo: starts a throwaway in-memory MongoDB, seeds the demo account and runs
 * the API. Nothing is saved when it stops. Usage: npm run demo
 */
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET ??= 'demo-only-secret';
process.env.AUTH_RATE_LIMIT ??= '1000'; // the demo is local; don't lock out repeated test runs
const mongo = await MongoMemoryServer.create();
process.env.MONGO_URI = mongo.getUri('boomerang');

// Import after the env is set, because config/env.js reads it on load.
const { connectDatabase } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { env } = await import('../src/config/env.js');
const { DEMO_USER, seedDemo } = await import('./seedData.js');

await connectDatabase(env.mongoUri);
await seedDemo();
createApp().listen(env.port, () => {
  console.log(`Demo API on http://localhost:${env.port} (in-memory database)`);
  console.log(`Sign in with ${DEMO_USER.email} / ${DEMO_USER.password}`);
});

const stop = async () => {
  await mongo.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
