import { createContext, useCallback, useEffect, useState } from 'react';
import {
  getMeRequest,
  loginRequest,
  logoutRequest,
} from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('blen_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('blen_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const res = await getMeRequest();
      const freshUser = res.data?.user || null;
      setUser(freshUser);
      if (freshUser) {
        localStorage.setItem('blen_user', JSON.stringify(freshUser));
      }
      return freshUser;
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        localStorage.removeItem('blen_token');
        localStorage.removeItem('blen_user');
        setUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const res = await loginRequest(credentials);
    const { token, user: loggedInUser } = res.data;
    localStorage.setItem('blen_token', token);
    localStorage.setItem('blen_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  };

  const logout = async () => {
    try {
      if (localStorage.getItem('blen_token')) {
        await logoutRequest();
      }
    } catch {
      // Ignore network errors on logout and clear local session
    } finally {
      localStorage.removeItem('blen_token');
      localStorage.removeItem('blen_user');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
