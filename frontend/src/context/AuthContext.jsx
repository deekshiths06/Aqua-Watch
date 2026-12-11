import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authApi, TOKEN_KEY, USER_KEY } from '../api/client';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [initializing, setInitializing] = useState(Boolean(token));

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);

      if (!storedToken) {
        setInitializing(false);
        return;
      }

      try {
        const { data } = await authApi.me();
        if (!active) return;
        const freshUser = data.data.user;
        localStorage.setItem(USER_KEY, JSON.stringify(freshUser));
        setUser(freshUser);
        setToken(storedToken);
      } catch {
        if (!active) return;
        clearSession();
      } finally {
        if (active) setInitializing(false);
      }
    };

    verifySession();

    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(
    async (credentials) => {
      const { data } = await authApi.login(credentials);
      const { token: nextToken, user: nextUser } = data.data;
      persistSession(nextToken, nextUser);
      return nextUser;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const { data } = await authApi.register(payload);
      const { token: nextToken, user: nextUser } = data.data;
      persistSession(nextToken, nextUser);
      return nextUser;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Token is stateless; clearing locally is sufficient.
    }
    clearSession();
  }, [clearSession]);

  const updateProfile = useCallback(async (payload) => {
    const { data } = await authApi.updateProfile(payload);
    const nextUser = data.data.user;
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
    return nextUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      initializing,
      isAuthenticated: Boolean(user && token),
      isAdmin: user?.role === 'admin',
      isResident: user?.role === 'resident',
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, token, initializing, login, register, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
