import type { components } from './generated/api-types.ts';

export type TransactionType = 'income' | 'expense';
export type BudgetPeriod = 'monthly' | 'weekly';
export type InsightType = 'monthly_summary' | 'budget_alert' | 'savings_tips';

export type User = components['schemas']['UserResponseDto'];
export type AuthResponse = components['schemas']['AuthResponseDto'];
export type Category = components['schemas']['CategoryResponseDto'];
export type Transaction = components['schemas']['TransactionResponseDto'];
export type Budget = components['schemas']['BudgetResponseDto'];
export type DashboardSummary = components['schemas']['DashboardSummaryResponseDto'];
export type MonthlyTrendRow = components['schemas']['MonthlyTrendResponseDto'];
export type CategoryBreakdownRow = components['schemas']['CategoryBreakdownResponseDto'];
export type TransactionAnalysis = components['schemas']['TransactionAnalysisResponseDto'];
export type BudgetAnalysis = components['schemas']['BudgetAnalysisDto'];
export type BudgetAnalysisResponse = components['schemas']['BudgetAnalysesResponseDto'];

export interface InsightContent extends Record<string, unknown> {
  summary?: string;
  healthScore?: number;
  topSpendingCategory?: string | null;
  highlights?: string[];
  concerns?: string[];
  recommendations?: Array<{ title: string; detail: string }>;
  overallTip?: string;
  tips?: Array<{ category?: string; title: string; detail: string; estimatedSavings: number }>;
  severity?: 'info' | 'warning' | 'critical';
  title?: string;
  message?: string;
  suggestions?: string[];
}

export type Insight = Omit<components['schemas']['InsightResponseDto'], 'content_json'> & {
  content_json: InsightContent;
};

export type RegisterInput = Omit<components['schemas']['RegisterDto'], 'currency'> & { currency?: string };
export type LoginInput = components['schemas']['LoginDto'];
export type CreateCategoryInput = components['schemas']['CreateCategoryDto'];
export type UpdateCategoryInput = components['schemas']['UpdateCategoryDto'];
export type CreateTransactionInput = components['schemas']['CreateTransactionDto'];
export type UpdateTransactionInput = components['schemas']['UpdateTransactionDto'];
export interface TransactionFilters {
  startDate?: string;
  endDate?: string;
  categoryId?: number;
  type?: TransactionType;
  search?: string;
  limit?: number;
  offset?: number;
}
export type CreateBudgetInput = Omit<components['schemas']['CreateBudgetDto'], 'period'> & {
  period?: BudgetPeriod;
};
export type UpdateBudgetInput = Omit<components['schemas']['UpdateBudgetDto'], 'period'> & {
  period?: BudgetPeriod;
};
export type GenerateInsightInput = components['schemas']['GenerateInsightDto'];
