// Zod validation schemas
import { z } from 'zod';

export const transactionItemSchema = z.object({
  material_name: z.string().min(1, 'Nama barang harus diisi'),
  weight: z
    .number({ message: 'Berat harus berupa angka' })
    .positive('Berat harus lebih dari 0')
    .max(100000, 'Berat terlalu besar'),
  price_per_kg: z
    .number({ message: 'Harga harus berupa angka' })
    .positive('Harga harus lebih dari 0')
    .max(1000000000, 'Harga terlalu besar'),
});

export const transactionSchema = z.object({
  items: z
    .array(transactionItemSchema)
    .min(1, 'Minimal harus ada 1 barang dalam transaksi'),
});

export const materialSchema = z.object({
  name: z
    .string()
    .min(1, 'Nama material harus diisi')
    .max(100, 'Nama material terlalu panjang'),
});

export const loginSchema = z.object({
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
});

export type TransactionItemInput = z.infer<typeof transactionItemSchema>;
export type TransactionInput = z.infer<typeof transactionSchema>;
export type MaterialInput = z.infer<typeof materialSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
