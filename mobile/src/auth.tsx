import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { api, RegisterInput, setToken, User, USING_MOCK } from '@/api';

const KEY = USING_MOCK ? 'oquvai.token.mock' : 'oquvai.token';

interface AuthState {
  user: User | null;
  ready: boolean;
  login(username: string, password: string): Promise<void>;
  register(input: RegisterInput): Promise<void>;
  logout(): Promise<void>;
  refresh(): Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const t = await AsyncStorage.getItem(KEY);
        if (t) {
          setToken(t);
          setUser(await api.me());
        }
      } catch {
        setToken(null);
        await AsyncStorage.removeItem(KEY).catch(() => {});
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const accept = async (token: string, u: User) => {
    setToken(token);
    await AsyncStorage.setItem(KEY, token).catch(() => {});
    setUser(u);
  };

  const login = useCallback(async (username: string, password: string) => {
    const r = await api.login(username, password);
    await accept(r.token, r.user);
  }, []);
  const register = useCallback(async (input: RegisterInput) => {
    const r = await api.register(input);
    await accept(r.token, r.user);
  }, []);
  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    await AsyncStorage.removeItem(KEY).catch(() => {});
  }, []);
  const refresh = useCallback(async () => {
    setUser(await api.me());
  }, []);

  return <Ctx.Provider value={{ user, ready, login, register, logout, refresh }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth faqat AuthProvider ichida');
  return c;
}
