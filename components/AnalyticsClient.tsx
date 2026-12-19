"use client";

import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Info,
  MapPin,
  ShoppingBag,
  Tag,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { AnalyticsPayload, RankedMetric } from "@/lib/analytics";
import { formatIDR } from "@/lib/cycle";

function RankedBarList({
  title,
  icon: Icon,
  items,
  totalRef,
  barColorClass,
  emptyText,
  sortBy = "amount",
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: RankedMetric[];
  totalRef?: number;
  barColorClass: string;
  emptyText: string;
  sortBy?: "amount" | "count";
}) {
  const maxVal =
    items.length > 0
      ? Math.max(...items.map((i) => (sortBy === "count" ? i.count : i.amount)))
      : 0;
  const total =
    totalRef ?? items.reduce((sum, item) => sum + item.amount, 0);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center gap-2">
        <Icon className="h-4 w-4 text-slate-500 dark:text-slate-400" />
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">{emptyText}</p>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const val = sortBy === "count" ? item.count : item.amount;
            const widthPct = maxVal > 0 ? Math.round((val / maxVal) * 100) : 0;
            const sharePct =
              total > 0 ? Math.round((item.amount / total) * 100) : 0;

            return (
              <div key={item.name} className="group space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-slate-700 transition-colors group-hover:text-slate-950 dark:text-slate-200 dark:group-hover:text-white">
                    {item.name}{" "}
                    <span className="text-slate-400">({item.count}x)</span>
                  </span>
                  <span className="shrink-0 font-semibold text-slate-900 dark:text-slate-100">
                    {formatIDR(item.amount)}
                    {total > 0 && (
                      <span className="text-slate-400"> · {sharePct}%</span>
                    )}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`animate-bar-x h-full rounded-full transition-opacity group-hover:opacity-85 ${item.color ? "" : barColorClass}`}
                    style={{
                      width: `${Math.max(widthPct, 4)}%`,
                      animationDelay: `${idx * 55}ms`,
                      ...(item.color ? { backgroundColor: item.color } : {}),
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function AnalyticsClient({ data }: { data: AnalyticsPayload }) {
  const maxCycleVal = Math.max(
    1,
    ...data.cycleTrends.flatMap((c) => [c.income, c.expense]),
  );
  const maxDailyVal = Math.max(1, ...data.dailyTrends.map((d) => d.amount));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Analisis & Insight Keuangan
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Siklus aktif: {data.activeCycleLabel}
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Pengeluaran Siklus Ini
          </div>
          <div className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">
            {formatIDR(data.currentExpense)}
          </div>
          {data.expenseDeltaPct !== null ? (
            <div className="mt-1 flex items-center gap-1 text-xs">
              {data.expenseDeltaPct > 0 ? (
                <>
                  <TrendingUp className="h-3.5 w-3.5 text-rose-500" />
                  <span className="font-medium text-rose-600 dark:text-rose-400">
                    +{data.expenseDeltaPct}% vs siklus lalu
                  </span>
                </>
              ) : (
                <>
                  <TrendingDown className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    {data.expenseDeltaPct}% vs siklus lalu
                  </span>
                </>
              )}
            </div>
          ) : (
            <div className="mt-1 text-xs text-slate-400">
              Belum ada data pembanding siklus lalu
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Rata-rata Pengeluaran Harian
          </div>
          <div className="mt-1 text-xl font-bold">
            {formatIDR(data.avgDailyExpense)}
          </div>
          <div className="mt-1 text-xs text-slate-400">Per hari di siklus aktif</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Pemasukan Siklus Ini
          </div>
          <div className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatIDR(data.currentIncome)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Siklus lalu: {formatIDR(data.previousExpense)} keluar
          </div>
        </div>
      </div>

      {/* Smart Insights */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-semibold">Insight & Rekomendasi</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.insights.map((ins) => {
            const Icon =
              ins.tone === "warn"
                ? AlertTriangle
                : ins.tone === "success"
                  ? CheckCircle2
                  : Info;
            const styles =
              ins.tone === "warn"
                ? "border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100"
                : ins.tone === "success"
                  ? "border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100"
                  : "border-sky-200 bg-sky-50/80 text-sky-950 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-100";

            return (
              <div
                key={ins.id}
                className={`flex items-start gap-3 rounded-2xl border p-4 ${styles}`}
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <div className="text-xs font-semibold">{ins.title}</div>
                  <p className="mt-0.5 text-xs opacity-85">{ins.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6-Cycle Comparison Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold">
              Perbandingan 6 Siklus Terakhir
            </h2>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              Pemasukan
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
              Pengeluaran
            </span>
          </div>
        </div>

        <div className="grid h-44 grid-cols-6 items-end gap-2 pt-4 sm:gap-4">
          {data.cycleTrends.map((c, idx) => {
            const incH = Math.round((c.income / maxCycleVal) * 100);
            const expH = Math.round((c.expense / maxCycleVal) * 100);
            return (
              <div
                key={c.label}
                className="group flex h-full flex-col items-center justify-end gap-1.5"
                title={`${c.label}\nMasuk: ${formatIDR(c.income)}\nKeluar: ${formatIDR(c.expense)}`}
              >
                <div className="flex h-full w-full items-end justify-center gap-1">
                  <div
                    className="animate-bar-y w-3 rounded-t-md bg-emerald-500 transition-opacity group-hover:opacity-85 sm:w-5"
                    style={{
                      height: `${Math.max(incH, c.income > 0 ? 4 : 1)}%`,
                      animationDelay: `${idx * 65}ms`,
                    }}
                  />
                  <div
                    className="animate-bar-y w-3 rounded-t-md bg-rose-500 transition-opacity group-hover:opacity-85 sm:w-5"
                    style={{
                      height: `${Math.max(expH, c.expense > 0 ? 4 : 1)}%`,
                      animationDelay: `${idx * 65 + 40}ms`,
                    }}
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-500 transition-colors group-hover:text-slate-900 dark:text-slate-400 dark:group-hover:text-slate-100">
                  {c.shortLabel}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily Spend Trend */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-sm font-semibold">
          Tren Pengeluaran Harian (Siklus Ini)
        </h2>
        {data.dailyTrends.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Belum ada pengeluaran pada siklus ini.
          </p>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-2">
            {data.dailyTrends.map((d, idx) => {
              const hPct = Math.round((d.amount / maxDailyVal) * 100);
              return (
                <div
                  key={d.dayLabel}
                  className="group flex min-w-[44px] flex-col items-center gap-1"
                  title={`${d.dayLabel}: ${formatIDR(d.amount)}`}
                >
                  <span className="text-[10px] font-medium text-slate-400 transition-colors group-hover:text-slate-700 dark:group-hover:text-slate-200">
                    {Math.round(d.amount / 1000)}rb
                  </span>
                  <div className="flex h-24 w-5 items-end rounded-md bg-slate-100 dark:bg-slate-800">
                    <div
                      className="animate-bar-y w-full rounded-md bg-rose-500 transition-opacity group-hover:opacity-85"
                      style={{
                        height: `${Math.max(hPct, 6)}%`,
                        animationDelay: `${Math.min(idx * 30, 450)}ms`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {d.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Detailed Breakdowns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RankedBarList
          title="Distribusi per Kategori"
          icon={Tag}
          items={data.topCategories}
          totalRef={data.currentExpense}
          barColorClass="bg-emerald-500"
          emptyText="Belum ada pengeluaran di siklus ini."
        />
        <RankedBarList
          title="Top Nama Tempat / Merchant"
          icon={MapPin}
          items={data.topPlaces}
          totalRef={data.currentExpense}
          barColorClass="bg-amber-500"
          emptyText="Belum ada nama tempat tercatat di siklus ini."
        />
        <RankedBarList
          title="Item Paling Sering Dibeli"
          icon={ShoppingBag}
          items={data.topItemsByFreq}
          totalRef={data.currentExpense}
          sortBy="count"
          barColorClass="bg-violet-500"
          emptyText="Belum ada item tercatat di siklus ini."
        />
        <RankedBarList
          title="Pengeluaran per Metode Pembayaran"
          icon={CreditCard}
          items={data.byPaymentMethod}
          totalRef={data.currentExpense}
          barColorClass="bg-sky-500"
          emptyText="Belum ada pengeluaran di siklus ini."
        />
      </div>
    </div>
  );
}

