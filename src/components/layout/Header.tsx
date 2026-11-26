'use client';
import { useState } from 'react';
import { History, Settings, Menu, X, Scale, BarChart3 } from 'lucide-react';
import Link from 'next/link';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 active:opacity-80">
            <img
              src="/icons/Logo.png"
              alt="Logo Lapak Besi Sania"
              className="w-10 h-10 object-contain rounded-lg shrink-0"
            />
            <div>
              <h1 className="text-base font-extrabold tracking-tight bg-gradient-to-b from-sky-500 via-blue-600 to-blue-800 bg-clip-text text-transparent leading-none">
                LAPAK BESI SANIA
              </h1>
              <p className="text-xs text-gray-500 leading-none mt-1">Pembelian Barang</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-2.5 rounded-xl hover:bg-gray-100 text-gray-700 transition-colors"
            aria-label="Menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {/* Mobile menu overlay */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setMenuOpen(false)}>
          <div
            className="absolute right-0 top-0 h-full w-64 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-bold text-gray-900">Menu</h2>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="p-2 space-y-1">
              <Link
                href="/"
                className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-blue-50 text-gray-800 text-sm font-medium"
                onClick={() => setMenuOpen(false)}
              >
                <Scale size={18} className="text-blue-600" />
                Transaksi Baru
              </Link>
              <Link
                href="/history"
                className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-blue-50 text-gray-800 text-sm font-medium"
                onClick={() => setMenuOpen(false)}
              >
                <History size={18} className="text-blue-600" />
                Riwayat Transaksi
              </Link>
              <Link
                href="/reports"
                className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-blue-50 text-gray-800 text-sm font-medium"
                onClick={() => setMenuOpen(false)}
              >
                <BarChart3 size={18} className="text-blue-600" />
                Laporan
              </Link>
              <Link
                href="/settings"
                className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-blue-50 text-gray-800 text-sm font-medium"
                onClick={() => setMenuOpen(false)}
              >
                <Settings size={18} className="text-blue-600" />
                Pengaturan
              </Link>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
