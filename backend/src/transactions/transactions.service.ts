import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { GeminiService, type AnalyzableTransaction } from '../ai/gemini.service.js';
import { TransactionsRepository } from './transactions.repository.js';
import type { AnalyzeTransactionsDto, CreateTransactionDto, TransactionQueryDto, UpdateTransactionDto } from './dto/transaction.dto.js';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly repository: TransactionsRepository,
    private readonly gemini: GeminiService,
  ) {}

  list(userId: number, filters: TransactionQueryDto) { return this.repository.findAll(userId, filters); }

  create(userId: number, input: CreateTransactionDto) { return this.repository.create(userId, input); }

  async get(userId: number, id: number) {
    const transaction = await this.repository.findById(userId, id);
    if (!transaction) throw new NotFoundException('Transaction not found');
    return transaction;
  }

  async update(userId: number, id: number, input: UpdateTransactionDto) {
    const transaction = await this.repository.update(userId, id, input);
    if (!transaction) throw new NotFoundException('Transaction not found');
    return transaction;
  }

  async delete(userId: number, id: number) {
    if (!(await this.repository.delete(userId, id))) throw new NotFoundException('Transaction not found');
    return { message: 'Transaction deleted' };
  }

  async analyze(userId: number, input: AnalyzeTransactionsDto) {
    if (input.transactionIds.length === 0) throw new BadRequestException('transactionIds array is required');
    const transactions = await this.repository.findForAnalysis(userId, input.transactionIds.slice(0, 50));
    if (!transactions.length) throw new NotFoundException('No transactions found for analysis');
    const currency = await this.repository.findCurrency(userId);
    return this.gemini.analyzeTransactions({
      transactions: transactions as unknown as AnalyzableTransaction[],
      currency,
    });
  }
}
