"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { formatIDR, toJakartaDateInputValue } from "@/lib/cycle";

export interface CategoryOption {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  color: string | null;
  items: Array<{ id: string; name: string }>;
}

export interface PaymentMethodOption {
  id: string;
  name: string;
  type: string;
  isActive: boolean;
}

export interface PlaceOption {
  id: string;
  name: string;
}

export interface TransactionRecord {
  id: string;
  type: "INCOME" | "EXPENSE";
  amount: number;
  date: string;
  description: string | null;
  category: { id: string; name: string; color: string | null } | null;
  item: { id: string; name: string } | null;
  place: { id: string; name: string } | null;
  paymentMethod: { id: string; name: string } | null;
}

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (tx: TransactionRecord) => void;
  categories: CategoryOption[];
  paymentMethods: PaymentMethodOption[];
  places: PlaceOption[];
  initial?: TransactionRecord | null;
}

const QUICK_AMOUNTS = [10000, 15000, 20000, 50000, 100000];

export function TransactionModal({
  open,
  onClose,
  onSaved,
  categories,
  paymentMethods,
  places,
  initial,
}: TransactionModalProps) {
  const [type, setType] = useState<"INCOME" | "EXPENSE">(
    initial?.type ?? "EXPENSE",
  );
  const [amount, setAmount] = useState<string>(
    initial ? String(initial.amount) : "",
  );
  const [date, setDate] = useState<string>(
    initial
      ? toJakartaDateInputValue(new Date(initial.date))
      : toJakartaDateInputValue(new Date()),
  );
  const [categoryId, setCategoryId] = useState<string>(
    initial?.category?.id ?? "",
  );
  const [itemId, setItemId] = useState<string>(initial?.item?.id ?? "");
  const [placeName, setPlaceName] = useState<string>(
    initial?.place?.name ?? "",
  );
  const [paymentMethodId, setPaymentMethodId] = useState<string>(
    initial?.paymentMethod?.id ??
      paymentMethods.find((m) => m.isActive)?.id ??
      "",
  );
  const [description, setDescription] = useState<string>(
    initial?.description ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  const selectedCategory = useMemo(
    () => filteredCategories.find((c) => c.id === categoryId) ?? null,
    [filteredCategories, categoryId],
  );

  const activeMethods = useMemo(
    () => paymentMethods.filter((m) => m.isActive),
    [paymentMethods],
  );

  if (!open) return null;

  function handleTypeChange(nextType: "INCOME" | "EXPENSE") {
    setType(nextType);
    setCategoryId("");
    setItemId("");
  }

  function handleCategoryChange(nextCatId: string) {
    setCategoryId(nextCatId);
    setItemId("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amount.replace(/\D/g, ""));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Nominal harus lebih dari 0.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type,
        amount: parsedAmount,
        date,
        categoryId: categoryId || null,
        itemId: type === "EXPENSE" ? itemId || null : null,
        placeName: type === "EXPENSE" ? placeName.trim() || null : null,
        paymentMethodId: paymentMethodId || null,
        description: description.trim() || null,
      };

      const url = initial
        ? `/api/transactions/${initial.id}`
        : "/api/transactions";
      const method = initial ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        transaction?: TransactionRecord;
        error?: string;
      };

      if (!res.ok || !data.transaction) {
        setError(data.error ?? "Gagal menyimpan transaksi.");
        return;
      }

      onSaved(data.transaction);
      onClose();
    } catch {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setSaving(false);
    }
  }

  const numericPreview = Number(amount.replace(/\D/g, "")) || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {initial ? "Edit Transaksi" : "Catat Transaksi"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type Switch */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => handleTypeChange("EXPENSE")}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                type === "EXPENSE"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("INCOME")}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                type === "INCOME"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Pemasukan
            </button>
          </div>

          {/* Amount */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Nominal (Rp)
              </label>
              {numericPreview > 0 && (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatIDR(numericPreview)}
                </span>
              )}
            </div>
            <input
              type="text"
              inputMode="numeric"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
              placeholder="Contoh: 25000"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-base font-semibold outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() =>
                    setAmount(String((Number(amount || 0) || 0) + val))
                  }
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  +{val / 1000}rb
                </button>
              ))}
            </div>
          </div>

          {/* Category & Item */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {type === "INCOME" ? "Sumber Pemasukan" : "Kategori"}
              </label>
              <select
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">-- Pilih --</option>
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {type === "EXPENSE" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Item
                </label>
                <select
                  value={itemId}
                  onChange={(e) => setItemId(e.target.value)}
                  disabled={!selectedCategory || selectedCategory.items.length === 0}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="">-- Pilih Item --</option>
                  {selectedCategory?.items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Place / Merchant (for Expense) */}
          {type === "EXPENSE" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Nama Tempat / Merchant (opsional, otomatis tersimpan)
              </label>
              <input
                type="text"
                list="place-suggestions"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                placeholder="Contoh: Warteg Bahari, Indomaret, Kopi Tuku"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
              />
              <datalist id="place-suggestions">
                {places.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>
          )}

          {/* Payment Method */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Metode Pembayaran
            </label>
            <div className="flex flex-wrap gap-2">
              {activeMethods.map((pm) => {
                const selected = paymentMethodId === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethodId(selected ? "" : pm.id)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      selected
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {pm.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Description */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Tanggal
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Catatan singkat..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : initial ? "Simpan Perubahan" : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

