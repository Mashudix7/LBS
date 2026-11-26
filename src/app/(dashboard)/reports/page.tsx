'use client';
import { useState, useEffect, useCallback } from 'react';
import { BarChart3, Scale, ShoppingBag, Coins } from 'lucide-react';
import { ReportData } from '@/types';
import { getReportData } from '@/services/database';
import { formatRupiah, formatWeight } from '@/lib/utils';
import AuthGuard from '@/components/layout/AuthGuard';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';

type Preset = 'today' | 'month' | 'custom';

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMonthStartStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export default function ReportsPage() {
  const [preset, setPreset] = useState<Preset>('today');
  const [dateFrom, setDateFrom] = useState(getTodayStr());
  const [dateTo, setDateTo] = useState(getTodayStr());
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const [data] = await Promise.all([
        getReportData(dateFrom, dateTo),
        new Promise((r) => setTimeout(r, 280)),
      ]);
      setReport(data);
    } catch (err) {
      console.error('Report error:', err);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  function selectPreset(p: Preset) {
    setPreset(p);
    const today = getTodayStr();
    if (p === 'today') {
      setDateFrom(today);
      setDateTo(today);
    } else if (p === 'month') {
      setDateFrom(getMonthStartStr());
      setDateTo(today);
    }
  }

  return (
    <AuthGuard requireOwner>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Laporan Pembelian</h2>
        </div>

        {/* Preset Tabs */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => selectPreset('today')}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
              preset === 'today'
                ? 'bg-gradient-to-b from-sky-500 via-blue-600 to-blue-800 text-white border-transparent shadow-sm'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={() => selectPreset('month')}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
              preset === 'month'
                ? 'bg-gradient-to-b from-sky-500 via-blue-600 to-blue-800 text-white border-transparent shadow-sm'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            Bulan Ini
          </button>
          <button
            type="button"
            onClick={() => selectPreset('custom')}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all ${
              preset === 'custom'
                ? 'bg-gradient-to-b from-sky-500 via-blue-600 to-blue-800 text-white border-transparent shadow-sm'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            Pilih Tanggal
          </button>
        </div>

        {preset === 'custom' && (
          <Card padding="sm" className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-gray-400 mb-0.5">Dari</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-medium text-gray-400 mb-0.5">Sampai</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-2.5 py-2 text-xs"
              />
            </div>
          </Card>
        )}

        {loading ? (
          <LoadingSpinner />
        ) : !report || report.total_transactions === 0 ? (
          <Card>
            <EmptyState
              icon={<BarChart3 size={40} />}
              title="Belum ada data pada periode ini"
              description="Transaksi yang berhasil disimpan akan dirangkum di sini."
            />
          </Card>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Card className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 text-green-700 flex items-center justify-center shrink-0">
                  <Coins size={20} />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Total Pembelian</p>
                  <p className="text-base font-bold text-gray-900">
                    {formatRupiah(report.total_amount)}
                  </p>
                </div>
              </Card>

              <Card className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <Scale size={20} />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Total Berat</p>
                  <p className="text-base font-bold text-gray-900">
                    {formatWeight(report.total_weight)} kg
                  </p>
                </div>
              </Card>

              <Card className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                  <ShoppingBag size={20} />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Jumlah Transaksi</p>
                  <p className="text-base font-bold text-gray-900">
                    {report.total_transactions} transaksi
                  </p>
                </div>
              </Card>
            </div>

            {/* Breakdown by material */}
            <Card padding="none">
              <div className="px-4 py-3 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-900">Rincian Per Barang</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {report.material_breakdown.map((item) => (
                  <div
                    key={item.material_name}
                    className="px-4 py-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-medium text-sm text-gray-900">{item.material_name}</p>
                      <p className="text-xs text-gray-500">
                        {formatWeight(item.total_weight)} kg • {item.transaction_count}x transaksi
                      </p>
                    </div>
                    <p className="font-semibold text-sm text-green-700">
                      {formatRupiah(item.total_amount)}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}
      </div>
    </AuthGuard>
  );
}
