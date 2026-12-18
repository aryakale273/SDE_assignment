import mongoose from 'mongoose';
import { isOverdue } from '../utils/dates.js';

export const RETURN_CONDITIONS = ['good', 'worn', 'damaged', 'lost'];

/**
 * A loan is one "checkout" of an item to a person. While it is active the item is out;
 * returning it closes the loan and keeps it as history.
 */
const loanSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    person: { type: mongoose.Schema.Types.ObjectId, ref: 'Person', required: true, index: true },
    status: { type: String, enum: ['active', 'returned'], default: 'active' },
    lentAt: { type: Date, required: true },
    dueAt: { type: Date, required: true },
    returnedAt: { type: Date, default: null },
    returnCondition: { type: String, enum: [...RETURN_CONDITIONS, null], default: null },
    note: { type: String, trim: true, maxlength: 300, default: '' },
    returnNote: { type: String, trim: true, maxlength: 300, default: '' },
    extensions: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

// The key business rule, enforced by the database itself: an item can have at most one
// ACTIVE loan. Even if two "lend" requests race each other, MongoDB rejects the second one.
loanSchema.index(
  { item: 1 },
  { unique: true, partialFilterExpression: { status: 'active' }, name: 'one_active_loan_per_item' },
);
loanSchema.index({ owner: 1, status: 1, dueAt: 1 });

// Overdue is derived from the dates, never stored, so it can't go stale.
loanSchema.virtual('isOverdue').get(function overdue() {
  return isOverdue(this);
});

loanSchema.set('toJSON', {
  virtuals: true,
  transform(_doc, ret) {
    delete ret.__v;
    delete ret.id;
    return ret;
  },
});

export const Loan = mongoose.model('Loan', loanSchema);
