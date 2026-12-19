import { Suspense } from "react";
import { TransactionType } from "@prisma/client";
import { AppShell } from "@/components/AppShell";
import {
  BreakdownItem,
  BudgetWarning,
  DashboardClient,
} from "@/components/DashboardClient";
import { requireAuth } from "@/lib/auth-guard";
import { getCycleRange } from "@/lib/cycle";
import { prisma } from "@/lib/prisma";

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ offset?: string }>;
}) {
  await requireAuth();

  const resolvedParams = await searchParams;
  const parsedOffset = Number(resolvedParams.offset ?? "0");
  const cycleOffset = Number.isFinite(parsedOffset) ? Math.trunc(parsedOffset) : 0;

  const [
    settings,
    allIncomeAgg,
    allExpenseAgg,
    allocatedAgg,
    categories,
    categoryBudgets,
    paymentMethods,
    places,
  ] = await Promise.all([
    prisma.appSettings.findUnique({ where: { id: 1 } }),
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
    prisma.category.findMany({
      include: { items: { orderBy: { name: "asc" } } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.categoryBudget.findMany({
      include: { category: { select: { id: true, name: true } } },
    }),
    prisma.paymentMethod.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.place.findMany({ orderBy: { name: "asc" } }),
  ]);

  const cycleStartDay = settings?.cycleStartDay ?? 1;
  const { start, end, label } = getCycleRange(cycleStartDay, new Date(), cycleOffset);

  const cycleTransactions = await prisma.transaction.findMany({
    where: {
      date: { gte: start, lt: end },
    },
    include: {
      category: { select: { id: true, name: true, color: true } },
      item: { select: { id: true, name: true } },
      place: { select: { id: true, name: true } },
      paymentMethod: { select: { id: true, name: true } },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  const totalBalance =
    (allIncomeAgg._sum.amount ?? 0) - (allExpenseAgg._sum.amount ?? 0);
  const totalAllocated = allocatedAgg._sum.amount ?? 0;

  let cycleIncome = 0;
  let cycleExpense = 0;

  const pmMap = new Map<string, BreakdownItem>();
  const catMap = new Map<string, BreakdownItem>();
  const catSpentById = new Map<string, number>();
  const placeMap = new Map<string, BreakdownItem>();

  for (const tx of cycleTransactions) {
    if (tx.type === TransactionType.INCOME) {
      cycleIncome += tx.amount;
      continue;
    }

    cycleExpense += tx.amount;
    if (tx.categoryId) {
      catSpentById.set(
        tx.categoryId,
        (catSpentById.get(tx.categoryId) ?? 0) + tx.amount,
      );
    }

    const pmLabel = tx.paymentMethod?.name ?? "Tidak dicatat";
    const pmCurr = pmMap.get(pmLabel) ?? { label: pmLabel, amount: 0, count: 0 };
    pmCurr.amount += tx.amount;
    pmCurr.count += 1;
    pmMap.set(pmLabel, pmCurr);

    const catLabel = tx.category?.name ?? "Tanpa Kategori";
    const catCurr = catMap.get(catLabel) ?? {
      label: catLabel,
      amount: 0,
      count: 0,
      color: tx.category?.color,
    };
    catCurr.amount += tx.amount;
    catCurr.count += 1;
    catMap.set(catLabel, catCurr);

    if (tx.place?.name) {
      const placeCurr = placeMap.get(tx.place.name) ?? {
        label: tx.place.name,
        amount: 0,
        count: 0,
      };
      placeCurr.amount += tx.amount;
      placeCurr.count += 1;
      placeMap.set(tx.place.name, placeCurr);
    }
  }

  const budgetWarnings: BudgetWarning[] = [];
  if (settings?.monthlyBudgetLimit && settings.monthlyBudgetLimit > 0) {
    const pct = Math.round((cycleExpense / settings.monthlyBudgetLimit) * 100);
    if (pct >= 80) {
      budgetWarnings.push({
        label: "Total Siklus",
        pct,
        over: pct >= 100,
      });
    }
  }
  for (const cb of categoryBudgets) {
    const spent = catSpentById.get(cb.categoryId) ?? 0;
    const pct = Math.round((spent / cb.limit) * 100);
    if (pct >= 80) {
      budgetWarnings.push({
        label: cb.category.name,
        pct,
        over: pct >= 100,
      });
    }
  }

  const sortDesc = (a: BreakdownItem, b: BreakdownItem) => b.amount - a.amount;

  return (
    <AppShell>
      <DashboardClient
        totalBalance={totalBalance}
        totalAllocated={totalAllocated}
        cycleIncome={cycleIncome}
        cycleExpense={cycleExpense}
        cycleLabel={label}
        cycleOffset={cycleOffset}
        budgetWarnings={budgetWarnings}
        byPaymentMethod={[...pmMap.values()].sort(sortDesc)}
        byCategory={[...catMap.values()].sort(sortDesc).slice(0, 8)}
        byPlace={[...placeMap.values()].sort(sortDesc).slice(0, 8)}
        recentTransactions={cycleTransactions.slice(0, 8).map((tx) => ({
          ...tx,
          date: tx.date.toISOString(),
        }))}
        categories={categories}
        paymentMethods={paymentMethods}
        places={places}
      />
    </AppShell>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ offset?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950">
          Memuat dashboard...
        </div>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
