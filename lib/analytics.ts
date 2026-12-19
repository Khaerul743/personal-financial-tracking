import { TransactionType } from "@prisma/client";
import { formatIDR, getCycleRange } from "./cycle";
import { prisma } from "./prisma";

export interface CycleTrendPoint {
  label: string;
  shortLabel: string;
  income: number;
  expense: number;
}

export interface DailySpendPoint {
  dayLabel: string;
  amount: number;
}

export interface RankedMetric {
  name: string;
  amount: number;
  count: number;
  color?: string | null;
}

export interface FinancialInsight {
  id: string;
  tone: "info" | "warn" | "success";
  title: string;
  detail: string;
}

export interface AnalyticsPayload {
  activeCycleLabel: string;
  currentExpense: number;
  previousExpense: number;
  expenseDeltaPct: number | null;
  currentIncome: number;
  avgDailyExpense: number;
  cycleTrends: CycleTrendPoint[];
  dailyTrends: DailySpendPoint[];
  topCategories: RankedMetric[];
  topItemsBySpend: RankedMetric[];
  topItemsByFreq: RankedMetric[];
  topPlaces: RankedMetric[];
  byPaymentMethod: RankedMetric[];
  insights: FinancialInsight[];
}

export async function getAnalyticsData(): Promise<AnalyticsPayload> {
  const settings = await prisma.appSettings.findUnique({
    where: { id: 1 },
    select: { cycleStartDay: true, monthlyBudgetLimit: true },
  });
  const cycleStartDay = settings?.cycleStartDay ?? 1;
  const now = new Date();

  // Build 6-cycle window: offset -5 .. 0
  const cycles = Array.from({ length: 6 }, (_, idx) => {
    const offset = idx - 5;
    return {
      offset,
      ...getCycleRange(cycleStartDay, now, offset),
    };
  });

  const earliestStart = cycles[0].start;
  const latestEnd = cycles[cycles.length - 1].end;

  const transactions = await prisma.transaction.findMany({
    where: {
      date: { gte: earliestStart, lt: latestEnd },
    },
    include: {
      category: { select: { name: true, color: true } },
      item: { select: { name: true } },
      place: { select: { name: true } },
      paymentMethod: { select: { name: true } },
    },
    orderBy: { date: "asc" },
  });

  const cycleTrends: CycleTrendPoint[] = cycles.map((c) => {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.date >= c.start && tx.date < c.end) {
        if (tx.type === TransactionType.INCOME) income += tx.amount;
        else expense += tx.amount;
      }
    }
    const shortFmt = new Intl.DateTimeFormat("id-ID", {
      month: "short",
      timeZone: "Asia/Jakarta",
    });
    return {
      label: c.label,
      shortLabel: shortFmt.format(c.start),
      income,
      expense,
    };
  });

  const activeCycle = cycles[cycles.length - 1];
  const prevCycle = cycles[cycles.length - 2];

  const activeTxs = transactions.filter(
    (tx) => tx.date >= activeCycle.start && tx.date < activeCycle.end,
  );
  const prevExpense = cycleTrends[cycleTrends.length - 2]?.expense ?? 0;
  const currentExpense = cycleTrends[cycleTrends.length - 1]?.expense ?? 0;
  const currentIncome = cycleTrends[cycleTrends.length - 1]?.income ?? 0;

  const expenseDeltaPct =
    prevExpense > 0
      ? Math.round(((currentExpense - prevExpense) / prevExpense) * 100)
      : null;

  // Daily trends in active cycle
  const dailyMap = new Map<string, number>();
  const dayFmt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Jakarta",
  });

  const catMap = new Map<string, RankedMetric>();
  const itemMap = new Map<string, RankedMetric>();
  const placeMap = new Map<string, RankedMetric>();
  const pmMap = new Map<string, RankedMetric>();

  let smallExpenseTotal = 0;
  let smallExpenseCount = 0;

  for (const tx of activeTxs) {
    if (tx.type !== TransactionType.EXPENSE) continue;

    const dayKey = dayFmt.format(tx.date);
    dailyMap.set(dayKey, (dailyMap.get(dayKey) ?? 0) + tx.amount);

    if (tx.amount <= 25000) {
      smallExpenseTotal += tx.amount;
      smallExpenseCount += 1;
    }

    const catName = tx.category?.name ?? "Tanpa Kategori";
    const catCurr = catMap.get(catName) ?? {
      name: catName,
      amount: 0,
      count: 0,
      color: tx.category?.color,
    };
    catCurr.amount += tx.amount;
    catCurr.count += 1;
    catMap.set(catName, catCurr);

    if (tx.item?.name) {
      const itemCurr = itemMap.get(tx.item.name) ?? {
        name: tx.item.name,
        amount: 0,
        count: 0,
      };
      itemCurr.amount += tx.amount;
      itemCurr.count += 1;
      itemMap.set(tx.item.name, itemCurr);
    }

    if (tx.place?.name) {
      const placeCurr = placeMap.get(tx.place.name) ?? {
        name: tx.place.name,
        amount: 0,
        count: 0,
      };
      placeCurr.amount += tx.amount;
      placeCurr.count += 1;
      placeMap.set(tx.place.name, placeCurr);
    }

    const pmName = tx.paymentMethod?.name ?? "Tidak dicatat";
    const pmCurr = pmMap.get(pmName) ?? { name: pmName, amount: 0, count: 0 };
    pmCurr.amount += tx.amount;
    pmCurr.count += 1;
    pmMap.set(pmName, pmCurr);
  }

  const dailyTrends: DailySpendPoint[] = [...dailyMap.entries()].map(
    ([dayLabel, amount]) => ({ dayLabel, amount }),
  );

  const daysElapsed = Math.max(
    1,
    Math.ceil(
      (Math.min(now.getTime(), activeCycle.end.getTime()) -
        activeCycle.start.getTime()) /
        (1000 * 60 * 60 * 24),
    ),
  );
  const avgDailyExpense = Math.round(currentExpense / daysElapsed);

  const byAmountDesc = (a: RankedMetric, b: RankedMetric) => b.amount - a.amount;
  const byFreqDesc = (a: RankedMetric, b: RankedMetric) =>
    b.count - a.count || b.amount - a.amount;

  const topCategories = [...catMap.values()].sort(byAmountDesc);
  const topItemsBySpend = [...itemMap.values()].sort(byAmountDesc).slice(0, 8);
  const topItemsByFreq = [...itemMap.values()].sort(byFreqDesc).slice(0, 8);
  const topPlaces = [...placeMap.values()].sort(byAmountDesc).slice(0, 8);
  const byPaymentMethod = [...pmMap.values()].sort(byAmountDesc);

  // Rule-based Financial Insights
  const insights: FinancialInsight[] = [];

  if (expenseDeltaPct !== null) {
    if (expenseDeltaPct > 15) {
      insights.push({
        id: "delta-up",
        tone: "warn",
        title: `Pengeluaran naik ${expenseDeltaPct}% dibanding siklus lalu`,
        detail: `Siklus ini ${formatIDR(currentExpense)} dibanding ${formatIDR(prevExpense)} di siklus sebelumnya (${prevCycle.label}).`,
      });
    } else if (expenseDeltaPct < -10) {
      insights.push({
        id: "delta-down",
        tone: "success",
        title: `Pengeluaran turun ${Math.abs(expenseDeltaPct)}% dibanding siklus lalu`,
        detail: `Bagus! Kamu lebih hemat ${formatIDR(prevExpense - currentExpense)} dibanding siklus sebelumnya.`,
      });
    }
  }

  if (topCategories[0] && currentExpense > 0) {
    const topCat = topCategories[0];
    const pct = Math.round((topCat.amount / currentExpense) * 100);
    insights.push({
      id: "top-category",
      tone: pct >= 50 ? "warn" : "info",
      title: `Kategori terbesar: ${topCat.name} (${pct}%)`,
      detail: `Menghabiskan ${formatIDR(topCat.amount)} dari ${topCat.count} transaksi pada siklus ini.`,
    });
  }

  if (smallExpenseCount >= 5 && currentExpense > 0) {
    const smallPct = Math.round((smallExpenseTotal / currentExpense) * 100);
    insights.push({
      id: "small-expenses",
      tone: smallPct >= 35 ? "warn" : "info",
      title: `Akumulasi jajan/transaksi kecil (≤ Rp 25rb): ${formatIDR(smallExpenseTotal)}`,
      detail: `Terjadi ${smallExpenseCount} kali dan menyumbang ${smallPct}% dari total pengeluaranmu siklus ini.`,
    });
  }

  if (topPlaces[0]) {
    const p = topPlaces[0];
    insights.push({
      id: "top-place",
      tone: "info",
      title: `Tempat paling boros: ${p.name}`,
      detail: `Total ${formatIDR(p.amount)} dari ${p.count} kali kunjungan di siklus ini.`,
    });
  }

  if (currentIncome > 0 && currentExpense > currentIncome) {
    insights.push({
      id: "deficit",
      tone: "warn",
      title: "Pengeluaran melebihi pemasukan siklus ini",
      detail: `Defisit sebesar ${formatIDR(currentExpense - currentIncome)}. Pertimbangkan menahan pengeluaran non-esensial.`,
    });
  } else if (insights.length === 0) {
    insights.push({
      id: "empty",
      tone: "info",
      title: "Terus catat transaksimu",
      detail:
        "Semakin rutin transaksi dicatat beserta item & tempatnya, semakin akurat analisis pola pengeluaranmu.",
    });
  }

  return {
    activeCycleLabel: activeCycle.label,
    currentExpense,
    previousExpense: prevExpense,
    expenseDeltaPct,
    currentIncome,
    avgDailyExpense,
    cycleTrends,
    dailyTrends,
    topCategories,
    topItemsBySpend,
    topItemsByFreq,
    topPlaces,
    byPaymentMethod,
    insights,
  };
}

