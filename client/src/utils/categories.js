export const CATEGORIES = [
  { value: 'book', label: 'Book' },
  { value: 'tool', label: 'Tool' },
  { value: 'game', label: 'Game' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'kitchen', label: 'Kitchen' },
  { value: 'clothing', label: 'Clothing' },
  { value: 'other', label: 'Other' },
];

export const categoryLabel = (value) => CATEGORIES.find((c) => c.value === value)?.label ?? 'Other';

export const CONDITIONS = [
  { value: 'good', label: 'Good', hint: 'Same as when it left' },
  { value: 'worn', label: 'Worn', hint: 'Normal wear' },
  { value: 'damaged', label: 'Damaged', hint: 'Needs fixing' },
  { value: 'lost', label: 'Lost', hint: 'Not coming back' },
];
