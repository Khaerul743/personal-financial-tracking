import { Suspense } from "react";
import { TransactionType } from "@prisma/client";
import { AppShell } from "@/components/AppShell";
import { BudgetClient } from "@/components/BudgetClient";
import { requireAuth } from "@/lib/auth-guard";
import { getCycleRange } from "@/lib/cycle";
import { prisma } from "@/lib/prisma";

async function BudgetContent() {
  await requireAuth();

  const [settings, expenseCategories] = await Promise.all([
    prisma.appSettings.findUnique({ where: { id: 1 } }),
    prisma.category.findMany({
      where: { type: TransactionType.EXPENSE },
      include: { budget: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  const cycleStartDay = settings?.cycleStartDay ?? 1;
  const { start, end, label } = getCycleRange(cycleStartDay, new Date(), 0);

  const cycleExpenseGrouped = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      type: TransactionType.EXPENSE,
      date: { gte: start, lt: end },
    },
    _sum: { amount: true },
  });

  const spentByCategory = new Map<string, number>();
  let cycleExpense = 0;
  for (const row of cycleExpenseGrouped) {
    const amt = row._sum.amount ?? 0;
    cycleExpense += amt;
    if (row.categoryId) {
      spentByCategory.set(row.categoryId, amt);
    }
  }

  const categoryRows = expenseCategories.map((cat) => ({
    categoryId: cat.id,
    categoryName: cat.name,
    color: cat.color,
    limit: cat.budget?.limit ?? null,
    spent: spentByCategory.get(cat.id) ?? 0,
  }));

  return (
    <AppShell>
      <BudgetClient
        cycleLabel={label}
        cycleExpense={cycleExpense}
        monthlyBudgetLimit={settings?.monthlyBudgetLimit ?? null}
        categoryRows={categoryRows}
      />
    </AppShell>
  );
}

export default function BudgetPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950">
          Memuat anggaran...
        </div>
      }
    >
      <BudgetContent />
    </Suspense>
  );
}
