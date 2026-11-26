'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Package, Printer, Users, Store, Download, Upload } from 'lucide-react';
import { getAppSettings, saveAppSettings } from '@/services/database';
import { exportDemoBackup, importDemoBackup } from '@/lib/demo-data';
import { isDemoMode } from '@/lib/utils';
import { AppSettings } from '@/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const [identityOpen, setIdentityOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    business_name: 'LAPAK BESI SANIA',
    receipt_footer_1: 'Terima kasih telah bertransaksi di Lapak Besi Sania.',
    receipt_footer_2: '',
    receipt_footer_3: 'Kami tunggu kedatangan Anda kembali.',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAppSettings().then(setSettings).catch(() => {});
  }, []);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings.business_name.trim()) {
      toast.error('Nama usaha tidak boleh kosong');
      return;
    }
    setSaving(true);
    try {
      await saveAppSettings({ ...settings, receipt_footer_2: '' });
      toast.success('Identitas usaha disimpan');
      setIdentityOpen(false);
    } catch {
      toast.error('Gagal menyimpan pengaturan');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-900">Pengaturan</h2>

      {/* 4 Kotak Besar Pengaturan */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/settings/printer"
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col items-center justify-center text-center gap-2.5 hover:border-blue-400 active:scale-[0.98] transition-all min-h-[140px]"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-sky-500 via-blue-600 to-blue-800 text-white flex items-center justify-center shadow-sm">
            <Printer size={28} />
          </div>
          <div>
            <p className="text-base font-bold text-gray-900">Printer</p>
            <p className="text-xs text-gray-500 mt-0.5">Struk 58mm</p>
          </div>
        </Link>

        <Link
          href="/settings/materials"
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col items-center justify-center text-center gap-2.5 hover:border-blue-400 active:scale-[0.98] transition-all min-h-[140px]"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-700 text-white flex items-center justify-center shadow-sm">
            <Package size={28} />
          </div>
          <div>
            <p className="text-base font-bold text-gray-900">Kelola Barang</p>
            <p className="text-xs text-gray-500 mt-0.5">Daftar &amp; Harga</p>
          </div>
        </Link>

        <Link
          href="/settings/users"
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col items-center justify-center text-center gap-2.5 hover:border-blue-400 active:scale-[0.98] transition-all min-h-[140px]"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-sm">
            <Users size={28} />
          </div>
          <div>
            <p className="text-base font-bold text-gray-900">Akses</p>
            <p className="text-xs text-gray-500 mt-0.5">Akun Keluarga</p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setIdentityOpen(true)}
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col items-center justify-center text-center gap-2.5 hover:border-blue-400 active:scale-[0.98] transition-all min-h-[140px]"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-600 to-slate-800 text-white flex items-center justify-center shadow-sm">
            <Store size={28} />
          </div>
          <div>
            <p className="text-base font-bold text-gray-900">Identitas</p>
            <p className="text-xs text-gray-500 mt-0.5">Nama &amp; Struk</p>
          </div>
        </button>
      </div>

      {/* Cadangkan & Pulihkan Data Lokal (saat mode lokal) */}
      {isDemoMode() && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-2.5">
          <p className="text-sm font-bold text-gray-900">Cadangkan Data Perangkat</p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const json = exportDemoBackup();
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `backup-lbs-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                toast.success('Backup data diunduh');
              }}
            >
              <Download size={15} className="mr-1.5" />
              Cadangkan
            </Button>
            <label className="inline-flex items-center justify-center font-medium rounded-lg border-2 border-gray-300 text-gray-800 bg-white hover:bg-gray-50 px-3.5 py-2 text-sm min-h-[38px] cursor-pointer">
              <Upload size={15} className="mr-1.5" />
              Pulihkan
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const ok = importDemoBackup(String(reader.result || ''));
                    if (ok) {
                      toast.success('Data berhasil dipulihkan');
                    } else {
                      toast.error('File backup tidak valid');
                    }
                  };
                  reader.readAsText(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      )}

      {/* Modal Identitas Usaha & Struk (2 pesan struk saja) */}
      <Modal
        open={identityOpen}
        onClose={() => setIdentityOpen(false)}
        title="Identitas Usaha & Struk"
        size="md"
      >
        <form onSubmit={handleSaveSettings} className="space-y-3">
          <Input
            label="Nama Usaha"
            value={settings.business_name}
            onChange={(e) => setSettings({ ...settings, business_name: e.target.value })}
            placeholder="LAPAK BESI SANIA"
          />
          <Input
            label="Pesan Struk 1"
            value={settings.receipt_footer_1}
            onChange={(e) => setSettings({ ...settings, receipt_footer_1: e.target.value })}
          />
          <Input
            label="Pesan Struk 2"
            value={settings.receipt_footer_3}
            onChange={(e) => setSettings({ ...settings, receipt_footer_3: e.target.value })}
          />
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              fullWidth
              onClick={() => setIdentityOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" fullWidth loading={saving}>
              Simpan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
