import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { withRetry, isNetworkError } from '@/lib/networkUtils';
import { User as SupabaseUser, Session } from '@supabase/supabase-js';

interface User {
  id: string;
  username: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateUsername: (newUsername: string) => Promise<void>;
  updateEmail: (newEmail: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

const mapSupabaseUser = (supabaseUser: SupabaseUser | null): User | null => {
  if (!supabaseUser) return null;
  return {
    id: supabaseUser.id,
    username: supabaseUser.user_metadata?.username || supabaseUser.email?.split('@')[0] || 'مستخدم',
    email: supabaseUser.email || '',
  };
};

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    
    // Get initial session using global withRetry utility
    const initAuth = async () => {
      try {
        const { data: { session }, error } = await withRetry(
          () => supabase.auth.getSession(),
          { maxRetries: 5, baseDelay: 2000, timeout: 60000 }
        );
        
        if (error) throw error;
        
        if (isMounted) {
          setSession(session);
          setUser(mapSupabaseUser(session?.user ?? null));
        }
      } catch (error) {
        console.warn('Auth init failed after retries:', error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();

    // Listen for auth changes with error handling
    let subscription: { unsubscribe: () => void } | null = null;
    
    try {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (isMounted) {
          setSession(session);
          setUser(mapSupabaseUser(session?.user ?? null));
          setIsLoading(false);
        }
      });
      subscription = data.subscription;
    } catch (error) {
      console.warn('Failed to setup auth listener:', error);
    }

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const result = await withRetry(
        () => supabase.auth.signInWithPassword({ email, password }),
        { maxRetries: 5, baseDelay: 2000, timeout: 60000 }
      );
      
      if (result.error) {
        if (result.error.message === 'Invalid login credentials') {
          throw new Error('بيانات تسجيل الدخول غير صحيحة');
        }
        throw new Error(result.error.message);
      }
    } catch (error: any) {
      if (isNetworkError(error)) {
        throw new Error('مشكلة في الاتصال بالخادم. يرجى المحاولة مرة أخرى.');
      }
      throw error;
    }
  };

  const register = async (username: string, email: string, password: string) => {
    try {
      const result = await withRetry(
        () => supabase.auth.signUp({
          email,
          password,
          options: {
            data: { username },
          },
        }),
        { maxRetries: 5, baseDelay: 2000, timeout: 60000 }
      );
      
      if (result.error) {
        if (result.error.message.includes('already registered')) {
          throw new Error('هذا البريد الإلكتروني مسجل مسبقاً');
        }
        if (result.error.message.includes('Database error')) {
          throw new Error('خطأ في الخادم. يرجى المحاولة مرة أخرى بعد قليل.');
        }
        throw new Error(result.error.message);
      }
    } catch (error: any) {
      if (isNetworkError(error)) {
        throw new Error('مشكلة في الاتصال بالخادم. يرجى المحاولة مرة أخرى.');
      }
      throw error;
    }
  };

  const logout = async () => {
    try {
      const { error } = await withRetry(
        () => supabase.auth.signOut(),
        { maxRetries: 3, baseDelay: 1000 }
      );
      if (error) throw new Error(error.message);
    } catch (error: any) {
      if (isNetworkError(error)) {
        // Clear local session anyway on network error
        setUser(null);
        setSession(null);
        return;
      }
      throw error;
    }
  };

  const resetPassword = async (email: string) => {
    try {
      const { error } = await withRetry(
        () => supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        }),
        { maxRetries: 3, baseDelay: 1000 }
      );
      if (error) throw new Error(error.message);
    } catch (error: any) {
      if (isNetworkError(error)) {
        throw new Error('مشكلة في الاتصال. يرجى المحاولة لاحقاً.');
      }
      throw error;
    }
  };

  const updateUsername = async (newUsername: string) => {
    try {
      const { error } = await withRetry(
        () => supabase.auth.updateUser({ data: { username: newUsername } }),
        { maxRetries: 3, baseDelay: 1000 }
      );
      if (error) throw new Error(error.message);
      if (user) setUser({ ...user, username: newUsername });
    } catch (error: any) {
      if (isNetworkError(error)) {
        throw new Error('مشكلة في الاتصال. يرجى المحاولة لاحقاً.');
      }
      throw error;
    }
  };

  const updateEmail = async (newEmail: string) => {
    try {
      const { error } = await withRetry(
        () => supabase.auth.updateUser({ email: newEmail }),
        { maxRetries: 3, baseDelay: 1000 }
      );
      if (error) throw new Error(error.message);
    } catch (error: any) {
      if (isNetworkError(error)) {
        throw new Error('مشكلة في الاتصال. يرجى المحاولة لاحقاً.');
      }
      throw error;
    }
  };

  const updatePassword = async (newPassword: string) => {
    try {
      const { error } = await withRetry(
        () => supabase.auth.updateUser({ password: newPassword }),
        { maxRetries: 3, baseDelay: 1000 }
      );
      if (error) throw new Error(error.message);
    } catch (error: any) {
      if (isNetworkError(error)) {
        throw new Error('مشكلة في الاتصال. يرجى المحاولة لاحقاً.');
      }
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    session,
    isLoading,
    login,
    register,
    logout,
    resetPassword,
    updateUsername,
    updateEmail,
    updatePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
