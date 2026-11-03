import { Injectable } from '@nestjs/common';
import { DashboardRepository } from './dashboard.repository.js';

function numberValue(value: unknown): number {
  return Number.parseFloat(String(value ?? 0)) || 0;
}

function percentChange(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return ((current - previous) / previous) * 100;
}

@Injectable()
export class DashboardService {
  constructor(private readonly repository: DashboardRepository) {}

  async summary(userId: number) {
    const row = await this.repository.summary(userId);
    const incomeThisMonth = numberValue(row.income_this_month);
    const expenseThisMonth = numberValue(row.expense_this_month);
    const incomeLastMonth = numberValue(row.income_last_month);
    const expenseLastMonth = numberValue(row.expense_last_month);
    const balance = incomeThisMonth - expenseThisMonth;
    return {
      incomeThisMonth,
      expenseThisMonth,
      balance,
      savingsRate: incomeThisMonth > 0 ? (balance / incomeThisMonth) * 100 : 0,
      incomeDelta: percentChange(incomeThisMonth, incomeLastMonth),
      expenseDelta: percentChange(expenseThisMonth, expenseLastMonth),
    };
  }

  categoryBreakdown(userId: number) { return this.repository.categoryBreakdown(userId); }
  monthlyTrend(userId: number) { return this.repository.monthlyTrend(userId); }
}
