import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from './api';
import { useNavigate } from 'react-router-dom';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone: string | null;
  isActive: boolean;
  createdAt: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { name: string; email: string; password: string; confirmPassword: string }) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: true });
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    try {
      const data: any = await api.get('/auth/me');
      setState({ user: data.user, loading: false });
    } catch {
      setState({ user: null, loading: false });
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const data: any = await api.post('/auth/login', { email, password });
    const user = data.user as User;
    setState({ user, loading: false });
    return user;
  }, []);

  const register = useCallback(async (data: { name: string; email: string; password: string; confirmPassword: string }) => {
    const result: any = await api.post('/auth/register', data);
    const user = result.user as User;
    setState({ user, loading: false });
    return user;
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    setState({ user: null, loading: false });
    navigate('/');
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}
