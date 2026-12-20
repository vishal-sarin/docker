import type {
  BillingSummaryItem,
  CollectionEntry,
  DairySettings,
  DashboardData,
  Farmer,
  LocalSale,
  MilkType,
  RateConfig,
  RateMatrixCell,
} from '../types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'API Error');
  }
  return res.json();
}

export const api = {
  getDashboard: (targetDate?: string) =>
    request<DashboardData>(`/api/dashboard${targetDate ? `?target_date=${targetDate}` : ''}`),

  getFarmers: (search?: string) =>
    request<Farmer[]>(`/api/farmers${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createFarmer: (data: Omit<Farmer, 'id'>) =>
    request<Farmer>('/api/farmers', { method: 'POST', body: JSON.stringify(data) }),
  updateFarmer: (id: number, data: Partial<Farmer>) =>
    request<Farmer>(`/api/farmers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteFarmer: (id: number) =>
    request<{ status: string }>(`/api/farmers/${id}`, { method: 'DELETE' }),

  getCollections: (params: { date?: string; shift?: string }) => {
    const qs = new URLSearchParams();
    if (params.date) qs.set('collection_date', params.date);
    if (params.shift) qs.set('shift', params.shift);
    return request<CollectionEntry[]>(`/api/collections?${qs.toString()}`);
  },
  createCollection: (data: {
    collection_date: string;
    shift: string;
    farmer_id: number;
    milk_type: MilkType;
    litres: number;
    fat: number;
    snf: number;
    clr?: number | null;
    entry_mode: 'manual' | 'auto_hardware';
  }) => request<CollectionEntry>('/api/collections', { method: 'POST', body: JSON.stringify(data) }),
  deleteCollection: (id: number) =>
    request<{ status: string }>(`/api/collections/${id}`, { method: 'DELETE' }),

  getRateConfigs: () => request<RateConfig[]>('/api/rates/configs'),
  updateRateConfig: (milkType: MilkType, data: Partial<RateConfig>) =>
    request<RateConfig>(`/api/rates/configs/${milkType}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  calculateRate: (data: {
    milk_type: MilkType;
    fat: number;
    snf?: number;
    clr?: number;
    litres: number;
  }) =>
    request<{
      milk_type: MilkType;
      fat: number;
      snf: number;
      rate_per_litre: number;
      total_amount: number;
      pricing_mode: string;
    }>('/api/rates/calculate', { method: 'POST', body: JSON.stringify(data) }),
  getRateMatrix: (milkType: MilkType) =>
    request<RateMatrixCell[]>(`/api/rates/matrix/${milkType}`),
  saveRateMatrix: (milkType: MilkType, cells: RateMatrixCell[]) =>
    request<{ status: string; count: number }>('/api/rates/matrix', {
      method: 'PUT',
      body: JSON.stringify({ milk_type: milkType, cells }),
    }),

  getLocalSales: (saleDate?: string) =>
    request<LocalSale[]>(`/api/sales${saleDate ? `?sale_date=${saleDate}` : ''}`),
  createLocalSale: (data: Omit<LocalSale, 'id' | 'total_amount'>) =>
    request<LocalSale>('/api/sales', { method: 'POST', body: JSON.stringify(data) }),
  deleteLocalSale: (id: number) =>
    request<{ status: string }>(`/api/sales/${id}`, { method: 'DELETE' }),

  getBillingSummary: (fromDate: string, toDate: string) =>
    request<BillingSummaryItem[]>(`/api/billing/summary?from_date=${fromDate}&to_date=${toDate}`),
  createTransaction: (data: {
    tx_date: string;
    farmer_id: number;
    tx_type: 'payout' | 'advance' | 'feed_deduction' | 'bonus';
    amount: number;
    payment_mode: 'cash' | 'bank_transfer' | 'upi';
    remarks?: string;
  }) => request('/api/transactions', { method: 'POST', body: JSON.stringify(data) }),

  getPeriodReport: (fromDate: string, toDate: string) =>
    request<{
      from_date: string;
      to_date: string;
      total_purchase_litres: number;
      total_purchase_amount: number;
      total_sales_litres: number;
      total_sales_amount: number;
      daily_breakdown: Array<{
        date: string;
        morning_litres: number;
        evening_litres: number;
        total_litres: number;
        purchase_amount: number;
        sales_litres: number;
        sales_amount: number;
      }>;
    }>(`/api/reports/period?from_date=${fromDate}&to_date=${toDate}`),

  getSettings: () => request<DairySettings>('/api/settings'),
  updateSettings: (data: Partial<DairySettings>) =>
    request<DairySettings>('/api/settings', { method: 'PUT', body: JSON.stringify(data) }),
};
