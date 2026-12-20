export type Language = 'en' | 'hi' | 'gu';
export type MilkType = 'cow' | 'buffalo' | 'mix';
export type ShiftType = 'morning' | 'evening';

export interface Farmer {
  id: number;
  code: string;
  name: string;
  phone?: string | null;
  village?: string | null;
  default_milk_type: MilkType;
  bank_name?: string | null;
  account_number?: string | null;
  ifsc_code?: string | null;
  opening_balance: number;
  is_active: boolean;
}

export interface CollectionEntry {
  id: number;
  collection_date: string;
  shift: ShiftType;
  farmer_id: number;
  farmer_code: string;
  farmer_name: string;
  milk_type: MilkType;
  litres: number;
  fat: number;
  snf: number;
  clr?: number | null;
  rate_per_litre: number;
  total_amount: number;
  entry_mode: 'manual' | 'auto_hardware';
  created_at: string;
}

export interface RateConfig {
  id: number;
  milk_type: MilkType;
  pricing_mode: 'fat_snf' | 'fat_only' | 'matrix';
  fat_rate_per_kg: number;
  snf_rate_per_kg: number;
  fat_point_rate: number;
  min_fat: number;
  max_fat: number;
  min_snf: number;
  max_snf: number;
}

export interface RateMatrixCell {
  fat: number;
  snf: number;
  rate_per_litre: number;
}

export interface LocalSale {
  id: number;
  sale_date: string;
  shift: ShiftType;
  customer_name: string;
  milk_type: MilkType;
  litres: number;
  rate_per_litre: number;
  total_amount: number;
  payment_status: 'paid' | 'credit';
  notes?: string | null;
}

export interface BillingSummaryItem {
  farmer_id: number;
  farmer_code: string;
  farmer_name: string;
  phone?: string | null;
  total_litres: number;
  avg_fat: number;
  avg_snf: number;
  gross_milk_amount: number;
  bonuses: number;
  deductions_and_advances: number;
  payouts_made: number;
  net_payable: number;
}

export interface DairySettings {
  id: number;
  dairy_name: string;
  dairy_code: string;
  address?: string | null;
  phone?: string | null;
  default_language: Language;
  snf_constant_a: number;
  snf_constant_b: number;
  snf_constant_c: number;
  scale_port?: string | null;
  analyzer_port?: string | null;
}

export interface DashboardData {
  date: string;
  total_litres: number;
  total_amount: number;
  avg_fat: number;
  avg_snf: number;
  morning_litres: number;
  evening_litres: number;
  cow_litres: number;
  buffalo_litres: number;
  mix_litres: number;
  active_farmers: number;
  collection_count: number;
  local_sales_litres: number;
  local_sales_amount: number;
  recent_collections: CollectionEntry[];
}
