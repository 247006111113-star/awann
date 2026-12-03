"use client";

import { useTransition } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import { deleteProduct } from "@/app/actions";
import type { ProductRecord } from "@/lib/inventory";

interface DeleteConfirmModalProps {
  product: ProductRecord | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function DeleteConfirmModal({
  product,
  onClose,
  onSuccess,
  onError,
}: DeleteConfirmModalProps) {
  const [isPending, startTransition] = useTransition();

  if (!product) {
    return null;
  }

  function handleConfirmDelete() {
    if (!product) return;
    startTransition(async () => {
      const result = await deleteProduct(product.id);
      if (!result.success) {
        onError(result.error ?? "Gagal menghapus barang.");
        return;
      }
      onSuccess(result.message ?? "Barang berhasil dihapus.");
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between px-6 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 border border-rose-200">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="delete-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                Hapus Barang Inventaris
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors disabled:opacity-50"
            aria-label="Tutup konfirmasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-3">
          <p className="text-sm text-slate-600 leading-relaxed">
            Apakah Anda yakin ingin menghapus{" "}
            <span className="font-semibold text-slate-900">{product.name}</span>{" "}
            (<span className="font-mono text-xs">{product.sku}</span>) dari
            daftar inventaris?
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-6 py-4 mt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 transition-colors disabled:opacity-60"
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Hapus Barang</span>
          </button>
        </div>
      </div>
    </div>
  );
}
