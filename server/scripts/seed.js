// Seeds the database in MONGO_URI with the demo account. Usage: npm run seed
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { DEMO_USER, seedDemo } from './seedData.js';

await connectDatabase(env.mongoUri);
await seedDemo();
console.log(`Seeded demo account: ${DEMO_USER.email} / ${DEMO_USER.password}`);
await disconnectDatabase();
