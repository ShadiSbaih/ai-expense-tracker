export const API_PATHS = {
    AUTH: {
        REGISTER: '/auth/register',
        LOGIN: '/auth/login',
        ME: '/auth/me',
    },
    CATEGORIES: {
        LIST: '/categories',
        CREATE: '/categories',
        UPDATE: (id: number) => `/categories/${id}`,
        DELETE: (id: number) => `/categories/${id}`,
    },
    TRANSACTIONS: {
        LIST: '/transactions',
        CREATE: '/transactions',
        GET_BY_ID: (id: number) => `/transactions/${id}`,
        UPDATE: (id: number) => `/transactions/${id}`,
        DELETE: (id: number) => `/transactions/${id}`,
        ANALYZE: '/transactions/analyze',
    },
    BUDGETS: {
        LIST: '/budgets',
        CREATE: '/budgets',
        UPDATE: (id: number) => `/budgets/${id}`,
        DELETE: (id: number) => `/budgets/${id}`,
        ANALYZE: '/budgets/analyze',
    },
    DASHBOARD: {
        SUMMARY: '/dashboard/summary',
        CATEGORY_BREAKDOWN: '/dashboard/category-breakdown',
        MONTHLY_TREND: '/dashboard/monthly-trend',
    },
    INSIGHTS: {
        LIST: '/insights',
        GENERATE: '/insights/generate',
    },
};

export default API_PATHS;
