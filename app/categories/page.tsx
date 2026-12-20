import { Suspense } from "react";
import { TransactionType } from "@prisma/client";
import { AppShell } from "@/components/AppShell";
import { CategoriesClient } from "@/components/CategoriesClient";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

async function CategoriesContent() {
  await requireAuth();

  const [categories, places] = await Promise.all([
    prisma.category.findMany({
      where: { type: TransactionType.EXPENSE },
      include: {
        items: { orderBy: { name: "asc" } },
        _count: { select: { transactions: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.place.findMany({
      include: { _count: { select: { transactions: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <AppShell>
      <CategoriesClient
        initialCategories={categories}
        initialPlaces={places}
      />
    </AppShell>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950">
          Memuat kategori...
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}

