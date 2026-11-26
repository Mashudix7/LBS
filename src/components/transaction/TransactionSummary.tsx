'use client';
import { formatRupiah, formatWeight } from '@/lib/utils';

interface TransactionSummaryProps {
  totalWeight: number;
  totalAmount: number;
  itemCount: number;
}

export default function TransactionSummary({ totalWeight, totalAmount, itemCount }: TransactionSummaryProps) {
  if (totalAmount <= 0) return null;

  return (
    <div className="bg-green-50 rounded-xl border border-green-100 p-4 space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">Jumlah Jenis</span>
        <span className="font-medium text-gray-900">{itemCount} jenis</span>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">Total Berat</span>
        <span className="font-medium text-gray-900">{formatWeight(totalWeight)} kg</span>
      </div>
      <hr className="border-green-200" />
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-700">TOTAL PEMBELIAN</span>
        <span className="text-lg font-bold text-green-700">{formatRupiah(totalAmount)}</span>
      </div>
    </div>
  );
}
