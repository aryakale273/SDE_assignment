import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import authRoutes from './auth.routes.js';
import itemRoutes from './items.routes.js';
import loanRoutes from './loans.routes.js';
import peopleRoutes from './people.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

router.use('/auth', authRoutes);
// Everything below needs a signed-in user.
router.use('/items', requireAuth, itemRoutes);
router.use('/people', requireAuth, peopleRoutes);
router.use('/loans', requireAuth, loanRoutes);

export default router;
