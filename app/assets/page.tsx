import { Suspense } from "react";
import { TransactionType } from "@prisma/client";
import { AppShell } from "@/components/AppShell";
import { AssetsClient } from "@/components/AssetsClient";
import { requireAuth } from "@/lib/auth-guard";
import { toJakartaDateInputValue } from "@/lib/cycle";
import { prisma } from "@/lib/prisma";

async function AssetsContent() {
  await requireAuth();

  const [assets, snapshots, allIncomeAgg, allExpenseAgg, allocatedAgg] =
    await Promise.all([
      prisma.asset.findMany({
        orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
      }),
      prisma.assetSnapshot.findMany({
        include: {
          items: {
            include: {
              asset: { select: { id: true, name: true, category: true } },
            },
          },
        },
        orderBy: { monthKey: "asc" },
      }),
      prisma.transaction.aggregate({
        where: { type: TransactionType.INCOME },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { type: TransactionType.EXPENSE },
        _sum: { amount: true },
      }),
      prisma.savingAllocation.aggregate({
        _sum: { amount: true },
      }),
    ]);

  const currentMonthKey = toJakartaDateInputValue(new Date()).slice(0, 7);
  const appBalanceRef =
    (allIncomeAgg._sum.amount ?? 0) - (allExpenseAgg._sum.amount ?? 0);
  const appAllocatedRef = allocatedAgg._sum.amount ?? 0;

  return (
    <AppShell>
      <AssetsClient
        initialAssets={assets}
        initialSnapshots={snapshots.map((s) => ({
          id: s.id,
          monthKey: s.monthKey,
          note: s.note,
          totalValue: s.totalValue,
          items: s.items,
        }))}
        currentMonthKey={currentMonthKey}
        appBalanceRef={appBalanceRef}
        appAllocatedRef={appAllocatedRef}
      />
    </AppShell>
  );
}

export default function AssetsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950">
          Memuat aset finansial...
        </div>
      }
    >
      <AssetsContent />
    </Suspense>
  );
}

