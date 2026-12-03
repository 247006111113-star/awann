"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface ProductInput {
  sku: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  price: number;
}

export interface ActionResult<T = unknown> {
  success: boolean;
  message?: string;
  error?: string;
  field?: keyof ProductInput;
  data?: T;
}

function validateProductInput(input: ProductInput): {
  valid: true;
  data: ProductInput;
} | {
  valid: false;
  error: string;
  field?: keyof ProductInput;
} {
  const sku = input.sku.trim().toUpperCase();
  const name = input.name.trim();
  const category = input.category.trim();
  const stock = Number(input.stock);
  const minStock = Number(input.minStock);
  const price = Number(input.price);

  if (!sku) {
    return { valid: false, error: "Kode SKU wajib diisi.", field: "sku" };
  }
  if (sku.length < 3 || sku.length > 32) {
    return {
      valid: false,
      error: "Kode SKU harus terdiri dari 3 hingga 32 karakter.",
      field: "sku",
    };
  }
  if (!name) {
    return { valid: false, error: "Nama barang wajib diisi.", field: "name" };
  }
  if (!category) {
    return { valid: false, error: "Kategori wajib dipilih.", field: "category" };
  }
  if (!Number.isInteger(stock) || stock < 0) {
    return {
      valid: false,
      error: "Stok harus berupa bilangan bulat non-negatif.",
      field: "stock",
    };
  }
  if (!Number.isInteger(minStock) || minStock < 0) {
    return {
      valid: false,
      error: "Batas minimum stok harus berupa bilangan bulat non-negatif.",
      field: "minStock",
    };
  }
  if (!Number.isInteger(price) || price < 0) {
    return {
      valid: false,
      error: "Harga satuan harus berupa bilangan bulat non-negatif.",
      field: "price",
    };
  }

  return {
    valid: true,
    data: { sku, name, category, stock, minStock, price },
  };
}

export async function createProduct(input: ProductInput): Promise<ActionResult> {
  const validation = validateProductInput(input);
  if (!validation.valid) {
    return {
      success: false,
      error: validation.error,
      field: validation.field,
    };
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { sku: validation.data.sku },
      select: { id: true },
    });

    if (existing) {
      return {
        success: false,
        error: `Kode SKU "${validation.data.sku}" sudah terdaftar.`,
        field: "sku",
      };
    }

    const product = await prisma.product.create({
      data: validation.data,
    });

    revalidatePath("/");
    return {
      success: true,
      message: `Barang "${product.name}" berhasil ditambahkan.`,
      data: product,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        error: `Kode SKU "${validation.data.sku}" sudah terdaftar.`,
        field: "sku",
      };
    }
    console.error("createProduct error:", error);
    return {
      success: false,
      error: "Terjadi kesalahan saat menambahkan barang.",
    };
  }
}

export async function updateProduct(
  id: string,
  input: ProductInput
): Promise<ActionResult> {
  if (!id) {
    return { success: false, error: "ID barang tidak valid." };
  }

  const validation = validateProductInput(input);
  if (!validation.valid) {
    return {
      success: false,
      error: validation.error,
      field: validation.field,
    };
  }

  try {
    const duplicateSku = await prisma.product.findFirst({
      where: {
        sku: validation.data.sku,
        NOT: { id },
      },
      select: { id: true },
    });

    if (duplicateSku) {
      return {
        success: false,
        error: `Kode SKU "${validation.data.sku}" sudah digunakan barang lain.`,
        field: "sku",
      };
    }

    const product = await prisma.product.update({
      where: { id },
      data: validation.data,
    });

    revalidatePath("/");
    return {
      success: true,
      message: `Data "${product.name}" berhasil diperbarui.`,
      data: product,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        error: `Kode SKU "${validation.data.sku}" sudah digunakan barang lain.`,
        field: "sku",
      };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return {
        success: false,
        error: "Barang tidak ditemukan.",
      };
    }
    console.error("updateProduct error:", error);
    return {
      success: false,
      error: "Terjadi kesalahan saat memperbarui barang.",
    };
  }
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  if (!id) {
    return { success: false, error: "ID barang tidak valid." };
  }

  try {
    const deleted = await prisma.product.delete({
      where: { id },
    });

    revalidatePath("/");
    return {
      success: true,
      message: `Barang "${deleted.name}" berhasil dihapus.`,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return {
        success: false,
        error: "Barang tidak ditemukan atau sudah dihapus.",
      };
    }
    console.error("deleteProduct error:", error);
    return {
      success: false,
      error: "Terjadi kesalahan saat menghapus barang.",
    };
  }
}

export async function adjustStock(
  id: string,
  delta: number
): Promise<ActionResult<{ stock: number }>> {
  if (!id || !Number.isInteger(delta) || delta === 0) {
    return { success: false, error: "Parameter penyesuaian stok tidak valid." };
  }

  try {
    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true, name: true, stock: true },
    });

    if (!existing) {
      return { success: false, error: "Barang tidak ditemukan." };
    }

    const nextStock = existing.stock + delta;
    if (nextStock < 0) {
      return {
        success: false,
        error: "Stok tidak boleh kurang dari 0.",
      };
    }

    const updated = await prisma.product.update({
      where: { id },
      data: { stock: nextStock },
      select: { stock: true },
    });

    revalidatePath("/");
    return {
      success: true,
      message: `Stok "${existing.name}" diperbarui menjadi ${updated.stock} unit.`,
      data: { stock: updated.stock },
    };
  } catch (error) {
    console.error("adjustStock error:", error);
    return {
      success: false,
      error: "Gagal menyesuaikan stok barang.",
    };
  }
}
