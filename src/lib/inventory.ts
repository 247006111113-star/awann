export type ProductStatus = "Tersedia" | "Menipis" | "Habis";

export interface ProductRecord {
  id: string;
  sku: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  price: number;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export const DEFAULT_CATEGORIES = [
  "Elektronik",
  "Periferal",
  "Jaringan",
  "Furnitur Kantor",
  "Aksesoris",
] as const;

export function getProductStatus(stock: number, minStock: number): ProductStatus {
  if (stock <= 0) {
    return "Habis";
  }
  if (stock <= minStock) {
    return "Menipis";
  }
  return "Tersedia";
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}
