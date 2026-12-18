import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  demoLogin: (role: 'admin' | 'manager' | 'staff') => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('autostock_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('autostock_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const verifyUser = async () => {
      if (token) {
        try {
          const res = await authApi.getProfile();
          setUser(res.data);
          localStorage.setItem('autostock_user', JSON.stringify(res.data));
        } catch (err) {
          console.error("Session verification failed, logging out:", err);
          logout();
        }
      }
      setIsLoading(false);
    };
    verifyUser();
  }, [token]);

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('autostock_token', newToken);
    localStorage.setItem('autostock_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('autostock_token');
    localStorage.removeItem('autostock_user');
  };

  const demoLogin = async (role: 'admin' | 'manager' | 'staff') => {
    const credentials = {
      admin: { u: 'admin', p: 'admin123' },
      manager: { u: 'manager', p: 'manager123' },
      staff: { u: 'staff', p: 'staff123' },
    }[role];

    const form = new FormData();
    form.append('username', credentials.u);
    form.append('password', credentials.p);

    const res = await authApi.login(form);
    const { access_token, full_name, username } = res.data;
    const userData: User = {
      id: role === 'admin' ? 1 : role === 'manager' ? 2 : 3,
      username,
      email: `${role}@autostock.ai`,
      full_name,
      role,
      is_active: true,
      created_at: new Date().toISOString(),
    };
    login(access_token, userData);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, demoLogin, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
