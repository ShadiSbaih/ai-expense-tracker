import { createContext } from 'react';
import type { User } from '../api/models.ts';
import type { LoginInput, RegisterInput } from '../api/models.ts';

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
