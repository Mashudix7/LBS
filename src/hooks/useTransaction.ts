'use client';
import { useState, useCallback, useEffect } from 'react';
import { TransactionFormItem, Transaction, Material } from '@/types';
import { generateId, calculateSubtotal, parseNumericInput } from '@/lib/utils';
import {
  getActiveMaterials,
  savePurchaseTransaction,
  addMaterial,
} from '@/services/database';
import toast from 'react-hot-toast';

export function useTransaction() {
  const [items, setItems] = useState<TransactionFormItem[]>([createEmptyItem()]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Transaction | null>(null);
  const [pendingNewMaterials, setPendingNewMaterials] = useState<string[]>([]);
  const [saveLock, setSaveLock] = useState(false);

  const loadMaterials = useCallback(async () => {
    try {
      const data = await getActiveMaterials();
      setMaterials(data);
    } catch (error) {
      console.error('Failed to load materials:', error);
    }
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  function createEmptyItem(): TransactionFormItem {
    return {
      tempId: generateId(),
      material_id: null,
      material_name: '',
      weight: '',
      price_per_kg: '',
      subtotal: 0,
      isNewMaterial: false,
    };
  }

  const addItem = useCallback(() => {
    setItems((prev) => [...prev, createEmptyItem()]);
  }, []);

  const removeItem = useCallback((tempId: string) => {
    setItems((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((item) => item.tempId !== tempId);
    });
  }, []);

  const updateItem = useCallback(
    (tempId: string, field: keyof TransactionFormItem, value: string) => {
      setItems((prev) =>
        prev.map((item) => {
          if (item.tempId !== tempId) return item;
          const updated = { ...item, [field]: value };

          if (field === 'material_name') {
            const existing = materials.find(
              (m) => m.name.toLowerCase() === value.trim().toLowerCase()
            );
            updated.material_id = existing?.id || null;
            updated.isNewMaterial = !existing && value.trim().length > 0;
            if (existing && existing.default_price && existing.default_price > 0) {
              updated.price_per_kg = String(existing.default_price);
            }
          }

          const weight = parseNumericInput(field === 'weight' ? value : updated.weight);
          const price = parseNumericInput(field === 'price_per_kg' ? value : updated.price_per_kg);
          updated.subtotal = calculateSubtotal(weight, price);
          return updated;
        })
      );
    },
    [materials]
  );

  const selectMaterial = useCallback((tempId: string, material: Material) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.tempId !== tempId) return item;
        const autoPrice =
          material.default_price && material.default_price > 0
            ? String(material.default_price)
            : item.price_per_kg;
        const weight = parseNumericInput(item.weight);
        const price = parseNumericInput(autoPrice);
        return {
          ...item,
          material_id: material.id,
          material_name: material.name,
          price_per_kg: autoPrice,
          subtotal: calculateSubtotal(weight, price),
          isNewMaterial: false,
        };
      })
    );
  }, []);

  const clearTransaction = useCallback(() => {
    setItems([createEmptyItem()]);
    setLastSaved(null);
    setPendingNewMaterials([]);
  }, []);

  const hasUnsavedChanges = useCallback(() => {
    return items.some(
      (item) =>
        item.material_name.trim() !== '' ||
        item.weight.trim() !== '' ||
        item.price_per_kg.trim() !== ''
    );
  }, [items]);

  const getValidItems = useCallback(() => {
    return items.filter((item) => {
      const weight = parseNumericInput(item.weight);
      const price = parseNumericInput(item.price_per_kg);
      return item.material_name.trim() !== '' && weight > 0 && price > 0;
    });
  }, [items]);

  const getTotalWeight = useCallback(() => {
    return items.reduce((sum, item) => sum + parseNumericInput(item.weight), 0);
  }, [items]);

  const getTotalAmount = useCallback(() => {
    return items.reduce((sum, item) => sum + item.subtotal, 0);
  }, [items]);

  const getItemCount = useCallback(() => {
    return items.filter((i) => i.material_name.trim() !== '').length;
  }, [items]);

  const validate = useCallback((): string | null => {
    const validItems = getValidItems();
    if (validItems.length === 0) {
      return 'Minimal harus ada 1 barang dengan nama, berat, dan harga yang valid';
    }
    for (const item of items) {
      const hasAnyValue =
        item.material_name.trim() !== '' ||
        item.weight.trim() !== '' ||
        item.price_per_kg.trim() !== '';
      if (!hasAnyValue) continue;
      if (item.material_name.trim() === '') {
        return 'Nama barang tidak boleh kosong pada baris yang terisi';
      }
      const weight = parseNumericInput(item.weight);
      const price = parseNumericInput(item.price_per_kg);
      if (weight <= 0) return `Berat untuk "${item.material_name}" harus lebih dari 0`;
      if (price <= 0) return `Harga untuk "${item.material_name}" harus lebih dari 0`;
    }
    return null;
  }, [items, getValidItems]);

  const saveTransaction = useCallback(async (): Promise<Transaction | null> => {
    if (saveLock) {
      toast.error('Transaksi sedang disimpan, mohon tunggu...');
      return null;
    }
    const error = validate();
    if (error) {
      toast.error(error);
      return null;
    }

    setSaving(true);
    setSaveLock(true);
    try {
      const validItems = getValidItems();
      const saveItems = validItems.map((item) => ({
        material_id: item.material_id,
        material_name: item.material_name.trim(),
        weight: parseNumericInput(item.weight),
        price_per_kg: parseNumericInput(item.price_per_kg),
      }));

      const transaction = await savePurchaseTransaction(saveItems);

      // Collect unique new material names to optionally save to catalog
      const newNames = Array.from(
        new Set(
          validItems
            .filter((i) => i.isNewMaterial)
            .map((i) => i.material_name.trim())
        )
      );
      setPendingNewMaterials(newNames);
      setLastSaved(transaction);
      toast.success(`Transaksi ${transaction.transaction_number} berhasil disimpan!`);
      return transaction;
    } catch (err) {
      console.error('Save error:', err);
      toast.error('Gagal menyimpan transaksi. Silakan coba lagi.');
      return null;
    } finally {
      setSaving(false);
      setTimeout(() => setSaveLock(false), 1500);
    }
  }, [saveLock, validate, getValidItems]);

  const saveNewMaterialsToCatalog = useCallback(
    async (names: string[]) => {
      try {
        for (const name of names) {
          await addMaterial(name);
        }
        toast.success(`${names.length} barang baru ditambahkan ke katalog`);
        setPendingNewMaterials([]);
        await loadMaterials();
      } catch (err) {
        console.error('Failed to add materials:', err);
        toast.error('Gagal menambahkan barang ke katalog');
      }
    },
    [loadMaterials]
  );

  return {
    items,
    materials,
    saving,
    lastSaved,
    pendingNewMaterials,
    addItem,
    removeItem,
    updateItem,
    selectMaterial,
    clearTransaction,
    hasUnsavedChanges,
    getValidItems,
    getTotalWeight,
    getTotalAmount,
    getItemCount,
    validate,
    saveTransaction,
    saveNewMaterialsToCatalog,
    setPendingNewMaterials,
    setLastSaved,
  };
}
