import request from 'supertest';
import { createApp } from '../src/app.js';
import { addDays, startOfDay } from '../src/utils/dates.js';

export const app = createApp();
export const api = () => request(app);

let counter = 0;

/** Registers a fresh user and returns a helper that sends authenticated requests. */
export async function signUp(overrides = {}) {
  counter += 1;
  const body = { name: 'Test User', email: `user${counter}@test.dev`, password: 'password123', ...overrides };
  const res = await api().post('/api/auth/register').send(body);
  const { token, user } = res.body;
  const auth = (method, url) => api()[method](url).set('Authorization', `Bearer ${token}`);
  return { token, user, auth };
}

/** "YYYY-MM-DD" for today + n days (UTC), the format the API expects. */
export function day(offset = 0) {
  return addDays(startOfDay(), offset).toISOString().slice(0, 10);
}
