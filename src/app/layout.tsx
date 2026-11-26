import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/lib/auth-context';
import './globals.css';

export const metadata: Metadata = {
  title: 'LAPAK BESI SANIA — Pembelian Barang',
  description: 'Aplikasi kasir pembelian barang rongsokan dan besi tua Lapak Besi Sania',
  manifest: '/manifest.json',
  themeColor: '#16a34a',
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'LBS Kasir',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <head>
        <link rel="icon" href="/icons/Logo.png" type="image/png" />
        <link rel="apple-touch-icon" href="/icons/Logo.png" />
      </head>
      <body className="antialiased bg-gray-50 text-gray-900">
        <AuthProvider>
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 3000,
              style: {
                fontSize: '14px',
                borderRadius: '10px',
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
