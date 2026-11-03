import type { components } from './generated/api-types';
import api from '../lib/axios.ts';
import { API_PATHS } from '../utils/apiPaths.ts';
import type {
  AuthResponse, Budget, BudgetAnalysisResponse, Category, CategoryBreakdownRow,
  CreateBudgetInput, CreateCategoryInput, CreateTransactionInput, DashboardSummary,
  GenerateInsightInput, Insight, LoginInput, MonthlyTrendRow, RegisterInput,
  Transaction, TransactionAnalysis, TransactionFilters, UpdateBudgetInput,
  UpdateCategoryInput, UpdateTransactionInput, User,
} from './models.ts';

// These aliases are generated from the Nest OpenAPI document by `npm run api:types`.
export type ApiRegisterInput = Omit<components['schemas']['RegisterDto'], 'currency'> & { currency?: string };
export type ApiLoginInput = components['schemas']['LoginDto'];

export const authApi = {
  async login(input: LoginInput): Promise<AuthResponse> {
    const body: ApiLoginInput = input;
    return (await api.post<AuthResponse>(API_PATHS.AUTH.LOGIN, body)).data;
  },
  async register(input: RegisterInput): Promise<AuthResponse> {
    const body: ApiRegisterInput = input;
    return (await api.post<AuthResponse>(API_PATHS.AUTH.REGISTER, body)).data;
  },
  async me(): Promise<User> { return (await api.get<User>(API_PATHS.AUTH.ME)).data; },
};

export const categoryApi = {
  async list(): Promise<Category[]> { return (await api.get<Category[]>(API_PATHS.CATEGORIES.LIST)).data; },
  async create(input: CreateCategoryInput): Promise<Category> { return (await api.post<Category>(API_PATHS.CATEGORIES.CREATE, input)).data; },
  async update(id: number, input: UpdateCategoryInput): Promise<Category> { return (await api.put<Category>(API_PATHS.CATEGORIES.UPDATE(id), input)).data; },
  async remove(id: number): Promise<{ message: string }> { return (await api.delete<{ message: string }>(API_PATHS.CATEGORIES.DELETE(id))).data; },
};

export const transactionApi = {
  async list(filters?: TransactionFilters): Promise<Transaction[]> { return (await api.get<Transaction[]>(API_PATHS.TRANSACTIONS.LIST, { params: filters })).data; },
  async create(input: CreateTransactionInput): Promise<Transaction> { return (await api.post<Transaction>(API_PATHS.TRANSACTIONS.CREATE, input)).data; },
  async update(id: number, input: UpdateTransactionInput): Promise<Transaction> { return (await api.put<Transaction>(API_PATHS.TRANSACTIONS.UPDATE(id), input)).data; },
  async remove(id: number): Promise<{ message: string }> { return (await api.delete<{ message: string }>(API_PATHS.TRANSACTIONS.DELETE(id))).data; },
  async analyze(transactionIds: number[]): Promise<TransactionAnalysis> { return (await api.post<TransactionAnalysis>(API_PATHS.TRANSACTIONS.ANALYZE, { transactionIds })).data; },
};

export const budgetApi = {
  async list(): Promise<Budget[]> { return (await api.get<Budget[]>(API_PATHS.BUDGETS.LIST)).data; },
  async create(input: CreateBudgetInput): Promise<Budget> { return (await api.post<Budget>(API_PATHS.BUDGETS.CREATE, input)).data; },
  async update(id: number, input: UpdateBudgetInput): Promise<Budget> { return (await api.put<Budget>(API_PATHS.BUDGETS.UPDATE(id), input)).data; },
  async remove(id: number): Promise<{ message: string }> { return (await api.delete<{ message: string }>(API_PATHS.BUDGETS.DELETE(id))).data; },
  async analyze(): Promise<BudgetAnalysisResponse> { return (await api.post<BudgetAnalysisResponse>(API_PATHS.BUDGETS.ANALYZE)).data; },
};

export const dashboardApi = {
  async summary(): Promise<DashboardSummary> { return (await api.get<DashboardSummary>(API_PATHS.DASHBOARD.SUMMARY)).data; },
  async monthlyTrend(): Promise<MonthlyTrendRow[]> { return (await api.get<MonthlyTrendRow[]>(API_PATHS.DASHBOARD.MONTHLY_TREND)).data; },
  async categoryBreakdown(): Promise<CategoryBreakdownRow[]> { return (await api.get<CategoryBreakdownRow[]>(API_PATHS.DASHBOARD.CATEGORY_BREAKDOWN)).data; },
};

export const insightApi = {
  async list(): Promise<Insight[]> { return (await api.get<Insight[]>(API_PATHS.INSIGHTS.LIST)).data; },
  async generate(input: GenerateInsightInput): Promise<Insight> { return (await api.post<Insight>(API_PATHS.INSIGHTS.GENERATE, input)).data; },
};
