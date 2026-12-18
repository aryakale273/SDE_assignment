import { describe, expect, it } from 'vitest';
import { User } from '../src/models/User.js';
import { api, signUp } from './helpers.js';

describe('auth', () => {
  it('registers a user, hashes the password and never returns it', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'Asha@Example.com', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com' });
    expect(res.body.user.password).toBeUndefined();

    const stored = await User.findOne({ email: 'asha@example.com' }).select('+password');
    expect(stored.password).not.toBe('password123');
    expect(stored.password).toMatch(/^\$2[aby]\$/); // bcrypt hash
  });

  it('rejects invalid registration data with field details', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'A', email: 'not-an-email', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
    expect(res.body.error.details.map((d) => d.field)).toEqual(['name', 'email', 'password']);
  });

  it('rejects a duplicate email', async () => {
    await signUp({ email: 'dup@test.dev' });
    const res = await api().post('/api/auth/register').send({ name: 'Other', email: 'dup@test.dev', password: 'password123' });
    expect(res.status).toBe(409);
  });

  it('logs in with correct credentials only', async () => {
    await signUp({ email: 'login@test.dev', password: 'password123' });

    const ok = await api().post('/api/auth/login').send({ email: 'login@test.dev', password: 'password123' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTypeOf('string');

    const wrong = await api().post('/api/auth/login').send({ email: 'login@test.dev', password: 'wrong-password' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error.message).toBe('Email or password is incorrect.');
  });

  it('protects routes and accepts a valid token', async () => {
    expect((await api().get('/api/items')).status).toBe(401);
    expect((await api().get('/api/items').set('Authorization', 'Bearer garbage')).status).toBe(401);

    const { auth, user } = await signUp();
    const me = await auth('get', '/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user._id).toBe(user._id);
  });

  it('returns JSON errors for malformed bodies and unknown routes', async () => {
    const bad = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(bad.status).toBe(400);
    expect(bad.body.error.message).toBe('Request body is not valid JSON.');

    const missing = await api().get('/api/does-not-exist');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
