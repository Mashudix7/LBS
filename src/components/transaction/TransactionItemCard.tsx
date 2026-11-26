'use client';
import { Trash2 } from 'lucide-react';
import { TransactionFormItem, Material } from '@/types';
import { formatRupiah, formatRibuan } from '@/lib/utils';
import MaterialSelector from './MaterialSelector';

interface TransactionItemCardProps {
  item: TransactionFormItem;
  index: number;
  materials: Material[];
  canRemove: boolean;
  onUpdate: (field: keyof TransactionFormItem, value: string) => void;
  onSelectMaterial: (material: Material) => void;
  onRemove: () => void;
}

function sanitizeDecimalInput(raw: string): string {
  const normalized = raw.replace(/,/g, '.').replace(/[^\d.]/g, '');
  const parts = normalized.split('.');
  if (parts.length <= 2) return normalized;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export default function TransactionItemCard({
  item,
  index,
  materials,
  canRemove,
  onUpdate,
  onSelectMaterial,
  onRemove,
}: TransactionItemCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-3.5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
          Barang {index + 1}
        </span>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="p-2 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition-colors"
            aria-label="Hapus barang"
          >
            <Trash2 size={18} />
          </button>
        )}
      </div>

      <MaterialSelector
        value={item.material_name}
        materials={materials}
        onSelect={onSelectMaterial}
        onChange={(name) => onUpdate('material_name', name)}
        isNewMaterial={item.isNewMaterial}
      />

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Berat (kg)</label>
          <input
            type="text"
            inputMode="decimal"
            value={item.weight}
            onChange={(e) => onUpdate('weight', sanitizeDecimalInput(e.target.value))}
            placeholder="0"
            className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-3 text-base font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Harga/kg (Rp)</label>
          <input
            type="text"
            inputMode="numeric"
            value={formatRibuan(item.price_per_kg)}
            onChange={(e) => onUpdate('price_per_kg', e.target.value.replace(/\D/g, ''))}
            placeholder="0"
            className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-3 text-base font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
          />
        </div>
      </div>

      {item.subtotal > 0 && (
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <span className="text-sm font-medium text-gray-600">Subtotal</span>
          <span className="text-base font-bold text-gray-900">{formatRupiah(item.subtotal)}</span>
        </div>
      )}
    </div>
  );
}
