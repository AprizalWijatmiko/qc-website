'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  email: string;
  phone: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (token: string) => void;
  logout: () => void;
  checkAuth: () => Promise<boolean>;
  getToken: () => string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const checkAuth = async (): Promise<boolean> => {
    try {
      // Only run on client side
      if (typeof window === 'undefined') {
        setLoading(false);
        return false;
      }

      // Token is in cookies, just call the API
      const response = await fetch('/api/auth/me');

      if (response.ok) {
        const responseData = await response.json();
        setUser(responseData.user); // Extract user from response
        setLoading(false);
        return true;
      } else {
        setUser(null);
        setLoading(false);
        return false;
      }
    } catch (error) {
      console.error('Auth check error:', error);
      setUser(null);
      setLoading(false);
      return false;
    }
  };

  const login = (token: string) => {
    console.log('AuthContext login called with token length:', token?.length || 0);
    console.log('AuthContext login called with token preview:', token ? token.substring(0, 20) + '...' : 'No token');
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
      console.log('Token stored in localStorage');
    }
    checkAuth();
  };

  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
    setUser(null);
    router.push('/login');
  };

  const getToken = (): string | null => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      console.log('getToken called - localStorage token length:', token?.length || 0);
      console.log('getToken called - localStorage token preview:', token ? token.substring(0, 20) + '...' : 'No token');
      return token;
    }
    console.log('getToken called on server side');
    return null;
  };

  useEffect(() => {
    checkAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkAuth, getToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
