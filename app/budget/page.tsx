import { Suspense } from "react";
import { TransactionType } from "@prisma/client";
import { AppShell } from "@/components/AppShell";
import { BudgetClient } from "@/components/BudgetClient";
import { requireAuth } from "@/lib/auth-guard";
import { getCycleRange } from "@/lib/cycle";
import { prisma } from "@/lib/prisma";

async function BudgetContent() {
  await requireAuth();

  const [settings, allIncomeAgg, allExpenseAgg, expenseCategories, savingGoals] =
    await Promise.all([
      prisma.appSettings.findUnique({ where: { id: 1 } }),
      prisma.transaction.aggregate({
        where: { type: TransactionType.INCOME },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { type: TransactionType.EXPENSE },
        _sum: { amount: true },
      }),
      prisma.category.findMany({
        where: { type: TransactionType.EXPENSE },
        include: { budget: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      prisma.savingGoal.findMany({
        include: {
          allocations: { orderBy: [{ date: "desc" }, { createdAt: "desc" }] },
        },
        orderBy: [{ isCompleted: "asc" }, { createdAt: "asc" }],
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

  const totalBalance =
    (allIncomeAgg._sum.amount ?? 0) - (allExpenseAgg._sum.amount ?? 0);

  const formattedGoals = savingGoals.map((g) => {
    const savedAmount = g.allocations.reduce((sum, a) => sum + a.amount, 0);
    return {
      id: g.id,
      name: g.name,
      targetAmount: g.targetAmount,
      deadline: g.deadline ? g.deadline.toISOString() : null,
      color: g.color,
      isCompleted: g.isCompleted,
      savedAmount,
      allocations: g.allocations.map((a) => ({
        id: a.id,
        amount: a.amount,
        note: a.note,
        date: a.date.toISOString(),
      })),
    };
  });

  const totalAllocated = formattedGoals.reduce(
    (sum, g) => sum + g.savedAmount,
    0,
  );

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
        totalBalance={totalBalance}
        totalAllocated={totalAllocated}
        cycleExpense={cycleExpense}
        monthlyBudgetLimit={settings?.monthlyBudgetLimit ?? null}
        categoryRows={categoryRows}
        savingGoals={formattedGoals}
      />
    </AppShell>
  );
}

export default function BudgetPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950">
          Memuat anggaran & tabungan...
        </div>
      }
    >
      <BudgetContent />
    </Suspense>
  );
}
