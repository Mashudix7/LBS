'use client';
import { Transaction } from '@/types';
import { formatRupiah, formatWeight, formatDate, formatTime } from '@/lib/utils';

interface ReceiptProps {
  transaction: Transaction;
  businessName?: string;
  footerLines?: [string, string, string];
}

export default function Receipt({
  transaction,
  businessName = 'LAPAK BESI SANIA',
  footerLines = [
    'Terima kasih telah bertransaksi di Lapak Besi Sania.',
    '',
    'Kami tunggu kedatangan Anda kembali.',
  ],
}: ReceiptProps) {
  const items = transaction.items || [];

  return (
    <div
      id="receipt-print-area"
      className="font-mono text-[11px] leading-snug w-[58mm] max-w-full mx-auto bg-white text-black p-2"
    >
      {/* Header */}
      <div className="text-center mb-2">
        <p className="font-bold text-sm tracking-tight">{businessName}</p>
        <p className="text-[11px] font-semibold">PEMBELIAN BARANG</p>
      </div>

      <p className="text-center text-[10px] select-none">{'-'.repeat(32)}</p>

      {/* Transaction metadata (no operator name on receipt) */}
      <div className="my-1.5 space-y-0.5 text-[10px]">
        <p>No. Transaksi: {transaction.transaction_number}</p>
        <p>Tanggal: {formatDate(transaction.transaction_date)}</p>
        <p>Jam: {formatTime(transaction.transaction_date)}</p>
      </div>

      <p className="text-center text-[10px] select-none">{'-'.repeat(32)}</p>

      {/* Items */}
      <div className="my-1.5 space-y-2">
        {items.map((item, idx) => (
          <div key={item.id || idx}>
            <p className="font-bold break-words">{item.material_name_snapshot}</p>
            <p className="text-[10px]">
              {formatWeight(item.weight)} kg x {formatRupiah(item.price_per_kg)}
            </p>
            <div className="flex justify-between text-[10px]">
              <span>Subtotal:</span>
              <span className="font-semibold">{formatRupiah(item.subtotal)}</span>
            </div>
            {idx < items.length - 1 && (
              <p className="text-center text-[10px] mt-1 select-none">{'- '.repeat(16)}</p>
            )}
          </div>
        ))}
      </div>

      <p className="text-center text-[10px] select-none">{'-'.repeat(32)}</p>

      {/* Totals */}
      <div className="my-1.5 space-y-0.5 text-[10px]">
        <div className="flex justify-between">
          <span>Jumlah Jenis:</span>
          <span>{transaction.total_items}</span>
        </div>
        <div className="flex justify-between">
          <span>Total Berat:</span>
          <span>{formatWeight(transaction.total_weight)} kg</span>
        </div>
        <div className="flex justify-between font-bold text-xs pt-1 border-t border-black border-dashed mt-1">
          <span>TOTAL PEMBELIAN:</span>
          <span>{formatRupiah(transaction.total_amount)}</span>
        </div>
      </div>

      <p className="text-center text-[10px] select-none">{'-'.repeat(32)}</p>

      {/* Footer */}
      <div className="text-center mt-2 space-y-0.5 text-[9px]">
        {footerLines.filter(Boolean).map((line, i) => (
          <p key={i}>&quot;{line}&quot;</p>
        ))}
      </div>
    </div>
  );
}
