process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@127.0.0.1:5432/expense_tracker_test';
process.env.JWT_SECRET ??= 'test-jwt-secret-key-with-at-least-thirty-two-characters';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:5173';
