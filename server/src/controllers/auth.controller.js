import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';

export async function register(req, res) {
  const { name, email, password } = req.valid.body;
  if (await User.exists({ email })) throw AppError.conflict('An account with this email already exists.');

  const user = await User.create({ name, email, password });
  res.status(201).json({ token: signToken(user), user });
}

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+password');

  // Same message for "no such user" and "wrong password" so emails can't be probed.
  if (!user || !(await user.comparePassword(password))) {
    throw AppError.unauthorized('Email or password is incorrect.');
  }
  res.json({ token: signToken(user), user });
}

export function me(req, res) {
  res.json({ user: req.user });
}
