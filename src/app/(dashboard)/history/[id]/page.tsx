'use client';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Printer, Ban } from 'lucide-react';
import { Transaction } from '@/types';
import { getTransactionById, voidTransaction, getAppSettings } from '@/services/database';
import { useAuth } from '@/lib/auth-context';
import { formatRupiah, formatWeight, formatDate, formatTime } from '@/lib/utils';
import { printerManager } from '@/services/printer';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ReceiptPreviewModal from '@/components/receipt/ReceiptPreviewModal';
import Receipt from '@/components/receipt/Receipt';
import toast from 'react-hot-toast';

export default function TransactionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isOwner } = useAuth();
  const txId = params.id as string;

  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [voidOpen, setVoidOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [voiding, setVoiding] = useState(false);
  const [businessName, setBusinessName] = useState('LAPAK BESI SANIA');
  const [footerLines, setFooterLines] = useState<[string, string, string]>([
    'Terima kasih telah bertransaksi di Lapak Besi Sania.',
    '',
    'Kami tunggu kedatangan Anda kembali.',
  ]);

  const loadTransaction = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getTransactionById(txId);
      setTransaction(data);
    } catch {
      toast.error('Gagal memuat detail transaksi');
    } finally {
      setLoading(false);
    }
  }, [txId]);

  useEffect(() => {
    loadTransaction();
    getAppSettings()
      .then((s) => {
        setBusinessName(s.business_name);
        setFooterLines([s.receipt_footer_1, '', s.receipt_footer_3]);
      })
      .catch(() => {});
  }, [loadTransaction]);

  async function handlePrint() {
    if (!transaction) return;
    setPrinting(true);
    try {
      await new Promise((r) => setTimeout(r, 150));
      const ok = await printerManager.getPrinter().printReceipt(transaction, businessName);
      if (!ok) toast.error('Printer belum berhasil mencetak');
    } catch {
      toast.error('Printer belum berhasil mencetak');
    } finally {
      setPrinting(false);
    }
  }

  async function handleVoid() {
    if (!transaction) return;
    if (!voidReason.trim()) {
      toast.error('Alasan pembatalan harus diisi');
      return;
    }
    setVoiding(true);
    try {
      const updated = await voidTransaction(transaction.id!, voidReason.trim());
      if (updated) {
        setTransaction(updated);
        toast.success('Transaksi dibatalkan');
        setVoidOpen(false);
      }
    } catch {
      toast.error('Gagal membatalkan transaksi');
    } finally {
      setVoiding(false);
    }
  }

  if (loading) return <LoadingSpinner />;

  if (!transaction) {
    return (
      <Card className="text-center space-y-3">
        <p className="text-sm text-gray-600">Transaksi tidak ditemukan.</p>
        <Button variant="outline" size="sm" onClick={() => router.push('/history')}>
          Kembali ke Riwayat
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="hidden print:block">
        <Receipt transaction={transaction} businessName={businessName} footerLines={footerLines} />
      </div>

      <div className="flex items-center justify-between">
        <Link
          href="/history"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={18} />
          Kembali
        </Link>
        {transaction.status === 'voided' && (
          <span className="text-xs bg-red-100 text-red-700 px-2.5 py-1 rounded-full font-semibold">
            DIBATALKAN
          </span>
        )}
      </div>

      <Card className="space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-gray-400">No. Transaksi</p>
            <h2 className="text-base font-bold text-gray-900">{transaction.transaction_number}</h2>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">Tanggal & Jam</p>
            <p className="text-sm font-medium text-gray-700">
              {formatDate(transaction.transaction_date)}
            </p>
            <p className="text-xs text-gray-500">{formatTime(transaction.transaction_date)}</p>
          </div>
        </div>

        {transaction.status === 'voided' && transaction.void_reason && (
          <div className="bg-red-50 border border-red-100 rounded-lg p-2.5 text-xs text-red-700">
            <strong>Alasan Pembatalan:</strong> {transaction.void_reason}
          </div>
        )}
      </Card>

      {/* Items */}
      <Card padding="none">
        <div className="px-4 py-2.5 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900">Daftar Barang</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {transaction.items?.map((item, idx) => (
            <div key={item.id || idx} className="px-4 py-3 flex items-center justify-between">
              <div>
                <p className="font-medium text-sm text-gray-900">{item.material_name_snapshot}</p>
                <p className="text-xs text-gray-500">
                  {formatWeight(item.weight)} kg × {formatRupiah(item.price_per_kg)}
                </p>
              </div>
              <p className="font-semibold text-sm text-gray-900">{formatRupiah(item.subtotal)}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Totals */}
      <Card className="bg-green-50 border-green-100 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Jumlah Jenis</span>
          <span className="font-medium">{transaction.total_items} jenis</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Total Berat</span>
          <span className="font-medium">{formatWeight(transaction.total_weight)} kg</span>
        </div>
        <hr className="border-green-200" />
        <div className="flex justify-between items-center">
          <span className="font-semibold text-gray-800">TOTAL PEMBELIAN</span>
          <span className="text-lg font-bold text-green-700">
            {formatRupiah(transaction.total_amount)}
          </span>
        </div>
      </Card>

      {/* Actions */}
      <div className="flex gap-2">
        <Button variant="primary" fullWidth onClick={() => setPreviewOpen(true)}>
          <Printer size={16} className="mr-1.5" />
          Cetak Ulang Struk
        </Button>
        {isOwner && transaction.status === 'completed' && (
          <Button variant="outline" onClick={() => setVoidOpen(true)} className="text-red-600 border-red-200 hover:bg-red-50">
            <Ban size={16} className="mr-1.5" />
            Batalkan
          </Button>
        )}
      </div>

      {/* Void Confirmation Modal */}
      <Modal open={voidOpen} onClose={() => setVoidOpen(false)} title="Batalkan Transaksi" size="sm">
        <div className="space-y-3">
          <p className="text-xs text-gray-600">
            Transaksi yang dibatalkan tetap tersimpan di riwayat untuk catatan audit dan tidak dihitung dalam laporan.
          </p>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Alasan Pembatalan
            </label>
            <input
              type="text"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="Contoh: Salah input berat"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" fullWidth onClick={() => setVoidOpen(false)}>
              Tutup
            </Button>
            <Button variant="danger" fullWidth loading={voiding} onClick={handleVoid}>
              Batalkan Transaksi
            </Button>
          </div>
        </div>
      </Modal>

      <ReceiptPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        transaction={transaction}
        onPrint={handlePrint}
        printing={printing}
        businessName={businessName}
        footerLines={footerLines}
      />
    </div>
  );
}
