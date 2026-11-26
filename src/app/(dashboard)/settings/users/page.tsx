'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield, User } from 'lucide-react';
import { Profile } from '@/types';
import { getProfiles, updateProfileRole } from '@/services/database';
import { isDemoMode } from '@/lib/utils';
import AuthGuard from '@/components/layout/AuthGuard';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

export default function UsersSettingsPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getProfiles();
      setProfiles(data);
    } catch {
      toast.error('Gagal memuat daftar pengguna');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  async function handleRoleChange(id: string, newRole: 'owner' | 'family') {
    if (isDemoMode()) {
      toast('Perubahan peran hanya aktif saat terhubung ke Supabase');
      return;
    }
    try {
      await updateProfileRole(id, newRole);
      toast.success('Peran pengguna diperbarui');
      await loadProfiles();
    } catch {
      toast.error('Gagal memperbarui peran');
    }
  }

  return (
    <AuthGuard requireOwner>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Link href="/settings" className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600">
            <ArrowLeft size={20} />
          </Link>
          <h2 className="text-lg font-bold text-gray-900">Akses Anggota Keluarga</h2>
        </div>

        <Card className="bg-blue-50 border-blue-100 text-xs text-blue-900 space-y-1">
          <p className="font-semibold">Cara Menambah Anggota Keluarga:</p>
          <p>
            Buat akun pengguna baru di dashboard <strong>Supabase Authentication &rarr; Users</strong>. Setelah akun dibuat, pengguna otomatis muncul di daftar ini sebagai <strong>Anggota (family)</strong>.
          </p>
        </Card>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <Card padding="none" className="divide-y divide-gray-100">
            {profiles.map((p) => (
              <div key={p.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 shrink-0">
                    {p.role === 'owner' ? <Shield size={16} className="text-green-600" /> : <User size={16} />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{p.display_name}</p>
                    <p className="text-[11px] text-gray-500 capitalize">{p.role === 'owner' ? 'Pemilik' : 'Anggota Keluarga'}</p>
                  </div>
                </div>

                <select
                  value={p.role}
                  onChange={(e) => handleRoleChange(p.id, e.target.value as 'owner' | 'family')}
                  className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700"
                >
                  <option value="family">Anggota</option>
                  <option value="owner">Pemilik</option>
                </select>
              </div>
            ))}
          </Card>
        )}
      </div>
    </AuthGuard>
  );
}
