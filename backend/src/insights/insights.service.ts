import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { GeminiService } from '../ai/gemini.service.js';
import { InsightsRepository } from './insights.repository.js';
import type { GenerateInsightDto } from './dto/generate-insight.dto.js';

function parseNumber(value: unknown): number { return Number.parseFloat(String(value ?? 0)) || 0; }

@Injectable()
export class InsightsService {
  constructor(
    private readonly repository: InsightsRepository,
    private readonly gemini: GeminiService,
  ) {}

  list(userId: number) { return this.repository.findAll(userId); }

  async generate(userId: number, input: GenerateInsightDto) {
    let content: Record<string, unknown>;
    let periodStart: string | null = null;
    let periodEnd: string | null = null;
    const currency = await this.repository.currencyForUser(userId);

    if (input.type === 'monthly_summary') {
      const row = await this.repository.monthlyData(userId);
      const income = parseNumber(row.income);
      const expenses = parseNumber(row.expense);
      const breakdown = Array.isArray(row.breakdown) ? row.breakdown as Array<Record<string, unknown>> : [];
      const trend = Array.isArray(row.trend) ? row.trend as Array<Record<string, unknown>> : [];
      content = await this.gemini.generateMonthlyInsight({
        totalIncome: income,
        totalExpenses: expenses,
        savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
        expenseBreakdown: breakdown.map((item) => ({ category: String(item.category), amount: parseNumber(item.amount) })),
        previousMonths: trend.map((item) => ({
          month: String(item.month),
          income: parseNumber(item.income),
          expense: parseNumber(item.expenses),
        })),
        currency,
      });
      const now = new Date();
      periodStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
      periodEnd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    } else if (input.type === 'savings_tips') {
      const data = await this.repository.savingsData(userId);
      content = await this.gemini.generateSavingsTips({
        topCategories: data.categories.map((item) => ({
          category: String(item.category),
          amount: parseNumber(item.amount),
          transactionCount: Number.parseInt(String(item.count ?? 0), 10),
        })),
        monthlyIncome: parseNumber(data.income),
        currency,
      });
    } else {
      if (!input.categoryId) throw new BadRequestException('categoryId is required for budget_alert');
      const budget = await this.repository.budgetForCategory(userId, input.categoryId);
      if (!budget) throw new NotFoundException('Budget not found for category');
      const now = new Date();
      content = await this.gemini.generateBudgetAlert({
        categoryName: String(budget.category_name),
        budgetAmount: parseNumber(budget.amount),
        spentAmount: parseNumber(budget.spent),
        daysIntoPeriod: now.getDate(),
        totalPeriodDays: new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(),
        currency,
      });
    }

    return this.repository.create(userId, { type: input.type, periodStart, periodEnd, content });
  }
}
