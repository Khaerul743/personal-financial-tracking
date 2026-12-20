import { Suspense } from "react";
import { TransactionType } from "@prisma/client";
import { AppShell } from "@/components/AppShell";
import {
  BreakdownItem,
  BudgetWarning,
  DashboardClient,
  PaymentMethodBreakdown,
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

  const [settings, categories, categoryBudgets, paymentMethods, places] =
    await Promise.all([
      prisma.appSettings.findUnique({ where: { id: 1 } }),
      prisma.category.findMany({
        where: { type: TransactionType.EXPENSE },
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
  const now = new Date();
  const { start, end, label } = getCycleRange(cycleStartDay, now, cycleOffset);
  const prevCycle = getCycleRange(cycleStartDay, now, cycleOffset - 1);

  const [cycleTransactions, prevAgg] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        type: TransactionType.EXPENSE,
        date: { gte: start, lt: end },
      },
      include: {
        category: { select: { id: true, name: true, color: true } },
        item: { select: { id: true, name: true } },
        place: { select: { id: true, name: true } },
        paymentMethod: { select: { id: true, name: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
    prisma.transaction.aggregate({
      where: {
        type: TransactionType.EXPENSE,
        date: { gte: prevCycle.start, lt: prevCycle.end },
      },
      _sum: { amount: true },
    }),
  ]);

  let cycleExpense = 0;
  const pmMap = new Map<
    string,
    { id: string | null; label: string; amount: number; count: number; items: Map<string, number> }
  >();
  const catMap = new Map<string, BreakdownItem>();
  const catSpentById = new Map<string, number>();
  const placeMap = new Map<string, BreakdownItem>();

  for (const tx of cycleTransactions) {
    cycleExpense += tx.amount;
    if (tx.categoryId) {
      catSpentById.set(
        tx.categoryId,
        (catSpentById.get(tx.categoryId) ?? 0) + tx.amount,
      );
    }

    const pmKey = tx.paymentMethod?.id ?? "none";
    const pmLabel = tx.paymentMethod?.name ?? "Tidak dicatat";
    const pmCurr = pmMap.get(pmKey) ?? {
      id: tx.paymentMethod?.id ?? null,
      label: pmLabel,
      amount: 0,
      count: 0,
      items: new Map<string, number>(),
    };
    pmCurr.amount += tx.amount;
    pmCurr.count += 1;
    const itemLabel = tx.item?.name ?? tx.category?.name ?? "Lainnya";
    pmCurr.items.set(itemLabel, (pmCurr.items.get(itemLabel) ?? 0) + tx.amount);
    pmMap.set(pmKey, pmCurr);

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

  const byPaymentMethod: PaymentMethodBreakdown[] = [...pmMap.values()]
    .map((pm) => ({
      id: pm.id,
      label: pm.label,
      amount: pm.amount,
      count: pm.count,
      topItems: [...pm.items.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([name, amount]) => ({ name, amount })),
    }))
    .sort((a, b) => b.amount - a.amount);

  const prevCycleExpense = prevAgg._sum.amount ?? 0;
  const totalCycleDays = Math.max(
    1,
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
  );
  const daysElapsed = Math.max(
    1,
    Math.ceil(
      (Math.min(now.getTime(), end.getTime()) - start.getTime()) /
        (1000 * 60 * 60 * 24),
    ),
  );
  const avgDailyExpense = Math.round(cycleExpense / daysElapsed);
  const projectedCycleExpense = Math.round(avgDailyExpense * totalCycleDays);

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
        cycleExpense={cycleExpense}
        prevCycleExpense={prevCycleExpense}
        avgDailyExpense={avgDailyExpense}
        projectedCycleExpense={projectedCycleExpense}
        transactionCount={cycleTransactions.length}
        cycleLabel={label}
        cycleOffset={cycleOffset}
        budgetWarnings={budgetWarnings}
        byPaymentMethod={byPaymentMethod}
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
