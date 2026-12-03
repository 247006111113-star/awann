"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  Boxes,
  Layers,
  Minus,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import { adjustStock } from "@/app/actions";
import { DeleteConfirmModal } from "@/components/DeleteConfirmModal";
import { ProductModal } from "@/components/ProductModal";
import { ToastContainer, type ToastItem } from "@/components/ToastContainer";
import {
  DEFAULT_CATEGORIES,
  formatRupiah,
  getProductStatus,
  type ProductRecord,
  type ProductStatus,
} from "@/lib/inventory";

interface InventoryDashboardProps {
  products: ProductRecord[];
}

const STATUS_BADGE_STYLES: Record<ProductStatus, string> = {
  Tersedia: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Menipis: "bg-amber-50 text-amber-700 border-amber-200",
  Habis: "bg-rose-50 text-rose-700 border-rose-200",
};

const STATUS_DOT_STYLES: Record<ProductStatus, string> = {
  Tersedia: "bg-emerald-500",
  Menipis: "bg-amber-500",
  Habis: "bg-rose-500",
};

export function InventoryDashboard({ products }: InventoryDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState<"ALL" | ProductStatus>(
    "ALL"
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(
    null
  );
  const [deletingProduct, setDeletingProduct] = useState<ProductRecord | null>(
    null
  );

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const [, startStockTransition] = useTransition();

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: "success" | "error", message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const kpiStats = useMemo(() => {
    const totalSku = products.length;
    let totalUnits = 0;
    let restockCount = 0;
    let totalAssetValue = 0;

    for (const item of products) {
      totalUnits += item.stock;
      if (item.stock <= item.minStock) {
        restockCount += 1;
      }
      totalAssetValue += item.stock * item.price;
    }

    return { totalSku, totalUnits, restockCount, totalAssetValue };
  }, [products]);

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    for (const item of products) {
      if (item.category) set.add(item.category);
    }
    return Array.from(set);
  }, [products]);

  const existingSkus = useMemo(
    () => products.map((item) => item.sku),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products.filter((item) => {
      const status = getProductStatus(item.stock, item.minStock);

      if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
        return false;
      }
      if (selectedStatus !== "ALL" && status !== selectedStatus) {
        return false;
      }
      if (query) {
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesSku = item.sku.toLowerCase().includes(query);
        if (!matchesName && !matchesSku) {
          return false;
        }
      }
      return true;
    });
  }, [products, searchQuery, selectedCategory, selectedStatus]);

  function openCreateModal() {
    setEditingProduct(null);
    setModalOpen(true);
  }

  function openEditModal(product: ProductRecord) {
    setEditingProduct(product);
    setModalOpen(true);
  }

  function handleQuickStockAdjust(product: ProductRecord, delta: number) {
    if (delta < 0 && product.stock <= 0) {
      return;
    }

    setAdjustingId(product.id);
    startStockTransition(async () => {
      const result = await adjustStock(product.id, delta);
      setAdjustingId(null);

      if (!result.success) {
        pushToast("error", result.error ?? "Gagal menyesuaikan stok.");
        return;
      }

      pushToast("success", result.message ?? "Stok berhasil diperbarui.");
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-900">
                Inventa Workspace
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Sistem Manajemen Inventaris
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Barang</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* 4 KPI Summary Cards */}
        <section
          aria-label="Ringkasan Inventaris"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Total Jenis Barang (SKU)
              </span>
              <Layers className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
              {kpiStats.totalSku}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Item terdaftar dalam katalog
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Total Stok Tersedia (Unit)
              </span>
              <Package className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
              {kpiStats.totalUnits.toLocaleString("id-ID")}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Akumulasi seluruh unit fisik
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Perlu Restock
              </span>
              <AlertTriangle className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
              {kpiStats.restockCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Stok di bawah atau sama batas minimum
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Estimasi Nilai Aset
              </span>
              <Wallet className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 truncate">
              {formatRupiah(kpiStats.totalAssetValue)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Total valuasi stok saat ini
            </p>
          </div>
        </section>

        {/* Filter & Search Toolbar + Data Table Card */}
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama barang atau kode SKU..."
                aria-label="Cari nama barang atau kode SKU"
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filter berdasarkan kategori"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="ALL">Semua Kategori</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) =>
                  setSelectedStatus(e.target.value as "ALL" | ProductStatus)
                }
                aria-label="Filter berdasarkan status"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="ALL">Semua Status</option>
                <option value="Tersedia">Tersedia</option>
                <option value="Menipis">Menipis</option>
                <option value="Habis">Habis</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">SKU</th>
                  <th className="px-5 py-3.5">Nama Barang</th>
                  <th className="px-5 py-3.5">Kategori</th>
                  <th className="px-5 py-3.5 text-right">Harga Satuan</th>
                  <th className="px-5 py-3.5 text-center">Stok</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-14 text-center text-slate-500"
                    >
                      <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                        <Package className="h-8 w-8 text-slate-300" />
                        <p className="font-medium text-slate-700">
                          Tidak ada barang yang sesuai
                        </p>
                        <p className="text-xs text-slate-500">
                          Ubah kata kunci pencarian atau filter, atau tambahkan
                          barang baru ke inventaris.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => {
                    const status = getProductStatus(
                      product.stock,
                      product.minStock
                    );
                    const isRowAdjusting = adjustingId === product.id;

                    return (
                      <tr
                        key={product.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="font-mono text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded px-2 py-0.5">
                            {product.sku}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-slate-900">
                            {product.name}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            Min. stok {product.minStock} unit
                          </div>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {product.category}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap text-right font-medium text-slate-900 tabular-nums">
                          {formatRupiah(product.price)}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickStockAdjust(product, -1)
                              }
                              disabled={isRowAdjusting || product.stock <= 0}
                              aria-label={`Kurangi stok ${product.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-10 text-center font-medium text-slate-900 tabular-nums">
                              {product.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickStockAdjust(product, 1)}
                              disabled={isRowAdjusting}
                              aria-label={`Tambah stok ${product.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_STYLES[status]}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_STYLES[status]}`}
                            />
                            {status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              aria-label={`Edit ${product.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingProduct(product)}
                              aria-label={`Hapus ${product.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-5 py-3 text-xs text-slate-500">
            <span>
              Menampilkan {filteredProducts.length} dari {products.length}{" "}
              barang
            </span>
          </div>
        </section>
      </main>

      <ProductModal
        key={editingProduct?.id ?? (modalOpen ? "new-open" : "new-closed")}
        isOpen={modalOpen}
        editingProduct={editingProduct}
        existingSkus={existingSkus}
        onClose={() => setModalOpen(false)}
        onSuccess={(msg) => pushToast("success", msg)}
        onError={(msg) => pushToast("error", msg)}
      />

      <DeleteConfirmModal
        product={deletingProduct}
        onClose={() => setDeletingProduct(null)}
        onSuccess={(msg) => pushToast("success", msg)}
        onError={(msg) => pushToast("error", msg)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
