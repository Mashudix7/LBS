'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Search, Edit2, Check, X } from 'lucide-react';
import { Material } from '@/types';
import {
  getAllMaterials,
  addMaterial,
  updateMaterial,
  toggleMaterialActive,
} from '@/services/database';
import { formatRupiah, formatRibuan, parseNumericInput } from '@/lib/utils';
import AuthGuard from '@/components/layout/AuthGuard';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

export default function MaterialsSettingsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingPrice, setEditingPrice] = useState('');

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllMaterials();
      setMaterials(data);
    } catch {
      toast.error('Gagal memuat daftar barang');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error('Nama barang harus diisi');
      return;
    }
    setAdding(true);
    try {
      const priceVal = parseNumericInput(newPrice);
      await addMaterial(newName.trim(), priceVal > 0 ? priceVal : 0);
      setNewName('');
      setNewPrice('');
      toast.success('Barang ditambahkan');
      await loadMaterials();
    } catch {
      toast.error('Gagal menambah barang');
    } finally {
      setAdding(false);
    }
  }

  async function handleSaveEdit(id: string) {
    if (!editingName.trim()) {
      toast.error('Nama barang tidak boleh kosong');
      return;
    }
    try {
      const priceVal = parseNumericInput(editingPrice);
      await updateMaterial(id, {
        name: editingName.trim(),
        default_price: priceVal > 0 ? priceVal : 0,
      });
      setEditingId(null);
      toast.success('Barang & harga diperbarui');
      await loadMaterials();
    } catch {
      toast.error('Gagal memperbarui barang');
    }
  }

  async function handleToggle(material: Material) {
    try {
      await toggleMaterialActive(material.id, material.is_active);
      toast.success(material.is_active ? 'Barang dinonaktifkan' : 'Barang diaktifkan');
      await loadMaterials();
    } catch {
      toast.error('Gagal mengubah status barang');
    }
  }

  const filtered = materials.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AuthGuard requireOwner>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Link href="/settings" className="p-2 rounded-lg hover:bg-gray-100 text-gray-700">
            <ArrowLeft size={22} />
          </Link>
          <h2 className="text-lg font-bold text-gray-900">Barang &amp; Harga</h2>
        </div>

        <p className="text-sm text-gray-600">
          Atur harga otomatis per kg di sini. Harga tetap bisa diubah langsung saat transaksi.
        </p>

        {/* Add Material */}
        <Card padding="sm">
          <form onSubmit={handleAdd} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nama barang baru..."
                className="text-base py-2.5"
              />
              <Input
                type="text"
                inputMode="numeric"
                value={formatRibuan(newPrice)}
                onChange={(e) => setNewPrice(e.target.value.replace(/\D/g, ''))}
                placeholder="Harga/kg (opsional)"
                className="text-base py-2.5"
              />
            </div>
            <Button type="submit" variant="primary" fullWidth loading={adding}>
              <Plus size={18} className="mr-1.5" />
              Tambah Barang
            </Button>
          </form>
        </Card>

        {/* Search */}
        {materials.length > 3 && (
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari barang..."
              className="pl-10"
            />
          </div>
        )}

        {/* List */}
        {loading ? (
          <LoadingSpinner />
        ) : (
          <Card padding="none" className="divide-y divide-gray-100">
            {filtered.map((mat) => (
              <div key={mat.id} className="px-4 py-3.5">
                {editingId === mat.id ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        placeholder="Nama barang"
                        className="rounded-xl border border-blue-400 px-3 py-2.5 text-base font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                        autoFocus
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatRibuan(editingPrice)}
                        onChange={(e) => setEditingPrice(e.target.value.replace(/\D/g, ''))}
                        placeholder="Harga/kg (Rp)"
                        className="rounded-xl border border-blue-400 px-3 py-2.5 text-base font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="success"
                        size="sm"
                        fullWidth
                        onClick={() => handleSaveEdit(mat.id)}
                      >
                        <Check size={16} className="mr-1" />
                        Simpan
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        fullWidth
                        onClick={() => setEditingId(null)}
                      >
                        <X size={16} className="mr-1" />
                        Batal
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className={`text-base font-semibold truncate ${
                          mat.is_active ? 'text-gray-900' : 'text-gray-400 line-through'
                        }`}
                      >
                        {mat.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        {mat.default_price && mat.default_price > 0
                          ? `${formatRupiah(mat.default_price)} / kg`
                          : 'Harga isi manual'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(mat.id);
                          setEditingName(mat.name);
                          setEditingPrice(mat.default_price ? String(mat.default_price) : '');
                        }}
                        className="p-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100"
                        title="Ubah nama & harga"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggle(mat)}
                        className={`text-xs px-3 py-2 rounded-lg font-semibold transition-colors ${
                          mat.is_active
                            ? 'bg-green-100 text-green-800 hover:bg-green-200'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {mat.is_active ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </Card>
        )}
      </div>
    </AuthGuard>
  );
}
