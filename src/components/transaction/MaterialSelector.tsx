'use client';
import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { Material } from '@/types';
import { cn, formatRupiah } from '@/lib/utils';

interface MaterialSelectorProps {
  value: string;
  materials: Material[];
  onSelect: (material: Material) => void;
  onChange: (name: string) => void;
  isNewMaterial: boolean;
}

export default function MaterialSelector({
  value,
  materials,
  onSelect,
  onChange,
  isNewMaterial,
}: MaterialSelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filtered = materials.filter((m) =>
    search.trim() === ''
      ? true
      : m.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setSearch(e.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => {
            setSearch('');
            setOpen(true);
          }}
          placeholder="Pilih atau ketik barang"
          className={cn(
            'w-full rounded-xl border border-gray-300 bg-white px-3.5 py-3 text-base font-medium text-gray-900 placeholder:text-gray-400',
            'focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent pr-10',
            isNewMaterial && 'border-amber-400 bg-amber-50'
          )}
        />
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-500"
          aria-label="Pilih barang"
        >
          <ChevronDown size={20} />
        </button>
      </div>

      {isNewMaterial && value && (
        <p className="text-xs text-amber-700 mt-1 flex items-center gap-1 font-medium">
          <Plus size={12} /> Barang baru
        </p>
      )}

      {open && (
        <div className="absolute z-30 mt-1 w-full bg-white rounded-xl border border-gray-200 shadow-lg max-h-56 overflow-y-auto divide-y divide-gray-100">
          {filtered.length > 0 ? (
            filtered.map((material) => (
              <button
                key={material.id}
                type="button"
                onClick={() => {
                  onSelect(material);
                  setOpen(false);
                  setSearch('');
                }}
                className={cn(
                  'w-full text-left px-4 py-3 text-base flex items-center justify-between hover:bg-blue-50 transition-colors',
                  value === material.name && 'bg-blue-50 text-blue-700 font-semibold'
                )}
              >
                <span>{material.name}</span>
                {material.default_price && material.default_price > 0 ? (
                  <span className="text-xs font-medium text-gray-500">
                    {formatRupiah(material.default_price)}/kg
                  </span>
                ) : null}
              </button>
            ))
          ) : (
            <div className="px-4 py-3 text-sm text-gray-600">
              {value ? `Barang baru: "${value}"` : 'Belum ada daftar barang'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
