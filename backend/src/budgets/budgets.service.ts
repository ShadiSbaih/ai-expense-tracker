import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { isUniqueViolation } from '../common/postgres-error.js';
import { GeminiService, type BudgetAnalysisItem } from '../ai/gemini.service.js';
import { BudgetsRepository } from './budgets.repository.js';
import type { CreateBudgetDto, UpdateBudgetDto } from './dto/budget.dto.js';

@Injectable()
export class BudgetsService {
  constructor(
    private readonly repository: BudgetsRepository,
    private readonly gemini: GeminiService,
  ) {}

  list(userId: number) { return this.repository.findAll(userId); }

  async create(userId: number, input: CreateBudgetDto) {
    const now = new Date();
    const firstOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    try {
      return await this.repository.create(userId, input, firstOfMonth);
    } catch (error) {
      if (isUniqueViolation(error)) throw new BadRequestException('Budget already exists for this category and period');
      throw error;
    }
  }

  async update(userId: number, id: number, input: UpdateBudgetDto) {
    const budget = await this.repository.update(userId, id, input);
    if (!budget) throw new NotFoundException('Budget not found');
    return budget;
  }

  async delete(userId: number, id: number) {
    if (!(await this.repository.delete(userId, id))) throw new NotFoundException('Budget not found');
    return { message: 'Budget deleted' };
  }

  async analyze(userId: number) {
    const budgets = await this.repository.budgetsForAnalysis(userId);
    if (!budgets.length) return { analyses: [] };
    const currency = await this.repository.currencyForUser(userId);
    const result = await this.gemini.analyzeBudgets({
      budgets: budgets as unknown as BudgetAnalysisItem[],
      currency,
    });
    return result;
  }
}
