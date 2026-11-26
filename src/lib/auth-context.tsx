'use client';
import { createContext, useContext, ReactNode } from 'react';
import { Profile } from '@/types';

interface AuthContextType {
  user: { id: string; email: string } | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  isOwner: boolean;
}

const DEFAULT_USER = { id: 'lbs-owner', email: 'lapakbesisania@local' };
const DEFAULT_PROFILE: Profile = {
  id: 'lbs-owner',
  display_name: 'Lapak Besi Sania',
  role: 'owner',
  created_at: new Date().toISOString(),
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  async function signIn(): Promise<{ error?: string }> {
    return {};
  }

  async function signOut() {
    // Login dinonaktifkan — langsung masuk ke aplikasi
  }

  return (
    <AuthContext.Provider
      value={{
        user: DEFAULT_USER,
        profile: DEFAULT_PROFILE,
        loading: false,
        signIn,
        signOut,
        isOwner: true,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
