// Unified database service: uses Supabase when configured, or Demo localStorage mode when NEXT_PUBLIC_DEMO_MODE=true
import {
  Material,
  Transaction,
  ReportData,
  MaterialBreakdown,
  Profile,
  AppSettings,
} from '@/types';
import { isDemoMode } from '@/lib/utils';
import {
  demoGetMaterials,
  demoGetAllMaterials,
  demoAddMaterial,
  demoUpdateMaterial,
  demoToggleMaterial,
  demoSaveTransaction,
  demoGetTransactions,
  demoGetTransaction,
  demoVoidTransaction,
  demoGetReport,
} from '@/lib/demo-data';
import { createClient } from '@/lib/supabase-browser';

const DEFAULT_SETTINGS: AppSettings = {
  business_name: 'LAPAK BESI SANIA',
  receipt_footer_1: 'Terima kasih telah bertransaksi di Lapak Besi Sania.',
  receipt_footer_2: '',
  receipt_footer_3: 'Kami tunggu kedatangan Anda kembali.',
};

// === MATERIALS ===
export async function getActiveMaterials(): Promise<Material[]> {
  if (isDemoMode()) return demoGetMaterials();
  const supabase = createClient();
  const { data, error } = await supabase
    .from('materials')
    .select('*')
    .eq('is_active', true)
    .order('name');
  if (error) throw error;
  return data || [];
}

export async function getAllMaterials(): Promise<Material[]> {
  if (isDemoMode()) return demoGetAllMaterials();
  const supabase = createClient();
  const { data, error } = await supabase.from('materials').select('*').order('name');
  if (error) throw error;
  return data || [];
}

export async function addMaterial(name: string, defaultPrice?: number | null): Promise<Material> {
  if (isDemoMode()) return demoAddMaterial(name, defaultPrice);
  const supabase = createClient();
  const trimmed = name.trim();
  const { data: existing } = await supabase
    .from('materials')
    .select('*')
    .ilike('name', trimmed)
    .maybeSingle();

  if (existing) {
    if (!existing.is_active) {
      const { data: updated, error } = await supabase
        .from('materials')
        .update({
          is_active: true,
          ...(defaultPrice !== undefined ? { default_price: defaultPrice } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select()
        .single();
      if (error) throw error;
      return updated;
    }
    return existing;
  }

  const { data, error } = await supabase
    .from('materials')
    .insert({ name: trimmed, default_price: defaultPrice ?? 0, is_active: true })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateMaterial(
  id: string,
  updates: { name?: string; default_price?: number | null }
): Promise<Material | null> {
  if (isDemoMode()) {
    return demoUpdateMaterial(id, {
      ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
      ...(updates.default_price !== undefined ? { default_price: updates.default_price } : {}),
    });
  }
  const supabase = createClient();
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.name !== undefined) payload.name = updates.name.trim();
  if (updates.default_price !== undefined) payload.default_price = updates.default_price;
  const { data, error } = await supabase
    .from('materials')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function toggleMaterialActive(id: string, currentActive: boolean): Promise<Material | null> {
  if (isDemoMode()) return demoToggleMaterial(id);
  const supabase = createClient();
  const { data, error } = await supabase
    .from('materials')
    .update({ is_active: !currentActive, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// === TRANSACTIONS ===
export async function savePurchaseTransaction(
  items: { material_id: string | null; material_name: string; weight: number; price_per_kg: number }[]
): Promise<Transaction> {
  if (isDemoMode()) return demoSaveTransaction(items);

  const supabase = createClient();
  const { data, error } = await supabase.rpc('save_purchase_transaction', {
    p_items: items,
  });
  if (error) throw error;
  return data as Transaction;
}

export async function getTransactions(options?: {
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}): Promise<{ data: Transaction[]; count: number }> {
  if (isDemoMode()) return demoGetTransactions(options);

  const supabase = createClient();
  let query = supabase
    .from('transactions')
    .select('*, items:transaction_items(*)', { count: 'exact' })
    .order('transaction_date', { ascending: false });

  if (options?.dateFrom) {
    const from = new Date(options.dateFrom);
    from.setHours(0, 0, 0, 0);
    query = query.gte('transaction_date', from.toISOString());
  }
  if (options?.dateTo) {
    const to = new Date(options.dateTo);
    to.setHours(23, 59, 59, 999);
    query = query.lte('transaction_date', to.toISOString());
  }

  const limit = options?.limit || 50;
  const offset = options?.offset || 0;
  if (!options?.search) {
    query = query.range(offset, offset + limit - 1);
  } else {
    query = query.limit(1000);
  }

  const { data, error, count } = await query;
  if (error) throw error;

  let result = (data || []) as Transaction[];
  if (options?.search) {
    const s = options.search.toLowerCase();
    result = result.filter(
      (tx) =>
        tx.transaction_number.toLowerCase().includes(s) ||
        tx.items?.some((i) => i.material_name_snapshot.toLowerCase().includes(s))
    );
  }

  return { data: result, count: options?.search ? result.length : count || result.length };
}

export async function getTransactionById(id: string): Promise<Transaction | null> {
  if (isDemoMode()) return demoGetTransaction(id);
  const supabase = createClient();
  const { data, error } = await supabase
    .from('transactions')
    .select('*, items:transaction_items(*)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data as Transaction | null;
}

export async function voidTransaction(id: string, reason: string): Promise<Transaction | null> {
  if (isDemoMode()) return demoVoidTransaction(id, reason);
  const supabase = createClient();
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('transactions')
    .update({
      status: 'voided',
      void_reason: reason.trim(),
      voided_at: new Date().toISOString(),
      voided_by: userData.user?.id || null,
    })
    .eq('id', id)
    .select('*, items:transaction_items(*)')
    .single();
  if (error) throw error;
  return data as Transaction;
}

// === REPORTS ===
export async function getReportData(dateFrom: string, dateTo: string): Promise<ReportData> {
  if (isDemoMode()) return demoGetReport(dateFrom, dateTo);

  const { data: transactions } = await getTransactions({ dateFrom, dateTo, limit: 5000 });
  const completed = transactions.filter((tx) => tx.status === 'completed');

  const total_transactions = completed.length;
  const total_amount = completed.reduce((sum, tx) => sum + Number(tx.total_amount), 0);
  const total_weight = completed.reduce((sum, tx) => sum + Number(tx.total_weight), 0);

  const breakdownMap = new Map<string, MaterialBreakdown>();
  completed.forEach((tx) => {
    tx.items?.forEach((item) => {
      const name = item.material_name_snapshot;
      const existing = breakdownMap.get(name) || {
        material_name: name,
        total_weight: 0,
        total_amount: 0,
        transaction_count: 0,
      };
      existing.total_weight += Number(item.weight);
      existing.total_amount += Number(item.subtotal);
      existing.transaction_count += 1;
      breakdownMap.set(name, existing);
    });
  });

  return {
    total_transactions,
    total_amount,
    total_weight,
    material_breakdown: Array.from(breakdownMap.values()).sort(
      (a, b) => b.total_amount - a.total_amount
    ),
  };
}

// === SETTINGS & PROFILES ===
export async function getAppSettings(): Promise<AppSettings> {
  if (isDemoMode()) {
    if (typeof window === 'undefined') return DEFAULT_SETTINGS;
    try {
      const saved = localStorage.getItem('lbs_settings');
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  }
  const supabase = createClient();
  const { data } = await supabase.from('app_settings').select('*').eq('id', 1).maybeSingle();
  return data || DEFAULT_SETTINGS;
}

export async function saveAppSettings(settings: AppSettings): Promise<AppSettings> {
  if (isDemoMode()) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('lbs_settings', JSON.stringify(settings));
    }
    return settings;
  }
  const supabase = createClient();
  const { data, error } = await supabase
    .from('app_settings')
    .upsert({ id: 1, ...settings, updated_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getProfiles(): Promise<Profile[]> {
  if (isDemoMode()) {
    return [
      {
        id: 'demo-user',
        display_name: 'Pemilik (Demo)',
        role: 'owner',
        created_at: new Date().toISOString(),
      },
      {
        id: 'demo-family-1',
        display_name: 'Anggota Keluarga 1 (Demo)',
        role: 'family',
        created_at: new Date().toISOString(),
      },
    ];
  }
  const supabase = createClient();
  const { data, error } = await supabase.from('profiles').select('*').order('created_at');
  if (error) throw error;
  return (data || []) as Profile[];
}

export async function updateProfileRole(id: string, role: 'owner' | 'family'): Promise<void> {
  if (isDemoMode()) return;
  const supabase = createClient();
  const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
  if (error) throw error;
}
