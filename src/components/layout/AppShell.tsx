'use client';
import { ReactNode } from 'react';
import Header from './Header';
import BottomNav from './BottomNav';

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-2xl mx-auto px-4 py-4 pb-20 sm:pb-4">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
