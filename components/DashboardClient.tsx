"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  MapPin,
  Plus,
  Tag,
  Wallet,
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

export interface BudgetWarning {
  label: string;
  pct: number;
  over: boolean;
}

interface DashboardClientProps {
  totalBalance: number;
  totalAllocated: number;
  cycleIncome: number;
  cycleExpense: number;
  cycleLabel: string;
  cycleOffset: number;
  budgetWarnings: BudgetWarning[];
  byPaymentMethod: BreakdownItem[];
  byCategory: BreakdownItem[];
  byPlace: BreakdownItem[];
  recentTransactions: TransactionRecord[];
  categories: CategoryOption[];
  paymentMethods: PaymentMethodOption[];
  places: PlaceOption[];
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
  totalBalance,
  totalAllocated = 0,
  cycleIncome,
  cycleExpense,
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

  const cycleNet = cycleIncome - cycleExpense;
  const availableBalance = totalBalance - totalAllocated;

  return (
    <div className="space-y-6">
      {/* Header + Cycle Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Ringkasan Keuangan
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
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Catat Transaksi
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
        <div className="rounded-2xl border border-emerald-200 bg-emerald-600 p-5 text-white shadow-xs dark:border-emerald-800">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-100">
            <span>Total Saldo Gabungan</span>
            <Wallet className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight">
            {formatIDR(totalBalance)}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-emerald-100">
            <span>
              Dana bebas:{" "}
              <span className="font-semibold">{formatIDR(availableBalance)}</span>
            </span>
            <span>
              Siklus:{" "}
              <span className="font-semibold">
                {cycleNet >= 0 ? "+" : ""}
                {formatIDR(cycleNet)}
              </span>
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Pemasukan Siklus Ini</span>
            <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
            {formatIDR(cycleIncome)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Total dana masuk periode aktif
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Pengeluaran Siklus Ini</span>
            <ArrowUpRight className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
            {formatIDR(cycleExpense)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Total belanja periode aktif
          </div>
        </div>
      </div>

      {/* Breakdown Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <BreakdownCard
          title="Per Metode Pembayaran"
          icon={CreditCard}
          items={byPaymentMethod}
          emptyText="Belum ada pengeluaran di siklus ini."
          barColorClass="bg-sky-500"
        />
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

      {/* Recent Transactions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Transaksi Terbaru (Siklus Ini)</h2>
          <Link
            href="/transactions"
            className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
          >
            Lihat semua
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            Belum ada transaksi pada siklus ini. Klik &ldquo;Catat Transaksi&rdquo; untuk memulai.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTransactions.map((tx) => {
              const isIncome = tx.type === "INCOME";
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                      <span className="truncate">
                        {tx.item?.name || tx.category?.name || (isIncome ? "Pemasukan" : "Pengeluaran")}
                      </span>
                      {tx.place && (
                        <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                          {tx.place.name}
                        </span>
                      )}
                      {tx.paymentMethod && (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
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
                  <div
                    className={`shrink-0 text-sm font-semibold ${
                      isIncome
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {isIncome ? "+" : "-"}
                    {formatIDR(tx.amount)}
                  </div>
                </div>
              );
            })}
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

