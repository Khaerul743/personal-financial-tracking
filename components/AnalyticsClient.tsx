"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Coins,
  CreditCard,
  Flame,
  Info,
  LineChart,
  MapPin,
  ShoppingBag,
  Tag,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { AnalyticsPayload, RankedMetric } from "@/lib/analytics";
import { formatIDR } from "@/lib/cycle";

function formatCompactIDR(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}rb`;
  }
  return String(value);
}

function RankedBarList({
  title,
  icon: Icon,
  items,
  totalRef,
  barColorClass,
  emptyText,
  sortBy = "amount",
  headerExtra,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: RankedMetric[];
  totalRef?: number;
  barColorClass: string;
  emptyText: string;
  sortBy?: "amount" | "count";
  headerExtra?: React.ReactNode;
}) {
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const maxVal =
    items.length > 0
      ? Math.max(...items.map((i) => (sortBy === "count" ? i.count : i.amount)))
      : 0;
  const total =
    totalRef ?? items.reduce((sum, item) => sum + item.amount, 0);

  const selectedItem = items.find((i) => i.name === selectedName) ?? null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-slate-500 dark:text-slate-400" />
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>
        {headerExtra ??
          (items.length > 0 && (
            <span className="text-[11px] text-slate-400">
              Ketuk item untuk detail
            </span>
          ))}
      </div>

      {selectedItem && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs dark:bg-slate-800">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {selectedItem.name}
          </span>
          <span className="text-slate-600 dark:text-slate-300">
            <strong>{formatIDR(selectedItem.amount)}</strong> · {selectedItem.count}x transaksi
            {total > 0
              ? ` · ${Math.round((selectedItem.amount / total) * 100)}%`
              : ""}
          </span>
        </div>
      )}

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">{emptyText}</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => {
            const val = sortBy === "count" ? item.count : item.amount;
            const widthPct = maxVal > 0 ? Math.round((val / maxVal) * 100) : 0;
            const sharePct =
              total > 0 ? Math.round((item.amount / total) * 100) : 0;
            const isSelected = selectedName === item.name;

            return (
              <button
                key={item.name}
                type="button"
                onClick={() =>
                  setSelectedName(isSelected ? null : item.name)
                }
                className={`group block w-full rounded-xl p-1.5 text-left transition ${
                  isSelected
                    ? "bg-slate-100/90 ring-1 ring-slate-300 dark:bg-slate-800/80 dark:ring-slate-700"
                    : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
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
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function AnalyticsClient({ data }: { data: AnalyticsPayload }) {
  const [selectedCycleIdx, setSelectedCycleIdx] = useState<number>(
    Math.max(0, data.cycleTrends.length - 1),
  );
  const [lineMode, setLineMode] = useState<"daily" | "cumulative">("daily");
  const [itemSortMode, setItemSortMode] = useState<"count" | "amount">("count");
  const [selectedDayIdx, setSelectedDayIdx] = useState<number | null>(() => {
    const lastActive = [...data.dailyComparison]
      .reverse()
      .find((d) => d.currentAmount > 0);
    return lastActive ? lastActive.dayIndex : data.dailyComparison[0]?.dayIndex ?? null;
  });

  const maxCycleVal = Math.max(
    1,
    ...data.cycleTrends.map((c) => c.expense),
  );

  const selectedCycle = data.cycleTrends[selectedCycleIdx] ?? null;

  // SVG Line Chart geometry
  const W = 640;
  const H = 210;
  const PAD_L = 44;
  const PAD_R = 16;
  const PAD_T = 16;
  const PAD_B = 28;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const points = data.dailyComparison;
  const maxLineVal = Math.max(
    1,
    ...points.flatMap((p) =>
      lineMode === "daily"
        ? [p.currentAmount, p.previousAmount]
        : [p.currentCumulative, p.previousCumulative],
    ),
  );

  const getX = (idx: number) =>
    points.length <= 1
      ? PAD_L + plotW / 2
      : PAD_L + (idx / (points.length - 1)) * plotW;

  const getY = (val: number) =>
    PAD_T + plotH - (val / maxLineVal) * plotH;

  const currentPath = points
    .map((p, i) => {
      const val = lineMode === "daily" ? p.currentAmount : p.currentCumulative;
      return `${i === 0 ? "M" : "L"}${getX(i).toFixed(1)},${getY(val).toFixed(1)}`;
    })
    .join(" ");

  const prevPath = points
    .map((p, i) => {
      const val = lineMode === "daily" ? p.previousAmount : p.previousCumulative;
      return `${i === 0 ? "M" : "L"}${getX(i).toFixed(1)},${getY(val).toFixed(1)}`;
    })
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${currentPath} L${getX(points.length - 1).toFixed(1)},${(PAD_T + plotH).toFixed(1)} L${getX(0).toFixed(1)},${(PAD_T + plotH).toFixed(1)} Z`
      : "";

  const selectedDay =
    points.find((p) => p.dayIndex === selectedDayIdx) ?? points[0] ?? null;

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
            Jumlah Transaksi Siklus Ini
          </div>
          <div className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
            {data.transactionCount}x
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Siklus lalu: {formatIDR(data.previousExpense)} keluar
          </div>
        </div>
      </div>

      {/* Burn Rate & Small Leaks Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-orange-500" />
              <h2 className="text-sm font-semibold">
                Burn Rate & Proyeksi Akhir Siklus
              </h2>
            </div>
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Hari ke-{data.burnRate.daysElapsed} dari {data.burnRate.totalDays}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Proyeksi Akhir Siklus
              </div>
              <div
                className={`mt-1 text-lg font-bold ${
                  data.burnRate.monthlyBudgetLimit &&
                  data.burnRate.projectedExpense >
                    data.burnRate.monthlyBudgetLimit
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-slate-900 dark:text-slate-100"
                }`}
              >
                {formatIDR(data.burnRate.projectedExpense)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {data.burnRate.safeDailyAllowance !== null
                  ? `Jatah Aman (${data.burnRate.daysRemaining} hari lagi)`
                  : "Sisa Hari Siklus"}
              </div>
              <div className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {data.burnRate.safeDailyAllowance !== null
                  ? `${formatIDR(data.burnRate.safeDailyAllowance)}/hr`
                  : `${data.burnRate.daysRemaining} hari`}
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {data.burnRate.monthlyBudgetLimit ? (
              data.burnRate.projectedExpense > data.burnRate.monthlyBudgetLimit ? (
                <>
                  Dengan laju{" "}
                  <strong>{formatIDR(data.avgDailyExpense)}/hari</strong>,
                  proyeksi melewati anggaran{" "}
                  <strong>{formatIDR(data.burnRate.monthlyBudgetLimit)}</strong>.
                  {data.burnRate.safeDailyAllowance !== null &&
                    ` Batasi maksimal ${formatIDR(data.burnRate.safeDailyAllowance)}/hari di sisa siklus.`}
                </>
              ) : (
                <>
                  Laju pengeluaranmu{" "}
                  <strong>{formatIDR(data.avgDailyExpense)}/hari</strong> masih
                  aman di bawah batas anggaran{" "}
                  <strong>{formatIDR(data.burnRate.monthlyBudgetLimit)}</strong>.
                </>
              )
            ) : (
              <>
                Berdasarkan rata-rata{" "}
                <strong>{formatIDR(data.avgDailyExpense)}/hari</strong>. Atur
                batas anggaran di menu <strong>Budget</strong> untuk melihat
                jatah aman harian.
              </>
            )}
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-semibold">
                Pengeluaran Kecil (≤ Rp 25rb)
              </h2>
            </div>
            <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              {data.smallLeaks.sharePct}% dari total
            </span>
          </div>

          <div className="mb-3 flex items-baseline justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800/60">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Akumulasi ({data.smallLeaks.count}x transaksi kecil)
            </span>
            <span className="text-base font-bold text-amber-600 dark:text-amber-400">
              {formatIDR(data.smallLeaks.totalAmount)}
            </span>
          </div>

          {data.smallLeaks.topItems.length === 0 ? (
            <p className="py-3 text-center text-xs text-slate-400">
              Belum ada transaksi kecil (≤ Rp 25rb) di siklus ini.
            </p>
          ) : (
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-400">
                3 Item Kecil Teratas:
              </div>
              {data.smallLeaks.topItems.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-lg bg-slate-50/70 px-3 py-1.5 text-xs dark:bg-slate-800/40"
                >
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    {item.name}{" "}
                    <span className="text-slate-400">({item.count}x)</span>
                  </span>
                  <span className="shrink-0 font-semibold">
                    {formatIDR(item.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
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

      {/* Dual Line Chart: Daily Spend Trend vs Previous Cycle */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <LineChart className="h-4 w-4 text-rose-500" />
            <div>
              <h2 className="text-sm font-semibold">
                Tren Pengeluaran Harian vs Siklus Lalu
              </h2>
              <p className="text-[11px] text-slate-400">
                Ketuk titik pada grafik untuk melihat nominal harian
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setLineMode("daily")}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  lineMode === "daily"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100"
                    : "text-slate-500"
                }`}
              >
                Harian
              </button>
              <button
                type="button"
                onClick={() => setLineMode("cumulative")}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  lineMode === "cumulative"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100"
                    : "text-slate-500"
                }`}
              >
                Kumulatif
              </button>
            </div>
          </div>
        </div>

        <div className="mb-2 flex items-center gap-4 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Siklus Ini
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-400" />
            Siklus Sebelumnya
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-52 w-full min-w-[460px] select-none"
            role="img"
            aria-label="Grafik garis perbandingan pengeluaran harian siklus ini vs siklus lalu"
          >
            <defs>
              <linearGradient id="roseArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal Gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = PAD_T + plotH * (1 - t);
              const val = Math.round(maxLineVal * t);
              return (
                <g key={t}>
                  <line
                    x1={PAD_L}
                    x2={W - PAD_R}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={PAD_L - 6}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px]"
                  >
                    {formatCompactIDR(val)}
                  </text>
                </g>
              );
            })}

            {/* Area fill under active cycle */}
            {areaPath && <path d={areaPath} fill="url(#roseArea)" />}

            {/* Previous cycle dashed line */}
            {prevPath && (
              <path
                d={prevPath}
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2"
                strokeDasharray="5 5"
              />
            )}

            {/* Active cycle line */}
            {currentPath && (
              <path
                key={lineMode}
                d={currentPath}
                fill="none"
                stroke="#f43f5e"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-line-draw"
              />
            )}

            {/* X-axis labels & interactive points */}
            {points.map((p, i) => {
              const x = getX(i);
              const currVal =
                lineMode === "daily" ? p.currentAmount : p.currentCumulative;
              const prevVal =
                lineMode === "daily" ? p.previousAmount : p.previousCumulative;
              const yCurr = getY(currVal);
              const yPrev = getY(prevVal);
              const isSelected = selectedDay?.dayIndex === p.dayIndex;
              const showTick =
                p.dayIndex === 1 ||
                p.dayIndex % 5 === 0 ||
                p.dayIndex === points.length;

              return (
                <g key={p.dayIndex}>
                  {showTick && (
                    <text
                      x={x}
                      y={H - 6}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px]"
                    >
                      H{p.dayIndex}
                    </text>
                  )}

                  {isSelected && (
                    <line
                      x1={x}
                      x2={x}
                      y1={PAD_T}
                      y2={PAD_T + plotH}
                      stroke="#f43f5e"
                      strokeOpacity="0.35"
                      strokeWidth="1.5"
                    />
                  )}

                  <circle
                    cx={x}
                    cy={yPrev}
                    r={isSelected ? 4 : 2}
                    fill="#94a3b8"
                    opacity={isSelected ? 1 : 0.6}
                  />
                  <circle
                    cx={x}
                    cy={yCurr}
                    r={isSelected ? 5 : 2.5}
                    fill="#f43f5e"
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 2 : 0}
                  />
                  {/* Large invisible tap target for mobile */}
                  <circle
                    cx={x}
                    cy={yCurr}
                    r={14}
                    fill="transparent"
                    className="cursor-pointer"
                    onClick={() => setSelectedDayIdx(p.dayIndex)}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {selectedDay && (
          <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-slate-100 p-3 text-xs sm:grid-cols-3 dark:bg-slate-800">
            <div>
              <span className="text-slate-500 dark:text-slate-400">
                Hari ke-{selectedDay.dayIndex}
              </span>
              <div className="font-semibold">
                {selectedDay.currentDateLabel} vs {selectedDay.previousDateLabel}
              </div>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">
                Siklus Ini ({lineMode === "daily" ? "Harian" : "Kumulatif"})
              </span>
              <div className="font-bold text-rose-600 dark:text-rose-400">
                {formatIDR(
                  lineMode === "daily"
                    ? selectedDay.currentAmount
                    : selectedDay.currentCumulative,
                )}
              </div>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">
                Siklus Sebelumnya
              </span>
              <div className="font-bold text-slate-700 dark:text-slate-200">
                {formatIDR(
                  lineMode === "daily"
                    ? selectedDay.previousAmount
                    : selectedDay.previousCumulative,
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 6-Cycle Comparison Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-rose-500" />
            <div>
              <h2 className="text-sm font-semibold">
                Pengeluaran 6 Siklus Terakhir
              </h2>
              <p className="text-[11px] text-slate-400">
                Ketuk batang siklus untuk melihat detail nominal
              </p>
            </div>
          </div>
        </div>

        {selectedCycle && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs dark:bg-slate-800">
            <span className="font-semibold">{selectedCycle.label}</span>
            <span className="text-rose-600 dark:text-rose-400">
              Total Pengeluaran: <strong>{formatIDR(selectedCycle.expense)}</strong>
            </span>
          </div>
        )}

        <div className="grid h-44 grid-cols-6 items-end gap-2 pt-4 sm:gap-4">
          {data.cycleTrends.map((c, idx) => {
            const expH = Math.round((c.expense / maxCycleVal) * 100);
            const isSelected = selectedCycleIdx === idx;
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => setSelectedCycleIdx(idx)}
                className={`group flex h-full flex-col items-center justify-end gap-1.5 rounded-xl p-1 transition ${
                  isSelected
                    ? "bg-slate-100/90 ring-1 ring-slate-300 dark:bg-slate-800/70 dark:ring-slate-700"
                    : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <div className="flex h-full w-full items-end justify-center">
                  <div className="flex h-full flex-col items-center justify-end">
                    {isSelected && (
                      <span className="mb-1 text-[9px] font-bold text-rose-600 dark:text-rose-400">
                        {formatCompactIDR(c.expense)}
                      </span>
                    )}
                    <div
                      className="animate-bar-y w-5 rounded-t-md bg-rose-500 transition-opacity group-hover:opacity-85 sm:w-8"
                      style={{
                        height: `${Math.max(expH, c.expense > 0 ? 4 : 1)}%`,
                        animationDelay: `${idx * 65}ms`,
                      }}
                    />
                  </div>
                </div>
                <span className="text-[11px] font-medium text-slate-500 transition-colors group-hover:text-slate-900 dark:text-slate-400 dark:group-hover:text-slate-100">
                  {c.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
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
          title={
            itemSortMode === "count"
              ? "Item Paling Sering Dibeli"
              : "Item Pengeluaran Terbesar"
          }
          icon={ShoppingBag}
          items={
            itemSortMode === "count"
              ? data.topItemsByFreq
              : data.topItemsBySpend
          }
          totalRef={data.currentExpense}
          sortBy={itemSortMode}
          barColorClass="bg-violet-500"
          emptyText="Belum ada item tercatat di siklus ini."
          headerExtra={
            <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-0.5 text-[11px] dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setItemSortMode("count")}
                className={`rounded-md px-2 py-0.5 font-medium transition ${
                  itemSortMode === "count"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100"
                    : "text-slate-500"
                }`}
              >
                Frekuensi (x)
              </button>
              <button
                type="button"
                onClick={() => setItemSortMode("amount")}
                className={`rounded-md px-2 py-0.5 font-medium transition ${
                  itemSortMode === "amount"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100"
                    : "text-slate-500"
                }`}
              >
                Total (Rp)
              </button>
            </div>
          }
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
