"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { formatDateID, formatIDR } from "@/lib/cycle";
import {
  CategoryOption,
  PaymentMethodOption,
  PlaceOption,
  TransactionModal,
  TransactionRecord,
} from "./TransactionModal";

interface TransactionsClientProps {
  initialTransactions: TransactionRecord[];
  categories: CategoryOption[];
  paymentMethods: PaymentMethodOption[];
  places: PlaceOption[];
  initialMethodFilter?: string;
}

export function TransactionsClient({
  initialTransactions,
  categories,
  paymentMethods,
  places,
  initialMethodFilter = "",
}: TransactionsClientProps) {
  const router = useRouter();
  const [transactions, setTransactions] =
    useState<TransactionRecord[]>(initialTransactions);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState(initialMethodFilter);
  const [placeFilter, setPlaceFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (categoryFilter && tx.category?.id !== categoryFilter) return false;
      if (methodFilter && tx.paymentMethod?.id !== methodFilter) return false;
      if (placeFilter && tx.place?.id !== placeFilter) return false;
      if (q) {
        const hay = [
          tx.description ?? "",
          tx.category?.name ?? "",
          tx.item?.name ?? "",
          tx.place?.name ?? "",
          tx.paymentMethod?.name ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, search, categoryFilter, methodFilter, placeFilter]);

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, tx) => sum + tx.amount, 0),
    [filtered],
  );

  function handleSaved(saved: TransactionRecord) {
    setTransactions((prev) => {
      const exists = prev.some((t) => t.id === saved.id);
      if (exists) {
        return prev.map((t) => (t.id === saved.id ? saved : t));
      }
      return [saved, ...prev];
    });
    router.refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus pengeluaran ini?")) return;
    const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Riwayat Pengeluaran
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Filter berdasarkan metode pembayaran, kategori, atau tempat.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
        >
          <Plus className="h-4 w-4" />
          Catat Pengeluaran
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari item, tempat, metode, atau catatan..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">Semua Metode</option>
          {paymentMethods.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={placeFilter}
          onChange={(e) => setPlaceFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">Semua Tempat</option>
          {places.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Filtered Total Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <span className="text-slate-500 dark:text-slate-400">
          Menampilkan <strong>{filtered.length}</strong> pengeluaran
        </span>
        <span className="font-semibold text-rose-600 dark:text-rose-400">
          Total: {formatIDR(filteredTotal)}
        </span>
      </div>

      {/* Transaction List */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-400">
            Tidak ada pengeluaran yang cocok dengan filter.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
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

                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                    -{formatIDR(tx.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(tx);
                      setModalOpen(true);
                    }}
                    aria-label="Edit pengeluaran"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(tx.id)}
                    aria-label="Hapus pengeluaran"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <TransactionModal
          key={editing?.id ?? "new"}
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          onSaved={handleSaved}
          categories={categories}
          paymentMethods={paymentMethods}
          places={places}
          initial={editing}
        />
      )}
    </div>
  );
}
