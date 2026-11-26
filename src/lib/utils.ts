// Utility functions

/**
 * Format number as Indonesian Rupiah
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format number with dot separators (Indonesian style)
 */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat('id-ID').format(num);
}

/**
 * Format raw digit string with thousand-separator dots (e.g. "5000" -> "5.000")
 */
export function formatRibuan(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Format weight with appropriate decimal places
 */
export function formatWeight(weight: number): string {
  if (weight % 1 === 0) return weight.toString();
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  }).format(weight);
}

/**
 * Safe multiplication for currency (avoid floating point errors)
 * Converts to integer cents, multiplies, then converts back
 */
export function safeMultiply(a: number, b: number): number {
  // For weight × price: use integer math
  // Convert to smallest units (grams × rupiah)
  const aInt = Math.round(a * 1000); // grams
  const bInt = Math.round(b * 100);  // sen (1/100 rupiah)
  const result = (aInt * bInt) / 100000;
  return Math.round(result); // Round to nearest rupiah
}

/**
 * Calculate subtotal safely
 */
export function calculateSubtotal(weight: number, pricePerKg: number): number {
  return safeMultiply(weight, pricePerKg);
}

/**
 * Generate transaction number
 * Format: PB-DDMMYY-XXX
 */
export function generateTransactionNumber(date: Date, sequence: number): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yy = String(date.getFullYear()).slice(-2);
  const seq = String(sequence).padStart(3, '0');
  return `PB-${dd}${mm}${yy}-${seq}`;
}

/**
 * Format date to Indonesian locale
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Format time
 */
export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format date short
 */
export function formatDateShort(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Parse numeric input string to number
 */
export function parseNumericInput(value: string): number {
  if (!value || value.trim() === '') return 0;
  // Replace comma with dot for decimal
  const cleaned = value.replace(/,/g, '.').replace(/[^\d.]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Check if running in demo mode
 */
export function isDemoMode(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') return true;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes('your_supabase') || key.includes('your_supabase')) {
    return true;
  }
  return false;
}

/**
 * Generate a UUID v4
 */
export function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * cn utility for classnames
 */
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
