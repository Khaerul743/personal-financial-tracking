import { TransactionType } from "@prisma/client";
import { formatIDR, getCycleRange } from "./cycle";
import { prisma } from "./prisma";

export interface CycleTrendPoint {
  label: string;
  shortLabel: string;
  expense: number;
}

export interface DailyComparisonPoint {
  dayIndex: number;
  currentDateLabel: string;
  previousDateLabel: string;
  currentAmount: number;
  previousAmount: number;
  currentCumulative: number;
  previousCumulative: number;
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

export interface BurnRateSummary {
  daysElapsed: number;
  totalDays: number;
  daysRemaining: number;
  projectedExpense: number;
  monthlyBudgetLimit: number | null;
  safeDailyAllowance: number | null;
}

export interface SmallLeaksSummary {
  totalAmount: number;
  count: number;
  sharePct: number;
  topItems: Array<{ name: string; amount: number; count: number }>;
}

export interface AnalyticsPayload {
  activeCycleLabel: string;
  currentExpense: number;
  previousExpense: number;
  expenseDeltaPct: number | null;
  transactionCount: number;
  avgDailyExpense: number;
  burnRate: BurnRateSummary;
  smallLeaks: SmallLeaksSummary;
  cycleTrends: CycleTrendPoint[];
  dailyComparison: DailyComparisonPoint[];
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
      type: TransactionType.EXPENSE,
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
    let expense = 0;
    for (const tx of transactions) {
      if (tx.date >= c.start && tx.date < c.end) {
        expense += tx.amount;
      }
    }
    const shortFmt = new Intl.DateTimeFormat("id-ID", {
      month: "short",
      timeZone: "Asia/Jakarta",
    });
    return {
      label: c.label,
      shortLabel: shortFmt.format(c.start),
      expense,
    };
  });

  const activeCycle = cycles[cycles.length - 1];
  const prevCycle = cycles[cycles.length - 2];

  const activeTxs = transactions.filter(
    (tx) => tx.date >= activeCycle.start && tx.date < activeCycle.end,
  );
  const prevTxs = transactions.filter(
    (tx) => tx.date >= prevCycle.start && tx.date < prevCycle.end,
  );
  const prevExpense = cycleTrends[cycleTrends.length - 2]?.expense ?? 0;
  const currentExpense = cycleTrends[cycleTrends.length - 1]?.expense ?? 0;

  const expenseDeltaPct =
    prevExpense > 0
      ? Math.round(((currentExpense - prevExpense) / prevExpense) * 100)
      : null;

  const dayFmt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Jakarta",
  });

  const DAY_MS = 24 * 60 * 60 * 1000;
  const activeTotalDays = Math.max(
    1,
    Math.round((activeCycle.end.getTime() - activeCycle.start.getTime()) / DAY_MS),
  );
  const prevTotalDays = Math.max(
    1,
    Math.round((prevCycle.end.getTime() - prevCycle.start.getTime()) / DAY_MS),
  );
  const totalCompareDays = Math.max(activeTotalDays, prevTotalDays);

  const currentDayMap = new Map<number, number>();
  const prevDayMap = new Map<number, number>();

  for (const tx of prevTxs) {
    if (tx.type !== TransactionType.EXPENSE) continue;
    const idx = Math.floor((tx.date.getTime() - prevCycle.start.getTime()) / DAY_MS) + 1;
    if (idx >= 1 && idx <= totalCompareDays) {
      prevDayMap.set(idx, (prevDayMap.get(idx) ?? 0) + tx.amount);
    }
  }

  const catMap = new Map<string, RankedMetric>();
  const itemMap = new Map<string, RankedMetric>();
  const placeMap = new Map<string, RankedMetric>();
  const pmMap = new Map<string, RankedMetric>();

  let smallExpenseTotal = 0;
  let smallExpenseCount = 0;
  const smallItemMap = new Map<string, { name: string; amount: number; count: number }>();

  for (const tx of activeTxs) {
    if (tx.type !== TransactionType.EXPENSE) continue;

    const idx = Math.floor((tx.date.getTime() - activeCycle.start.getTime()) / DAY_MS) + 1;
    if (idx >= 1 && idx <= totalCompareDays) {
      currentDayMap.set(idx, (currentDayMap.get(idx) ?? 0) + tx.amount);
    }

    if (tx.amount <= 25000) {
      smallExpenseTotal += tx.amount;
      smallExpenseCount += 1;
      const smallName =
        tx.item?.name ?? tx.description ?? tx.category?.name ?? "Lainnya";
      const prevSmall = smallItemMap.get(smallName) ?? {
        name: smallName,
        amount: 0,
        count: 0,
      };
      prevSmall.amount += tx.amount;
      prevSmall.count += 1;
      smallItemMap.set(smallName, prevSmall);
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

  const dailyComparison: DailyComparisonPoint[] = [];
  let currentRunning = 0;
  let prevRunning = 0;
  for (let dayIndex = 1; dayIndex <= totalCompareDays; dayIndex++) {
    const currentAmount = currentDayMap.get(dayIndex) ?? 0;
    const previousAmount = prevDayMap.get(dayIndex) ?? 0;
    currentRunning += currentAmount;
    prevRunning += previousAmount;

    const currDate = new Date(
      activeCycle.start.getTime() + (dayIndex - 1) * DAY_MS + 12 * 60 * 60 * 1000,
    );
    const prevDate = new Date(
      prevCycle.start.getTime() + (dayIndex - 1) * DAY_MS + 12 * 60 * 60 * 1000,
    );

    dailyComparison.push({
      dayIndex,
      currentDateLabel: dayFmt.format(currDate),
      previousDateLabel: dayFmt.format(prevDate),
      currentAmount,
      previousAmount,
      currentCumulative: currentRunning,
      previousCumulative: prevRunning,
    });
  }

  const daysElapsed = Math.max(
    1,
    Math.ceil(
      (Math.min(now.getTime(), activeCycle.end.getTime()) -
        activeCycle.start.getTime()) /
        DAY_MS,
    ),
  );
  const avgDailyExpense = Math.round(currentExpense / daysElapsed);
  const daysRemaining = Math.max(0, activeTotalDays - daysElapsed);
  const projectedExpense = Math.round(avgDailyExpense * activeTotalDays);
  const monthlyBudgetLimit = settings?.monthlyBudgetLimit ?? null;
  const safeDailyAllowance =
    monthlyBudgetLimit && daysRemaining > 0
      ? Math.max(0, Math.round((monthlyBudgetLimit - currentExpense) / daysRemaining))
      : null;

  const smallLeaks: SmallLeaksSummary = {
    totalAmount: smallExpenseTotal,
    count: smallExpenseCount,
    sharePct:
      currentExpense > 0
        ? Math.round((smallExpenseTotal / currentExpense) * 100)
        : 0,
    topItems: [...smallItemMap.values()]
      .sort((a, b) => b.amount - a.amount || b.count - a.count)
      .slice(0, 3),
  };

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

  if (insights.length === 0) {
    insights.push({
      id: "empty",
      tone: "info",
      title: "Terus catat pengeluaranmu",
      detail:
        "Semakin rutin pengeluaran dicatat beserta metode pembayaran, item & tempatnya, semakin akurat analisis pola pengeluaranmu.",
    });
  }

  return {
    activeCycleLabel: activeCycle.label,
    currentExpense,
    previousExpense: prevExpense,
    expenseDeltaPct,
    transactionCount: activeTxs.length,
    avgDailyExpense,
    burnRate: {
      daysElapsed,
      totalDays: activeTotalDays,
      daysRemaining,
      projectedExpense,
      monthlyBudgetLimit,
      safeDailyAllowance,
    },
    smallLeaks,
    cycleTrends,
    dailyComparison,
    topCategories,
    topItemsBySpend,
    topItemsByFreq,
    topPlaces,
    byPaymentMethod,
    insights,
  };
}

