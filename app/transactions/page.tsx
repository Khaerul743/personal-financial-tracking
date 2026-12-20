import { Suspense } from "react";
import { TransactionType } from "@prisma/client";
import { AppShell } from "@/components/AppShell";
import { TransactionsClient } from "@/components/TransactionsClient";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

async function TransactionsContent({
  searchParams,
}: {
  searchParams: Promise<{ method?: string }>;
}) {
  await requireAuth();

  const resolvedParams = await searchParams;
  const initialMethodFilter = resolvedParams.method ?? "";

  const [transactions, categories, paymentMethods, places] = await Promise.all([
    prisma.transaction.findMany({
      where: { type: TransactionType.EXPENSE },
      include: {
        category: { select: { id: true, name: true, color: true } },
        item: { select: { id: true, name: true } },
        place: { select: { id: true, name: true } },
        paymentMethod: { select: { id: true, name: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 300,
    }),
    prisma.category.findMany({
      where: { type: TransactionType.EXPENSE },
      include: { items: { orderBy: { name: "asc" } } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.paymentMethod.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.place.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <AppShell>
      <TransactionsClient
        initialTransactions={transactions.map((t) => ({
          ...t,
          date: t.date.toISOString(),
        }))}
        categories={categories}
        paymentMethods={paymentMethods}
        places={places}
        initialMethodFilter={initialMethodFilter}
      />
    </AppShell>
  );
}

export default function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ method?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950">
          Memuat transaksi...
        </div>
      }
    >
      <TransactionsContent searchParams={searchParams} />
    </Suspense>
  );
}
