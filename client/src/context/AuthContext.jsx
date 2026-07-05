import { createContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const setTokens = useCallback((token) => {
    setAccessToken(token);
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete api.defaults.headers.common['Authorization'];
    }
  }, []);

  const handleAuthExpired = useCallback(() => {
    setTokens(null);
    setUser(null);
  }, [setTokens]);

  useEffect(() => {
    window.addEventListener('auth:expired', handleAuthExpired);
    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, [handleAuthExpired]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    setTokens(data.data.accessToken);
    setUser(data.data.user);
    return data;
  }, [setTokens]);

  const register = useCallback(async (userData) => {
    const { data } = await api.post('/api/auth/register', userData);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout');
    } catch (e) { /* ignore */ }
    setTokens(null);
    setUser(null);
  }, [setTokens]);

  const refreshAccessToken = useCallback(async () => {
    try {
      const { data } = await api.post('/api/auth/refresh-token');
      setTokens(data.data.accessToken);
      setUser(data.data.user);
      return data.data.accessToken;
    } catch (error) {
      setTokens(null);
      setUser(null);
      throw error;
    }
  }, [setTokens]);

  useEffect(() => {
    const tryRefresh = async () => {
      try {
        await refreshAccessToken();
      } catch (e) {
        // Not logged in, that's fine
      } finally {
        setLoading(false);
      }
    };
    tryRefresh();
  }, []);

  return (
    <AuthContext.Provider value={{
      user, accessToken, loading, login, register, logout, refreshAccessToken, setUser
    }}>
      {children}
    </AuthContext.Provider>
  );
};
