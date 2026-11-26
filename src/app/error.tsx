'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 max-w-sm w-full text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
          <AlertTriangle size={28} />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-gray-900">Terjadi Gangguan</h2>
          <p className="text-sm text-gray-600">
            Halaman mengalami kendala sementara. Silakan muat ulang atau kembali ke transaksi.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Button variant="primary" fullWidth onClick={reset}>
            <RefreshCw size={16} className="mr-1.5" />
            Muat Ulang
          </Button>
          <Link href="/" className="w-full">
            <Button variant="outline" fullWidth>
              <Home size={16} className="mr-1.5" />
              Kembali ke Transaksi
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
