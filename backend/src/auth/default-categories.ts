import type { TransactionType } from '../database/schema.js';

export const defaultCategories: Array<{
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isDefault: true;
}> = [
  { name: 'Salary', type: 'income', icon: 'briefcase', color: '#10B981', isDefault: true },
  { name: 'Freelance', type: 'income', icon: 'laptop', color: '#22C55E', isDefault: true },
  { name: 'Investments', type: 'income', icon: 'trending-up', color: '#14B8A6', isDefault: true },
  { name: 'Gifts', type: 'income', icon: 'gift', color: '#06B6D4', isDefault: true },
  { name: 'Other Income', type: 'income', icon: 'plus-circle', color: '#0EA5E9', isDefault: true },
  { name: 'Food & Dining', type: 'expense', icon: 'utensils', color: '#F59E0B', isDefault: true },
  { name: 'Groceries', type: 'expense', icon: 'shopping-cart', color: '#EAB308', isDefault: true },
  { name: 'Transportation', type: 'expense', icon: 'car', color: '#EF4444', isDefault: true },
  { name: 'Rent', type: 'expense', icon: 'home', color: '#F43F5E', isDefault: true },
  { name: 'Utilities', type: 'expense', icon: 'zap', color: '#EC4899', isDefault: true },
  { name: 'Entertainment', type: 'expense', icon: 'film', color: '#A855F7', isDefault: true },
  { name: 'Shopping', type: 'expense', icon: 'shopping-bag', color: '#8B5CF6', isDefault: true },
  { name: 'Healthcare', type: 'expense', icon: 'heart', color: '#3B82F6', isDefault: true },
  { name: 'Education', type: 'expense', icon: 'book-open', color: '#6366F1', isDefault: true },
  { name: 'Travel', type: 'expense', icon: 'plane', color: '#F97316', isDefault: true },
  { name: 'Personal Care', type: 'expense', icon: 'sparkles', color: '#D946EF', isDefault: true },
  { name: 'Other Expense', type: 'expense', icon: 'more-horizontal', color: '#64748B', isDefault: true },
];
