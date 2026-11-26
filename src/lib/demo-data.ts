// Demo mode mock data and storage (localStorage-based)
import { Material, Transaction, TransactionItem, Profile, ReportData, MaterialBreakdown } from '@/types';
import { generateId, generateTransactionNumber, calculateSubtotal } from '@/lib/utils';

const STORAGE_KEYS = {
  materials: 'lbs_materials_v4',
  transactions: 'lbs_transactions',
  transaction_items: 'lbs_transaction_items',
  profile: 'lbs_profile',
  settings: 'lbs_settings',
  tx_counter: 'lbs_tx_counter',
};

// Default materials (Besi, Besi Campur, Besi Cor + logam lainnya, tanpa Stainless)
const DEFAULT_MATERIALS: Material[] = [
  { id: generateId(), name: 'Besi', default_price: 0, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: generateId(), name: 'Besi Campur', default_price: 0, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: generateId(), name: 'Besi Cor', default_price: 0, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: generateId(), name: 'Tembaga', default_price: 0, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: generateId(), name: 'Aluminium', default_price: 0, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: generateId(), name: 'Kuningan', default_price: 0, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: generateId(), name: 'Kabel', default_price: 0, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: generateId(), name: 'Aki', default_price: 0, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

function getStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

// Initialize default materials if none exist
function initMaterials(): Material[] {
  const existing = getStorage<Material[]>(STORAGE_KEYS.materials, []);
  if (existing.length === 0) {
    setStorage(STORAGE_KEYS.materials, DEFAULT_MATERIALS);
    return DEFAULT_MATERIALS;
  }
  return existing;
}

// === MATERIAL OPERATIONS ===

export function demoGetMaterials(): Material[] {
  return initMaterials().filter(m => m.is_active).sort((a, b) => a.name.localeCompare(b.name));
}

export function demoGetAllMaterials(): Material[] {
  return initMaterials().sort((a, b) => a.name.localeCompare(b.name));
}

export function demoAddMaterial(name: string, defaultPrice?: number | null): Material {
  const materials = initMaterials();
  const existing = materials.find(m => m.name.toLowerCase() === name.trim().toLowerCase());
  if (existing) {
    if (!existing.is_active || (defaultPrice !== undefined && defaultPrice !== existing.default_price)) {
      existing.is_active = true;
      if (defaultPrice !== undefined) existing.default_price = defaultPrice;
      existing.updated_at = new Date().toISOString();
      setStorage(STORAGE_KEYS.materials, materials);
    }
    return existing;
  }
  const newMaterial: Material = {
    id: generateId(),
    name: name.trim(),
    default_price: defaultPrice ?? 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  materials.push(newMaterial);
  setStorage(STORAGE_KEYS.materials, materials);
  return newMaterial;
}

export function demoUpdateMaterial(id: string, updates: Partial<Material>): Material | null {
  const materials = initMaterials();
  const index = materials.findIndex(m => m.id === id);
  if (index === -1) return null;
  materials[index] = { ...materials[index], ...updates, updated_at: new Date().toISOString() };
  setStorage(STORAGE_KEYS.materials, materials);
  return materials[index];
}

export function demoToggleMaterial(id: string): Material | null {
  const materials = initMaterials();
  const material = materials.find(m => m.id === id);
  if (!material) return null;
  material.is_active = !material.is_active;
  material.updated_at = new Date().toISOString();
  setStorage(STORAGE_KEYS.materials, materials);
  return material;
}

// === TRANSACTION OPERATIONS ===

function getNextTxSequence(date: Date): number {
  const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  const counters = getStorage<Record<string, number>>(STORAGE_KEYS.tx_counter, {});
  const current = (counters[dateKey] || 0) + 1;
  counters[dateKey] = current;
  setStorage(STORAGE_KEYS.tx_counter, counters);
  return current;
}

export function demoSaveTransaction(
  items: { material_id: string | null; material_name: string; weight: number; price_per_kg: number }[]
): Transaction {
  const now = new Date();
  const seq = getNextTxSequence(now);
  const txNumber = generateTransactionNumber(now, seq);
  const txId = generateId();

  const transactionItems: TransactionItem[] = items.map(item => ({
    id: generateId(),
    transaction_id: txId,
    material_id: item.material_id,
    material_name_snapshot: item.material_name,
    weight: item.weight,
    price_per_kg: item.price_per_kg,
    subtotal: calculateSubtotal(item.weight, item.price_per_kg),
    created_at: now.toISOString(),
  }));

  const totalWeight = transactionItems.reduce((sum, i) => sum + i.weight, 0);
  const totalAmount = transactionItems.reduce((sum, i) => sum + i.subtotal, 0);

  const transaction: Transaction = {
    id: txId,
    transaction_number: txNumber,
    transaction_date: now.toISOString(),
    total_weight: totalWeight,
    total_amount: totalAmount,
    total_items: transactionItems.length,
    status: 'completed',
    created_at: now.toISOString(),
    items: transactionItems,
  };

  // Save transaction
  const transactions = getStorage<Transaction[]>(STORAGE_KEYS.transactions, []);
  transactions.unshift(transaction);
  setStorage(STORAGE_KEYS.transactions, transactions);

  // Save items
  const allItems = getStorage<TransactionItem[]>(STORAGE_KEYS.transaction_items, []);
  allItems.push(...transactionItems);
  setStorage(STORAGE_KEYS.transaction_items, allItems);

  return transaction;
}

export function demoGetTransactions(options?: {
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}): { data: Transaction[]; count: number } {
  let transactions = getStorage<Transaction[]>(STORAGE_KEYS.transactions, []);
  const allItems = getStorage<TransactionItem[]>(STORAGE_KEYS.transaction_items, []);

  // Attach items to transactions
  transactions = transactions.map(tx => ({
    ...tx,
    items: allItems.filter(item => item.transaction_id === tx.id),
  }));

  // Filter by search
  if (options?.search) {
    const s = options.search.toLowerCase();
    transactions = transactions.filter(tx =>
      tx.transaction_number.toLowerCase().includes(s) ||
      tx.items?.some(i => i.material_name_snapshot.toLowerCase().includes(s))
    );
  }

  // Filter by date
  if (options?.dateFrom) {
    const from = new Date(options.dateFrom);
    from.setHours(0, 0, 0, 0);
    transactions = transactions.filter(tx => new Date(tx.transaction_date) >= from);
  }
  if (options?.dateTo) {
    const to = new Date(options.dateTo);
    to.setHours(23, 59, 59, 999);
    transactions = transactions.filter(tx => new Date(tx.transaction_date) <= to);
  }

  const count = transactions.length;

  // Pagination
  const offset = options?.offset || 0;
  const limit = options?.limit || 20;
  transactions = transactions.slice(offset, offset + limit);

  return { data: transactions, count };
}

export function demoGetTransaction(id: string): Transaction | null {
  const transactions = getStorage<Transaction[]>(STORAGE_KEYS.transactions, []);
  const allItems = getStorage<TransactionItem[]>(STORAGE_KEYS.transaction_items, []);
  const tx = transactions.find(t => t.id === id);
  if (!tx) return null;
  return { ...tx, items: allItems.filter(item => item.transaction_id === tx.id) };
}

export function demoVoidTransaction(id: string, reason: string): Transaction | null {
  const transactions = getStorage<Transaction[]>(STORAGE_KEYS.transactions, []);
  const tx = transactions.find(t => t.id === id);
  if (!tx) return null;
  tx.status = 'voided';
  tx.void_reason = reason;
  setStorage(STORAGE_KEYS.transactions, transactions);
  return tx;
}

// === REPORT OPERATIONS ===

export function demoGetReport(dateFrom: string, dateTo: string): ReportData {
  const { data: transactions } = demoGetTransactions({ dateFrom, dateTo, limit: 10000 });
  const completed = transactions.filter(tx => tx.status === 'completed');

  const totalTransactions = completed.length;
  const totalAmount = completed.reduce((sum, tx) => sum + tx.total_amount, 0);
  const totalWeight = completed.reduce((sum, tx) => sum + tx.total_weight, 0);

  // Material breakdown
  const breakdownMap = new Map<string, MaterialBreakdown>();
  completed.forEach(tx => {
    tx.items?.forEach(item => {
      const name = item.material_name_snapshot;
      const existing = breakdownMap.get(name) || {
        material_name: name,
        total_weight: 0,
        total_amount: 0,
        transaction_count: 0,
      };
      existing.total_weight += item.weight;
      existing.total_amount += item.subtotal;
      existing.transaction_count += 1;
      breakdownMap.set(name, existing);
    });
  });

  return {
    total_transactions: totalTransactions,
    total_amount: totalAmount,
    total_weight: totalWeight,
    material_breakdown: Array.from(breakdownMap.values()).sort((a, b) => b.total_amount - a.total_amount),
  };
}

// === BACKUP & RESTORE ===

export function exportDemoBackup(): string {
  const payload = {
    version: 1,
    exported_at: new Date().toISOString(),
    materials: getStorage(STORAGE_KEYS.materials, DEFAULT_MATERIALS),
    transactions: getStorage(STORAGE_KEYS.transactions, []),
    transaction_items: getStorage(STORAGE_KEYS.transaction_items, []),
    settings: getStorage(STORAGE_KEYS.settings, null),
    tx_counter: getStorage(STORAGE_KEYS.tx_counter, {}),
  };
  return JSON.stringify(payload, null, 2);
}

export function importDemoBackup(jsonText: string): boolean {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') return false;
    if (Array.isArray(parsed.materials)) setStorage(STORAGE_KEYS.materials, parsed.materials);
    if (Array.isArray(parsed.transactions)) setStorage(STORAGE_KEYS.transactions, parsed.transactions);
    if (Array.isArray(parsed.transaction_items)) setStorage(STORAGE_KEYS.transaction_items, parsed.transaction_items);
    if (parsed.settings) setStorage(STORAGE_KEYS.settings, parsed.settings);
    if (parsed.tx_counter) setStorage(STORAGE_KEYS.tx_counter, parsed.tx_counter);
    return true;
  } catch {
    return false;
  }
}
