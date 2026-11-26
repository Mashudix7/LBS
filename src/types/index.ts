// Type definitions for Lapak Besi Sania

export interface Material {
  id: string;
  name: string;
  default_price?: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TransactionItem {
  id?: string;
  transaction_id?: string;
  material_id: string | null;
  material_name_snapshot: string;
  weight: number;
  price_per_kg: number;
  subtotal: number;
  created_at?: string;
}

export interface Transaction {
  id?: string;
  transaction_number: string;
  transaction_date: string;
  total_weight: number;
  total_amount: number;
  total_items: number;
  status: 'completed' | 'voided';
  void_reason?: string | null;
  created_by?: string | null;
  created_at?: string;
  items?: TransactionItem[];
}

export interface TransactionFormItem {
  tempId: string;
  material_id: string | null;
  material_name: string;
  weight: string;
  price_per_kg: string;
  subtotal: number;
  isNewMaterial: boolean;
}

export interface Profile {
  id: string;
  display_name: string;
  role: 'owner' | 'family';
  created_at: string;
}

export interface AppSettings {
  business_name: string;
  receipt_footer_1: string;
  receipt_footer_2: string;
  receipt_footer_3: string;
}

export interface PrinterStatus {
  connected: boolean;
  deviceName?: string;
  type: 'browser' | 'bluetooth' | 'none';
}

export interface ReportData {
  total_transactions: number;
  total_amount: number;
  total_weight: number;
  material_breakdown: MaterialBreakdown[];
}

export interface MaterialBreakdown {
  material_name: string;
  total_weight: number;
  total_amount: number;
  transaction_count: number;
}

export interface DateRange {
  from: Date;
  to: Date;
}
