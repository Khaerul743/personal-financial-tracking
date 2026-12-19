import { TransactionType } from "@prisma/client";
import { prisma } from "./prisma";

const DEFAULT_PAYMENT_METHODS = [
  { name: "GoPay", type: "EWALLET", sortOrder: 1 },
  { name: "BCA", type: "BANK", sortOrder: 2 },
  { name: "BNI", type: "BANK", sortOrder: 3 },
  { name: "BRI", type: "BANK", sortOrder: 4 },
];

const DEFAULT_EXPENSE_CATEGORIES: Array<{
  name: string;
  color: string;
  items: string[];
}> = [
  {
    name: "Makanan & Minuman",
    color: "#f97316",
    items: [
      "Warteg",
      "Nasi Padang",
      "Ayam Geprek",
      "Mie Ayam",
      "Kopi",
      "Air Mineral",
      "Jajanan",
    ],
  },
  {
    name: "Kebutuhan Kos",
    color: "#0ea5e9",
    items: ["Sabun", "Sampo", "Deterjen", "Tisu", "Perlengkapan Mandi", "Perlengkapan Kamar"],
  },
  {
    name: "Transportasi",
    color: "#8b5cf6",
    items: ["Bensin", "Parkir", "Ojek Online", "Transportasi Umum"],
  },
  {
    name: "Laundry",
    color: "#06b6d4",
    items: ["Laundry Kiloan", "Setrika"],
  },
  {
    name: "Pendidikan & Kuliah",
    color: "#3b82f6",
    items: ["Fotokopi", "Print", "Alat Tulis", "Buku", "Kebutuhan Tugas"],
  },
  {
    name: "Komunikasi & Digital",
    color: "#6366f1",
    items: ["Paket Internet", "Pulsa", "Langganan Aplikasi"],
  },
  {
    name: "Hiburan & Lifestyle",
    color: "#ec4899",
    items: ["Nongkrong", "Nonton", "Gym", "Boxing", "Hiburan Lainnya"],
  },
  {
    name: "Lainnya",
    color: "#64748b",
    items: ["Kebutuhan Mendadak"],
  },
];

const DEFAULT_INCOME_CATEGORIES = [
  { name: "Orang Tua", color: "#10b981" },
  { name: "Stipend Magang", color: "#14b8a6" },
  { name: "Pemasukan Lainnya", color: "#22c55e" },
];

let seededInProcess = false;

export async function ensureSeeded(): Promise<void> {
  if (seededInProcess) return;

  await prisma.appSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, cycleStartDay: 1, currency: "IDR" },
  });

  const methodCount = await prisma.paymentMethod.count();
  if (methodCount === 0) {
    await prisma.paymentMethod.createMany({
      data: DEFAULT_PAYMENT_METHODS,
      skipDuplicates: true,
    });
  }

  const categoryCount = await prisma.category.count();
  if (categoryCount === 0) {
    for (let i = 0; i < DEFAULT_EXPENSE_CATEGORIES.length; i++) {
      const cat = DEFAULT_EXPENSE_CATEGORIES[i];
      await prisma.category.create({
        data: {
          name: cat.name,
          type: TransactionType.EXPENSE,
          color: cat.color,
          sortOrder: i + 1,
          items: {
            create: cat.items.map((name) => ({ name })),
          },
        },
      });
    }

    for (let i = 0; i < DEFAULT_INCOME_CATEGORIES.length; i++) {
      const cat = DEFAULT_INCOME_CATEGORIES[i];
      await prisma.category.create({
        data: {
          name: cat.name,
          type: TransactionType.INCOME,
          color: cat.color,
          sortOrder: i + 1,
        },
      });
    }
  }

  seededInProcess = true;
}

