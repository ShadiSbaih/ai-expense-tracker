import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateBudgetInput, CreateCategoryInput, CreateTransactionInput, GenerateInsightInput, TransactionFilters, UpdateBudgetInput, UpdateCategoryInput, UpdateTransactionInput } from './models.ts';
import { budgetApi, categoryApi, dashboardApi, insightApi, transactionApi } from './services.ts';

export const queryKeys = {
  categories: ['categories'] as const,
  budgets: ['budgets'] as const,
  budgetAnalyses: ['budget-analyses'] as const,
  transactions: ['transactions'] as const,
  transactionList: (filters?: TransactionFilters) => ['transactions', filters] as const,
  dashboard: ['dashboard'] as const,
  insights: ['insights'] as const,
};

export function useCategoriesQuery() {
  return useQuery({ queryKey: queryKeys.categories, queryFn: categoryApi.list });
}

export function useBudgetsQuery() {
  return useQuery({ queryKey: queryKeys.budgets, queryFn: budgetApi.list });
}

export function useBudgetAnalysesQuery() {
  return useQuery({
    queryKey: queryKeys.budgetAnalyses,
    queryFn: budgetApi.analyze,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useTransactionsQuery(filters?: TransactionFilters) {
  return useQuery({ queryKey: queryKeys.transactionList(filters), queryFn: () => transactionApi.list(filters) });
}

export function useDashboardQueries() {
  const summary = useQuery({ queryKey: [...queryKeys.dashboard, 'summary'], queryFn: dashboardApi.summary });
  const trend = useQuery({ queryKey: [...queryKeys.dashboard, 'trend'], queryFn: dashboardApi.monthlyTrend });
  const breakdown = useQuery({ queryKey: [...queryKeys.dashboard, 'breakdown'], queryFn: dashboardApi.categoryBreakdown });
  return { summary, trend, breakdown };
}

export function useInsightsQuery() {
  return useQuery({ queryKey: queryKeys.insights, queryFn: insightApi.list });
}

export function useCreateCategoryMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (input: CreateCategoryInput) => categoryApi.create(input), onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.categories }) });
}
export function useUpdateCategoryMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }: { id: number; input: UpdateCategoryInput }) => categoryApi.update(id, input), onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.categories }) });
}
export function useDeleteCategoryMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: categoryApi.remove, onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.categories }) });
}

export function useCreateTransactionMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (input: CreateTransactionInput) => transactionApi.create(input), onSuccess: async () => { await client.invalidateQueries({ queryKey: queryKeys.transactions }); await client.invalidateQueries({ queryKey: queryKeys.dashboard }); } });
}
export function useUpdateTransactionMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }: { id: number; input: UpdateTransactionInput }) => transactionApi.update(id, input), onSuccess: async () => { await client.invalidateQueries({ queryKey: queryKeys.transactions }); await client.invalidateQueries({ queryKey: queryKeys.dashboard }); } });
}
export function useDeleteTransactionMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: transactionApi.remove, onSuccess: async () => { await client.invalidateQueries({ queryKey: queryKeys.transactions }); await client.invalidateQueries({ queryKey: queryKeys.dashboard }); } });
}

export function useCreateBudgetMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (input: CreateBudgetInput) => budgetApi.create(input), onSuccess: async () => { await client.invalidateQueries({ queryKey: queryKeys.budgets }); await client.invalidateQueries({ queryKey: queryKeys.budgetAnalyses }); await client.invalidateQueries({ queryKey: queryKeys.dashboard }); } });
}
export function useUpdateBudgetMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }: { id: number; input: UpdateBudgetInput }) => budgetApi.update(id, input), onSuccess: async () => { await client.invalidateQueries({ queryKey: queryKeys.budgets }); await client.invalidateQueries({ queryKey: queryKeys.budgetAnalyses }); await client.invalidateQueries({ queryKey: queryKeys.dashboard }); } });
}
export function useDeleteBudgetMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: budgetApi.remove, onSuccess: async () => { await client.invalidateQueries({ queryKey: queryKeys.budgets }); await client.invalidateQueries({ queryKey: queryKeys.budgetAnalyses }); await client.invalidateQueries({ queryKey: queryKeys.dashboard }); } });
}
export function useGenerateInsightMutation() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (input: GenerateInsightInput) => insightApi.generate(input), onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.insights }) });
}
