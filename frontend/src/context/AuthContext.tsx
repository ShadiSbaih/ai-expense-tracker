import { useEffect, useState, type ReactNode } from 'react';
import { authApi } from '../api/services.ts';
import type { LoginInput, RegisterInput, User } from '../api/models.ts';
import { AuthContext } from './auth-context.ts';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      return;
    }
    authApi.me()
      .then(setUser)
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const login = async (input: LoginInput) => {
    const result = await authApi.login(input);
    localStorage.setItem('token', result.token);
    setUser(result.user);
  };

  const register = async (input: RegisterInput) => {
    const result = await authApi.register(input);
    localStorage.setItem('token', result.token);
    setUser(result.user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
