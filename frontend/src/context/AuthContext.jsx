import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('campus_reloop_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('campus_reloop_token')));

  const refreshProfile = async () => {
    const token = localStorage.getItem('campus_reloop_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await api.me();
      setUser(profile);
      localStorage.setItem('campus_reloop_user', JSON.stringify(profile));
    } catch {
      localStorage.removeItem('campus_reloop_token');
      localStorage.removeItem('campus_reloop_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const saveSession = (authResponse) => {
    localStorage.setItem('campus_reloop_token', authResponse.token);
    localStorage.setItem('campus_reloop_user', JSON.stringify(authResponse.user));
    setUser(authResponse.user);
  };

  const updateUserProfile = (userDto) => {
    if (!userDto) return;
    localStorage.setItem('campus_reloop_user', JSON.stringify(userDto));
    setUser(userDto);
  };

  const logout = () => {
    localStorage.removeItem('campus_reloop_token');
    localStorage.removeItem('campus_reloop_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, saveSession, updateUserProfile, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
