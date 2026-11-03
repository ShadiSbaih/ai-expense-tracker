import { Injectable, InternalServerErrorException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

export interface ExpenseBreakdownItem { category: string; amount: number }
export interface MonthlyTrendItem { month: string; income: number; expense: number }
export interface BudgetAnalysisItem { id: number; amount: string | number; period: string; category_name: string; spent: string | number }
export interface AnalyzableTransaction {
  id: number;
  amount: string | number;
  type: string;
  description: string | null;
  transaction_date: string | Date;
  category_name: string | null;
}

@Injectable()
export class GeminiService {
  constructor(private readonly config: ConfigService) {}

  private async generateJson(prompt: string, failureMessage: string): Promise<Record<string, unknown>> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) throw new ServiceUnavailableException('AI features are not configured');
    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: this.config.get<string>('GEMINI_MODEL', 'gemini-3.8-flash'),
        contents: prompt,
      });
      const text = (response.text ?? '').trim();
      const cleaned = text
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();
      return JSON.parse(cleaned) as Record<string, unknown>;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new InternalServerErrorException(failureMessage);
    }
  }

  generateMonthlyInsight(input: {
    totalIncome: number;
    totalExpenses: number;
    savingsRate: number;
    expenseBreakdown: ExpenseBreakdownItem[];
    previousMonths: MonthlyTrendItem[];
    currency: string;
  }): Promise<Record<string, unknown>> {
    const breakdown = input.expenseBreakdown.length
      ? input.expenseBreakdown.map((item) => `- ${item.category}: ${input.currency} ${item.amount.toFixed(2)}`).join('\n')
      : '- No expenses recorded yet';
    const trend = input.previousMonths.length
      ? input.previousMonths.map((item) => `- ${item.month}: Income ${input.currency} ${item.income.toFixed(2)}, Expenses ${input.currency} ${item.expense.toFixed(2)}`).join('\n')
      : '- No previous month data available';
    const prompt = `Analyze this user's monthly financial data and generate actionable insights.

Currency: ${input.currency}
Total Income (this month): ${input.currency} ${input.totalIncome.toFixed(2)}
Total Expenses (this month): ${input.currency} ${input.totalExpenses.toFixed(2)}
Savings Rate: ${input.savingsRate.toFixed(1)}%

Expense breakdown by category (this month):
${breakdown}

Previous months trend:
${trend}

Return ONLY valid JSON (no markdown, no commentary) in this exact structure:
{"summary":"2-3 sentence summary of the user's financial health this month","highlights":["Positive observation 1","Positive observation 2"],"concerns":["Concern 1","Concern 2"],"recommendations":[{"title":"Short title","detail":"Actionable suggestion (1-2 sentences)"}],"topSpendingCategory":"Category name or null","estimatedMonthlySavings":0,"healthScore":0}

Constraints: healthScore must be an integer between 0 and 100. Provide 3 recommendations. Reference actual numbers. Tone: friendly but honest.`;
    return this.generateJson(prompt, 'Failed to generate monthly insight. Please try again.');
  }

  generateBudgetAlert(input: {
    categoryName: string;
    budgetAmount: number;
    spentAmount: number;
    daysIntoPeriod: number;
    totalPeriodDays: number;
    currency: string;
  }): Promise<Record<string, unknown>> {
    const used = ((input.spentAmount / input.budgetAmount) * 100).toFixed(1);
    const daysLeft = input.totalPeriodDays - input.daysIntoPeriod;
    const prompt = `A user is tracking a budget. Generate a helpful alert.

Category: ${input.categoryName}
Budget: ${input.currency} ${input.budgetAmount.toFixed(2)}
Spent so far: ${input.currency} ${input.spentAmount.toFixed(2)} (${used}% used)
Days into period: ${input.daysIntoPeriod} of ${input.totalPeriodDays} (${daysLeft} days remaining)

Return ONLY valid JSON (no markdown):
{"severity":"info|warning|critical","title":"Short alert title","message":"1-2 sentence empathetic message referencing actual numbers","suggestions":["Specific action 1","Specific action 2","Specific action 3"]}

Severity guide: info under 70% spent, warning 70-100% spent, critical over 100%.`;
    return this.generateJson(prompt, 'Failed to generate budget alert.');
  }

  generateSavingsTips(input: {
    topCategories: Array<{ category: string; amount: number; transactionCount: number }>;
    monthlyIncome: number;
    currency: string;
  }): Promise<Record<string, unknown>> {
    const categories = input.topCategories.length
      ? input.topCategories.map((item) => `- ${item.category}: ${input.currency} ${item.amount.toFixed(2)} across ${item.transactionCount} transactions`).join('\n')
      : '- No spending data available';
    const prompt = `Generate personalized savings tips for a user.

Monthly Income (last 30 days): ${input.currency} ${input.monthlyIncome.toFixed(2)}
Top spending categories (last 30 days):
${categories}

Return ONLY valid JSON (no markdown):
{"overallTip":"Top-level 1-sentence advice","tips":[{"category":"Category this targets","title":"Short tip title","detail":"2-3 sentence actionable suggestion","estimatedSavings":0}]}

Provide exactly 4 tips. Each tip should reference an actual category from the data and include a realistic monthly savings estimate.`;
    return this.generateJson(prompt, 'Failed to generate savings tips.');
  }

  analyzeTransactions(input: { transactions: AnalyzableTransaction[]; currency: string }): Promise<Record<string, unknown>> {
    const lines = input.transactions.slice(0, 50).map((transaction) => {
      const date = transaction.transaction_date instanceof Date
        ? transaction.transaction_date.toISOString().slice(0, 10)
        : String(transaction.transaction_date).split('T')[0];
      const category = transaction.category_name || 'uncategorized';
      const description = transaction.description ? ` | ${transaction.description}` : '';
      return `- ${date}: ${transaction.type} ${input.currency} ${Number(transaction.amount).toFixed(2)} | ${category}${description}`;
    }).join('\n');
    const prompt = `Analyze these ${input.transactions.length} transactions and provide a concise, helpful spending insight. Focus on spending patterns and useful suggestions.

Transactions:
${lines}

Return ONLY valid JSON (no markdown):
{"insight":"2-4 sentence analysis with specific numbers from the data. Tone: friendly, helpful.","highlight":"Single short phrase capturing the key takeaway"}`;
    return this.generateJson(prompt, 'Failed to analyze transactions.');
  }

  analyzeBudgets(input: { budgets: BudgetAnalysisItem[]; currency: string }): Promise<{ analyses: Array<Record<string, unknown>> }> {
    const lines = input.budgets.map((budget) => {
      const spent = Number(budget.spent);
      const amount = Number(budget.amount);
      const percent = amount > 0 ? ((spent / amount) * 100).toFixed(1) : '0';
      return `Budget ID ${budget.id} | Category: ${budget.category_name} | Limit: ${input.currency} ${amount.toFixed(2)} | Spent: ${input.currency} ${spent.toFixed(2)} (${percent}%) | Period: ${budget.period}`;
    }).join('\n');
    const prompt = `You're a personal finance assistant. Analyze each budget below and provide a one-sentence assessment.

Today: ${new Date().toISOString().split('T')[0]}

Budgets:
${lines}

For each budget, return status 'good' (under target), 'caution' (approaching limit or above 70%), or 'concerning' (over budget), plus a specific, friendly one-sentence assessment.

Return ONLY valid JSON: {"analyses":[{"budgetId":0,"status":"good|caution|concerning","message":"string"}]}`;
    return this.generateJson(prompt, 'Failed to analyze budgets.') as Promise<{ analyses: Array<Record<string, unknown>> }>;
  }
}
