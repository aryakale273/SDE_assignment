import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  if (!uri) throw new Error('MONGO_URI is not set. Copy server/.env.example to server/.env.');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  // Build the indexes declared in the schemas (including the "one active loan per item" rule).
  await mongoose.connection.syncIndexes();
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
