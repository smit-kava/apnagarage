import { createContext, useContext, useState, type ReactNode } from 'react';
import { authApi } from '../../services/garageApi';
import type { AuthUserData } from '../../types';

interface AuthContextValue {
  user: AuthUserData | null;
  login: (garageId: number, mobile: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): AuthUserData | null {
  try {
    const token = localStorage.getItem('apna_token');
    if (!token || token === 'demo-session') {
      localStorage.removeItem('apna_token');
      localStorage.removeItem('apna_user');
      return null;
    }

    const parsed = JSON.parse(
      localStorage.getItem('apna_user') || 'null'
    ) as AuthUserData | null;

    if (!parsed || (parsed.role !== 'OWNER' && parsed.role !== 'STAFF')) {
      localStorage.removeItem('apna_token');
      localStorage.removeItem('apna_user');
      return null;
    }

    return parsed;
  } catch {
    localStorage.removeItem('apna_token');
    localStorage.removeItem('apna_user');
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUserData | null>(readStoredUser);

  async function login(garageId: number, mobile: string, password: string) {
    localStorage.removeItem('apna_token');
    localStorage.removeItem('apna_user');

    const result = await authApi.login({ garageId, mobile, password });

    if (result.user.role !== 'OWNER' && result.user.role !== 'STAFF') {
      throw new Error('Unsupported user role');
    }

    localStorage.setItem('apna_token', result.token);
    localStorage.setItem('apna_user', JSON.stringify(result.user));
    setUser(result.user);
  }

  function logout() {
    localStorage.removeItem('apna_token');
    localStorage.removeItem('apna_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is required');
  return value;
}
