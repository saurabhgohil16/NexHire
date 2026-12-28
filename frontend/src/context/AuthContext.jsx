import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axiosInstance, { setUnauthorizedHandler } from '../api/axiosInstance';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user') || sessionStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(
    () => localStorage.getItem('token') || sessionStorage.getItem('token')
  );
  const [loading, setLoading] = useState(true);
  const verifiedTokenRef = useRef(null);

  const logout = useCallback(() => {
    verifiedTokenRef.current = null;
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
  }, []);

  const login = useCallback((userData, jwtToken, rememberMe = true) => {
    verifiedTokenRef.current = jwtToken;
    setUser(userData);
    setToken(jwtToken);

    const primary = rememberMe ? localStorage : sessionStorage;
    const secondary = rememberMe ? sessionStorage : localStorage;

    secondary.removeItem('token');
    secondary.removeItem('user');
    primary.setItem('token', jwtToken);
    primary.setItem('user', JSON.stringify(userData));
  }, []);

  // Register centralized 401 handler once
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Verify token & user profile once per token on app load (avoids duplicate calls)
  useEffect(() => {
    const verifyUser = async () => {
      const savedLocal = localStorage.getItem('token');
      const savedSession = sessionStorage.getItem('token');
      const savedToken = savedLocal || savedSession;
      const targetStorage = savedLocal ? localStorage : sessionStorage;

      if (!savedToken) {
        setLoading(false);
        return;
      }

      if (verifiedTokenRef.current === savedToken) {
        setLoading(false);
        return;
      }

      verifiedTokenRef.current = savedToken;

      try {
        const res = await axiosInstance.get('/auth/me');
        setUser(res.data);
        targetStorage.setItem('user', JSON.stringify(res.data));
      } catch (err) {
        const status = err?.response?.status;
        // Clear auth state on 401/403; keep state intact on transient network outage
        if (status === 401 || status === 403) {
          logout();
        }
      } finally {
        setLoading(false);
      }
    };

    verifyUser();
  }, [logout]);

  const isAuthenticated = Boolean(token && user);

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated, login, logout, loading }}>
      {!loading ? children : null}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
