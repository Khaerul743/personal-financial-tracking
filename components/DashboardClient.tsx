"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  MapPin,
  Plus,
  Receipt,
  Tag,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { formatDateID, formatIDR } from "@/lib/cycle";
import {
  CategoryOption,
  PaymentMethodOption,
  PlaceOption,
  TransactionModal,
  TransactionRecord,
} from "./TransactionModal";

export interface BreakdownItem {
  label: string;
  amount: number;
  count: number;
  color?: string | null;
}

export interface PaymentMethodBreakdown {
  id: string | null;
  label: string;
  amount: number;
  count: number;
  topItems: Array<{ name: string; amount: number }>;
}

export interface BudgetWarning {
  label: string;
  pct: number;
  over: boolean;
}

interface DashboardClientProps {
  cycleExpense: number;
  prevCycleExpense: number;
  avgDailyExpense: number;
  projectedCycleExpense?: number;
  transactionCount: number;
  cycleLabel: string;
  cycleOffset: number;
  budgetWarnings: BudgetWarning[];
  byPaymentMethod: PaymentMethodBreakdown[];
  byCategory: BreakdownItem[];
  byPlace: BreakdownItem[];
  recentTransactions: TransactionRecord[];
  categories: CategoryOption[];
  paymentMethods: PaymentMethodOption[];
  places: PlaceOption[];
}

function PaymentMethodCard({
  items,
  total,
}: {
  items: PaymentMethodBreakdown[];
  total: number;
}) {
  const [selectedLabel, setSelectedLabel] = useState<string | null>(
    items[0]?.label ?? null,
  );
  const selectedItem =
    items.find((i) => i.label === selectedLabel) ?? items[0] ?? null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-sky-500" />
          <h2 className="text-sm font-semibold">Per Metode Pembayaran</h2>
        </div>
        {items.length > 0 && (
          <span className="text-[11px] text-slate-400">
            Ketuk untuk rincian
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">
          Belum ada pengeluaran di siklus ini.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="space-y-2">
            {items.map((item, idx) => {
              const pct = total > 0 ? Math.round((item.amount / total) * 100) : 0;
              const isSelected = selectedItem?.label === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setSelectedLabel(item.label)}
                  className={`group block w-full rounded-xl p-1.5 text-left transition ${
                    isSelected
                      ? "bg-sky-50/90 ring-1 ring-sky-200 dark:bg-sky-950/40 dark:ring-sky-800"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {item.label}{" "}
                      <span className="text-slate-400">({item.count}x)</span>
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatIDR(item.amount)}{" "}
                      <span className="text-slate-400">· {pct}%</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="animate-bar-x h-full rounded-full bg-sky-500 transition-opacity group-hover:opacity-85"
                      style={{
                        width: `${Math.max(pct, 3)}%`,
                        animationDelay: `${idx * 55}ms`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {selectedItem && (
            <div className="rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Dipakai untuk apa ({selectedItem.label}):
                </span>
                {selectedItem.id && (
                  <Link
                    href={`/transactions?method=${selectedItem.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-sky-600 hover:underline dark:text-sky-400"
                  >
                    Lihat transaksi
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selectedItem.topItems.map((it) => (
                  <span
                    key={it.name}
                    className="rounded-lg bg-white px-2 py-1 text-[11px] font-medium text-slate-700 shadow-2xs dark:bg-slate-900 dark:text-slate-200"
                  >
                    {it.name}: <strong>{formatIDR(it.amount)}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function BreakdownCard({
  title,
  icon: Icon,
  items,
  emptyText,
  barColorClass,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  items: BreakdownItem[];
  emptyText: string;
  barColorClass: string;
}) {
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const selectedItem = items.find((i) => i.label === selectedLabel) ?? null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-slate-500 dark:text-slate-400" />
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>
        {items.length > 0 && (
          <span className="text-[11px] text-slate-400">Ketuk untuk detail</span>
        )}
      </div>

      {selectedItem && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-2 text-xs dark:bg-slate-800">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {selectedItem.label}
          </span>
          <span className="text-slate-600 dark:text-slate-300">
            <strong>{formatIDR(selectedItem.amount)}</strong> · {selectedItem.count}x
            {total > 0
              ? ` · ${Math.round((selectedItem.amount / total) * 100)}%`
              : ""}
          </span>
        </div>
      )}

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">{emptyText}</p>
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => {
            const pct = total > 0 ? Math.round((item.amount / total) * 100) : 0;
            const isSelected = selectedLabel === item.label;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() =>
                  setSelectedLabel(isSelected ? null : item.label)
                }
                className={`group block w-full rounded-xl p-1.5 text-left transition ${
                  isSelected
                    ? "bg-slate-100/90 ring-1 ring-slate-300 dark:bg-slate-800/80 dark:ring-slate-700"
                    : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
              >
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 transition-colors group-hover:text-slate-950 dark:text-slate-200 dark:group-hover:text-white">
                    {item.label}{" "}
                    <span className="text-slate-400">({item.count}x)</span>
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatIDR(item.amount)}{" "}
                    <span className="text-slate-400">· {pct}%</span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`animate-bar-x h-full rounded-full transition-opacity group-hover:opacity-85 ${item.color ? "" : barColorClass}`}
                    style={{
                      width: `${Math.max(pct, 3)}%`,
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

export function DashboardClient({
  cycleExpense,
  prevCycleExpense,
  avgDailyExpense,
  projectedCycleExpense = 0,
  transactionCount,
  cycleLabel,
  cycleOffset,
  budgetWarnings = [],
  byPaymentMethod,
  byCategory,
  byPlace,
  recentTransactions,
  categories,
  paymentMethods,
  places,
}: DashboardClientProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);

  const deltaPct =
    prevCycleExpense > 0
      ? Math.round(((cycleExpense - prevCycleExpense) / prevCycleExpense) * 100)
      : null;

  return (
    <div className="space-y-6">
      {/* Header + Cycle Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Ringkasan Pengeluaran
          </h1>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Link
              href={`/?offset=${cycleOffset - 1}`}
              aria-label="Siklus sebelumnya"
              className="rounded-lg border border-slate-200 p-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Link>
            <span className="px-1 font-medium text-slate-700 dark:text-slate-300">
              Siklus: {cycleLabel}
            </span>
            <Link
              href={`/?offset=${cycleOffset + 1}`}
              aria-label="Siklus berikutnya"
              className="rounded-lg border border-slate-200 p-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
            {cycleOffset !== 0 && (
              <Link
                href="/"
                className="ml-1 text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Siklus ini
              </Link>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700"
        >
          <Plus className="h-4 w-4" />
          Catat Pengeluaran
        </button>
      </div>

      {/* Budget Warnings */}
      {budgetWarnings.length > 0 && (
        <Link
          href="/budget"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 transition hover:bg-amber-100/70 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-0.5">
            <div className="font-semibold">Peringatan Anggaran Siklus Ini</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {budgetWarnings.map((w) => (
                <span key={w.label}>
                  {w.label}:{" "}
                  <strong className={w.over ? "text-rose-600 dark:text-rose-400" : ""}>
                    {w.pct}%
                  </strong>
                </span>
              ))}
            </div>
          </div>
        </Link>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-rose-200 bg-rose-600 p-5 text-white shadow-xs dark:border-rose-800">
          <div className="flex items-center justify-between text-xs font-medium text-rose-100">
            <span>Total Pengeluaran Siklus Ini</span>
            <ArrowUpRight className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight">
            {formatIDR(cycleExpense)}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-rose-100">
            {deltaPct !== null ? (
              <>
                {deltaPct > 0 ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                <span>
                  {deltaPct > 0 ? "+" : ""}
                  {deltaPct}% vs siklus lalu ({formatIDR(prevCycleExpense)})
                </span>
              </>
            ) : (
              <span>Belum ada pembanding siklus lalu</span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Rata-rata Harian</span>
            <CalendarDays className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight">
            {formatIDR(avgDailyExpense)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Proyeksi akhir siklus:{" "}
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              {formatIDR(projectedCycleExpense)}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Jumlah Pengeluaran</span>
            <Receipt className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight">
            {transactionCount}x
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Total transaksi tercatat siklus ini
          </div>
        </div>
      </div>

      {/* Breakdown Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <PaymentMethodCard items={byPaymentMethod} total={cycleExpense} />
        <BreakdownCard
          title="Per Kategori"
          icon={Tag}
          items={byCategory}
          emptyText="Belum ada pengeluaran di siklus ini."
          barColorClass="bg-emerald-500"
        />
        <BreakdownCard
          title="Top Nama Tempat"
          icon={MapPin}
          items={byPlace}
          emptyText="Belum ada tempat tercatat di siklus ini."
          barColorClass="bg-amber-500"
        />
      </div>

      {/* Recent Expenses */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Pengeluaran Terbaru (Siklus Ini)</h2>
          <Link
            href="/transactions"
            className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
          >
            Lihat semua
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Belum ada pengeluaran pada siklus ini. Klik &ldquo;Catat Pengeluaran&rdquo; untuk memulai.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                    <span className="truncate">
                      {tx.item?.name || tx.category?.name || "Pengeluaran"}
                    </span>
                    {tx.place && (
                      <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                        {tx.place.name}
                      </span>
                    )}
                    {tx.paymentMethod && (
                      <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                        {tx.paymentMethod.name}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {formatDateID(tx.date)}
                    {tx.category && ` · ${tx.category.name}`}
                    {tx.description && ` · ${tx.description}`}
                  </div>
                </div>
                <div className="shrink-0 text-sm font-semibold text-rose-600 dark:text-rose-400">
                  -{formatIDR(tx.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => router.refresh()}
        categories={categories}
        paymentMethods={paymentMethods}
        places={places}
      />
    </div>
  );
}
