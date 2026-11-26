'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bluetooth, Printer, CheckCircle2, XCircle, Info } from 'lucide-react';
import { printerManager } from '@/services/printer';
import { Transaction } from '@/types';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Receipt from '@/components/receipt/Receipt';
import toast from 'react-hot-toast';

const SAMPLE_TX: Transaction = {
  transaction_number: 'PB-TEST-001',
  transaction_date: new Date().toISOString(),
  total_weight: 12.5,
  total_amount: 62500,
  total_items: 1,
  status: 'completed',
  items: [
    {
      material_id: null,
      material_name_snapshot: 'Besi Tua (Tes Cetak)',
      weight: 12.5,
      price_per_kg: 5000,
      subtotal: 62500,
    },
  ],
};

export default function PrinterSettingsPage() {
  const [printerType, setPrinterType] = useState<'browser' | 'bluetooth'>(
    (printerManager.getPrinterType() as 'browser' | 'bluetooth') || 'browser'
  );
  const [status, setStatus] = useState(printerManager.getStatus());
  const [connecting, setConnecting] = useState(false);
  const [printing, setPrinting] = useState(false);

  function handleSelectType(type: 'browser' | 'bluetooth') {
    setPrinterType(type);
    printerManager.setPrinterType(type);
    setStatus(printerManager.getStatus());
  }

  async function handleConnect() {
    setConnecting(true);
    try {
      const ok = await printerManager.getPrinter().connect();
      setStatus(printerManager.getStatus());
      if (ok) {
        toast.success('Printer terhubung');
      } else {
        toast.error('Tidak dapat menghubungkan printer Bluetooth di browser ini.');
      }
    } catch {
      toast.error('Gagal menghubungkan printer');
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    await printerManager.getPrinter().disconnect();
    setStatus(printerManager.getStatus());
    toast.success('Koneksi printer diputus');
  }

  async function handleTestPrint() {
    setPrinting(true);
    try {
      await new Promise((r) => setTimeout(r, 150));
      const ok = await printerManager.getPrinter().printReceipt(SAMPLE_TX, 'LAPAK BESI SANIA');
      if (!ok) {
        toast.error('Tes cetak gagal. Pastikan printer siap.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Tes cetak gagal';
      toast.error(msg);
    } finally {
      setPrinting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="hidden print:block">
        <Receipt transaction={SAMPLE_TX} />
      </div>

      <div className="flex items-center gap-2">
        <Link href="/settings" className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600">
          <ArrowLeft size={20} />
        </Link>
        <h2 className="text-lg font-bold text-gray-900">Pengaturan Printer</h2>
      </div>

      {/* Mode selection */}
      <Card className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-900">Metode Cetak Struk (58mm)</h3>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleSelectType('browser')}
            className={`p-3 rounded-xl border text-left transition-colors ${
              printerType === 'browser'
                ? 'border-green-600 bg-green-50'
                : 'border-gray-200 hover:bg-gray-50'
            }`}
          >
            <Printer size={20} className={printerType === 'browser' ? 'text-green-600' : 'text-gray-500'} />
            <p className="text-sm font-semibold text-gray-900 mt-1.5">Browser Print</p>
            <p className="text-[11px] text-gray-500">Layout 58mm via dialog cetak</p>
          </button>

          <button
            type="button"
            onClick={() => handleSelectType('bluetooth')}
            className={`p-3 rounded-xl border text-left transition-colors ${
              printerType === 'bluetooth'
                ? 'border-blue-600 bg-blue-50'
                : 'border-gray-200 hover:bg-gray-50'
            }`}
          >
            <Bluetooth size={20} className={printerType === 'bluetooth' ? 'text-blue-600' : 'text-gray-500'} />
            <p className="text-sm font-semibold text-gray-900 mt-1.5">Bluetooth ESC/POS</p>
            <p className="text-[11px] text-gray-500">POS-58 / Android Native</p>
          </button>
        </div>
      </Card>

      {/* Connection Status */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Status Koneksi</span>
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
              status.connected
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            {status.connected ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
            {status.connected ? `Terhubung (${status.deviceName || status.type})` : 'Belum Terhubung'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {printerType === 'bluetooth' && !status.connected && (
            <Button variant="primary" size="sm" onClick={handleConnect} loading={connecting}>
              <Bluetooth size={15} className="mr-1.5" />
              Hubungkan Printer
            </Button>
          )}
          {printerType === 'bluetooth' && status.connected && (
            <Button variant="outline" size="sm" onClick={handleDisconnect}>
              Putuskan Koneksi
            </Button>
          )}
          <Button variant="success" size="sm" onClick={handleTestPrint} loading={printing}>
            <Printer size={15} className="mr-1.5" />
            Tes Cetak Struk
          </Button>
        </div>
      </Card>

      {/* Technical note */}
      <Card className="bg-blue-50 border-blue-100">
        <div className="flex items-start gap-2.5 text-xs text-blue-900">
          <Info size={16} className="text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Catatan Printer Thermal Bluetooth (POS-58)</p>
            <p>
              Browser web standar memiliki keterbatasan akses Bluetooth Serial (SPP) untuk printer thermal ESC/POS. Mode <strong>Browser Print</strong> tersedia sebagai fallback dengan ukuran kertas 58mm. Untuk cetak langsung 1-klik ke printer Bluetooth POS-58 di Android, gunakan aplikasi Android (Capacitor + plugin Bluetooth ESC/POS) sesuai panduan di README.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
