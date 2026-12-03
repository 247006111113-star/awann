"use client";

import { useState, useTransition } from "react";
import { X, AlertCircle, Loader2 } from "lucide-react";
import { createProduct, updateProduct, type ProductInput } from "@/app/actions";
import { DEFAULT_CATEGORIES, type ProductRecord } from "@/lib/inventory";

interface ProductModalProps {
  isOpen: boolean;
  editingProduct: ProductRecord | null;
  existingSkus: string[];
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function ProductModal({
  isOpen,
  editingProduct,
  existingSkus,
  onClose,
  onSuccess,
  onError,
}: ProductModalProps) {
  const isEditing = Boolean(editingProduct);

  const [sku, setSku] = useState(editingProduct?.sku ?? "");
  const [name, setName] = useState(editingProduct?.name ?? "");
  const [category, setCategory] = useState(
    editingProduct?.category ?? DEFAULT_CATEGORIES[0]
  );
  const [stock, setStock] = useState(
    editingProduct !== null ? String(editingProduct.stock) : "0"
  );
  const [minStock, setMinStock] = useState(
    editingProduct !== null ? String(editingProduct.minStock) : "5"
  );
  const [price, setPrice] = useState(
    editingProduct !== null ? String(editingProduct.price) : "0"
  );

  const [fieldError, setFieldError] = useState<{
    field?: keyof ProductInput;
    message: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  if (!isOpen) {
    return null;
  }

  const categoryOptions = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...(editingProduct?.category ? [editingProduct.category] : []),
    ])
  );

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(null);

    const normalizedSku = sku.trim().toUpperCase();
    const trimmedName = name.trim();
    const trimmedCategory = category.trim();
    const parsedStock = Number(stock);
    const parsedMinStock = Number(minStock);
    const parsedPrice = Number(price);

    if (!normalizedSku) {
      setFieldError({ field: "sku", message: "Kode SKU wajib diisi." });
      return;
    }
    if (normalizedSku.length < 3) {
      setFieldError({
        field: "sku",
        message: "Kode SKU minimal 3 karakter.",
      });
      return;
    }

    const isDuplicateLocal = existingSkus.some(
      (itemSku) =>
        itemSku.toUpperCase() === normalizedSku &&
        itemSku.toUpperCase() !== editingProduct?.sku.toUpperCase()
    );
    if (isDuplicateLocal) {
      setFieldError({
        field: "sku",
        message: `Kode SKU "${normalizedSku}" sudah digunakan oleh barang lain.`,
      });
      return;
    }

    if (!trimmedName) {
      setFieldError({ field: "name", message: "Nama barang wajib diisi." });
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setFieldError({
        field: "stock",
        message: "Stok harus berupa bilangan bulat minimal 0.",
      });
      return;
    }
    if (!Number.isInteger(parsedMinStock) || parsedMinStock < 0) {
      setFieldError({
        field: "minStock",
        message: "Batas minimum harus berupa bilangan bulat minimal 0.",
      });
      return;
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
      setFieldError({
        field: "price",
        message: "Harga satuan harus berupa bilangan bulat minimal 0.",
      });
      return;
    }

    const payload: ProductInput = {
      sku: normalizedSku,
      name: trimmedName,
      category: trimmedCategory,
      stock: parsedStock,
      minStock: parsedMinStock,
      price: parsedPrice,
    };

    startTransition(async () => {
      const result = editingProduct
        ? await updateProduct(editingProduct.id, payload)
        : await createProduct(payload);

      if (!result.success) {
        const message = result.error ?? "Gagal menyimpan data barang.";
        setFieldError({ field: result.field, message });
        onError(message);
        return;
      }

      onSuccess(
        result.message ??
          (isEditing
            ? "Data barang berhasil diperbarui."
            : "Barang baru berhasil ditambahkan.")
      );
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="product-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {isEditing ? "Edit Data Barang" : "Tambah Barang Baru"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEditing
                ? "Perbarui informasi inventaris dan batas stok minimum."
                : "Lengkapi detail barang untuk dicatat ke dalam inventaris."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors disabled:opacity-50"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {fieldError && !fieldError.field && (
            <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{fieldError.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="product-sku"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Kode SKU
              </label>
              <input
                id="product-sku"
                type="text"
                value={sku}
                onChange={(e) => {
                  setSku(e.target.value);
                  if (fieldError?.field === "sku") setFieldError(null);
                }}
                placeholder="Contoh: SKU-ELK-007"
                className={`w-full rounded-lg border px-3 py-2 text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                  fieldError?.field === "sku"
                    ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                    : "border-slate-200 focus:border-slate-900 focus:ring-slate-900/10"
                }`}
              />
              {fieldError?.field === "sku" && (
                <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{fieldError.message}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="product-category"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Kategori
              </label>
              <select
                id="product-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                {categoryOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="product-name"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Nama Barang
            </label>
            <input
              id="product-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldError?.field === "name") setFieldError(null);
              }}
              placeholder="Contoh: Monitor Dell P2423D 24 Inch"
              className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                fieldError?.field === "name"
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                  : "border-slate-200 focus:border-slate-900 focus:ring-slate-900/10"
              }`}
            />
            {fieldError?.field === "name" && (
              <p className="mt-1 text-xs text-rose-600 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldError.message}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="product-stock"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Stok Awal (Unit)
              </label>
              <input
                id="product-stock"
                type="number"
                min={0}
                step={1}
                value={stock}
                onChange={(e) => {
                  setStock(e.target.value);
                  if (fieldError?.field === "stock") setFieldError(null);
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  fieldError?.field === "stock"
                    ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                    : "border-slate-200 focus:border-slate-900 focus:ring-slate-900/10"
                }`}
              />
              {fieldError?.field === "stock" && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldError.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="product-min-stock"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Batas Minimum
              </label>
              <input
                id="product-min-stock"
                type="number"
                min={0}
                step={1}
                value={minStock}
                onChange={(e) => {
                  setMinStock(e.target.value);
                  if (fieldError?.field === "minStock") setFieldError(null);
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  fieldError?.field === "minStock"
                    ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                    : "border-slate-200 focus:border-slate-900 focus:ring-slate-900/10"
                }`}
              />
              {fieldError?.field === "minStock" && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldError.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="product-price"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Harga Satuan (IDR)
              </label>
              <input
                id="product-price"
                type="number"
                min={0}
                step={1000}
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (fieldError?.field === "price") setFieldError(null);
                }}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  fieldError?.field === "price"
                    ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                    : "border-slate-200 focus:border-slate-900 focus:ring-slate-900/10"
                }`}
              />
              {fieldError?.field === "price" && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldError.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isEditing ? "Simpan Perubahan" : "Simpan Barang"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
