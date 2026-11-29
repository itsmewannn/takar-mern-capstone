import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

const readCachedUser = () => {
  try {
    const raw = localStorage.getItem('takar_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(() => readCachedUser());
  const [loading, setLoading] = useState(true);

  const setUser = useCallback((updater) => {
    setUserState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next) {
        localStorage.setItem('takar_user', JSON.stringify(next));
      } else {
        localStorage.removeItem('takar_user');
      }
      return next;
    });
  }, []);

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem('takar_token');
    if (!token) {
      localStorage.removeItem('takar_user');
      setUserState(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch {
      localStorage.removeItem('takar_token');
      localStorage.removeItem('takar_user');
      setUserState(null);
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = (token, userData) => {
    localStorage.setItem('takar_token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('takar_token');
    localStorage.removeItem('takar_user');
    setUserState(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, logout, fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
