'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Search, Calendar, Printer, ChevronRight, Receipt as ReceiptIcon } from 'lucide-react';
import { Transaction } from '@/types';
import { getTransactions, getAppSettings } from '@/services/database';
import { formatRupiah, formatWeight, formatDateShort, formatTime } from '@/lib/utils';
import { printerManager } from '@/services/printer';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ReceiptPreviewModal from '@/components/receipt/ReceiptPreviewModal';
import Receipt from '@/components/receipt/Receipt';
import toast from 'react-hot-toast';

export default function HistoryPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [businessName, setBusinessName] = useState('LAPAK BESI SANIA');
  const [footerLines, setFooterLines] = useState<[string, string, string]>([
    'Terima kasih telah bertransaksi di Lapak Besi Sania.',
    '',
    'Kami tunggu kedatangan Anda kembali.',
  ]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getTransactions({
        search: search.trim() || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        limit: 100,
      });
      setTransactions(data);
    } catch (err) {
      console.error('Load history error:', err);
      toast.error('Gagal memuat riwayat transaksi');
    } finally {
      setLoading(false);
    }
  }, [search, dateFrom, dateTo]);

  useEffect(() => {
    getAppSettings()
      .then((s) => {
        setBusinessName(s.business_name);
        setFooterLines([s.receipt_footer_1, '', s.receipt_footer_3]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadData]);

  async function handlePrint(tx: Transaction) {
    setSelectedTx(tx);
    setPrinting(true);
    try {
      await new Promise((r) => setTimeout(r, 150));
      const ok = await printerManager.getPrinter().printReceipt(tx, businessName);
      if (!ok) {
        toast.error('Printer belum berhasil mencetak');
      }
    } catch {
      toast.error('Printer belum berhasil mencetak');
    } finally {
      setPrinting(false);
    }
  }

  return (
    <div className="space-y-4">
      {selectedTx && (
        <div className="hidden print:block">
          <Receipt transaction={selectedTx} businessName={businessName} footerLines={footerLines} />
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">Riwayat Transaksi</h2>
        <span className="text-xs text-gray-500">{transactions.length} transaksi</span>
      </div>

      {/* Search & Date Filters */}
      <Card padding="sm" className="space-y-2.5">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari no. transaksi atau nama barang..."
            className="pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-medium text-gray-400 mb-0.5 flex items-center gap-1">
              <Calendar size={10} /> Dari Tanggal
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-gray-400 mb-0.5 flex items-center gap-1">
              <Calendar size={10} /> Sampai Tanggal
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        {(search || dateFrom || dateTo) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              setDateFrom('');
              setDateTo('');
            }}
          >
            Reset Filter
          </Button>
        )}
      </Card>

      {/* List */}
      {loading ? (
        <LoadingSpinner />
      ) : transactions.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ReceiptIcon size={40} />}
            title="Belum ada transaksi"
            description="Transaksi pembelian yang disimpan akan muncul di sini."
            action={
              <Link href="/">
                <Button variant="success" size="sm">
                  Buat Transaksi Baru
                </Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="space-y-2.5">
          {transactions.map((tx) => (
            <Card key={tx.id} padding="sm" className="hover:border-gray-200 transition-colors">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/history/${tx.id}`} className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-gray-900">
                      {tx.transaction_number}
                    </span>
                    {tx.status === 'voided' && (
                      <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-medium">
                        DIBATALKAN
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatDateShort(tx.transaction_date)} • {formatTime(tx.transaction_date)}
                  </p>
                  <p className="text-xs text-gray-600 mt-1 truncate">
                    {tx.items?.map((i) => i.material_name_snapshot).join(', ') || '-'}
                  </p>
                </Link>

                <div className="text-right shrink-0">
                  <p className="font-bold text-sm text-green-700">
                    {formatRupiah(tx.total_amount)}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {formatWeight(tx.total_weight)} kg • {tx.total_items} jenis
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-gray-50">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTx(tx);
                    setPreviewOpen(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <Printer size={14} />
                  Cetak Ulang
                </button>
                <Link
                  href={`/history/${tx.id}`}
                  className="inline-flex items-center gap-0.5 text-xs font-medium text-gray-500 hover:text-gray-700"
                >
                  Detail
                  <ChevronRight size={14} />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ReceiptPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        transaction={selectedTx}
        onPrint={() => selectedTx && handlePrint(selectedTx)}
        printing={printing}
        businessName={businessName}
        footerLines={footerLines}
      />
    </div>
  );
}
