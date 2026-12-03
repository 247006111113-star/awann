import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const seedProducts = [
  {
    sku: "SKU-ELK-001",
    name: "Laptop Dell Latitude 5440",
    category: "Elektronik",
    stock: 12,
    minStock: 5,
    price: 18500000,
  },
  {
    sku: "SKU-MON-002",
    name: "Monitor LG UltraSharp 27 Inch",
    category: "Elektronik",
    stock: 4,
    minStock: 5,
    price: 4250000,
  },
  {
    sku: "SKU-PRF-003",
    name: "Keyboard Mekanik Keychron K2",
    category: "Periferal",
    stock: 18,
    minStock: 6,
    price: 1350000,
  },
  {
    sku: "SKU-PRF-004",
    name: "Mouse Logitech MX Master 3S",
    category: "Periferal",
    stock: 0,
    minStock: 5,
    price: 1590000,
  },
  {
    sku: "SKU-JRN-005",
    name: "Router MikroTik hAP ax3",
    category: "Jaringan",
    stock: 3,
    minStock: 4,
    price: 2150000,
  },
  {
    sku: "SKU-FRN-006",
    name: "Kursi Ergonomis Aeron Work",
    category: "Furnitur Kantor",
    stock: 7,
    minStock: 3,
    price: 9800000,
  },
];

async function main() {
  for (const product of seedProducts) {
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {
        name: product.name,
        category: product.category,
        stock: product.stock,
        minStock: product.minStock,
        price: product.price,
      },
      create: product,
    });
  }
  console.log(`Seeded ${seedProducts.length} products successfully.`);
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
