import mongoose from 'mongoose';

export const ITEM_CATEGORIES = ['book', 'tool', 'game', 'electronics', 'kitchen', 'clothing', 'other'];

const itemSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, enum: ITEM_CATEGORIES, default: 'other' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
);

// Item names are unique per owner, so "Dune" can't be added twice by the same person.
// The collation makes the check case-insensitive ("dune" == "Dune").
itemSchema.index({ owner: 1, name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export const Item = mongoose.model('Item', itemSchema);
