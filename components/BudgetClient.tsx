"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { formatIDR } from "@/lib/cycle";

export interface CategoryBudgetRow {
  categoryId: string;
  categoryName: string;
  color: string | null;
  limit: number | null;
  spent: number;
}

interface BudgetClientProps {
  cycleLabel: string;
  cycleExpense: number;
  monthlyBudgetLimit: number | null;
  categoryRows: CategoryBudgetRow[];
}

function getBudgetStatus(spent: number, limit: number | null) {
  if (!limit || limit <= 0) {
    return { pct: 0, status: "unset" as const };
  }
  const pct = Math.round((spent / limit) * 100);
  if (pct >= 100) return { pct, status: "over" as const };
  if (pct >= 80) return { pct, status: "warn" as const };
  return { pct, status: "ok" as const };
}

export function BudgetClient({
  cycleLabel,
  cycleExpense,
  monthlyBudgetLimit: initialMonthlyLimit,
  categoryRows: initialCategoryRows,
}: BudgetClientProps) {
  const router = useRouter();

  const [monthlyLimit, setMonthlyLimit] = useState<number | null>(
    initialMonthlyLimit,
  );
  const [editingMonthly, setEditingMonthly] = useState(false);
  const [monthlyInput, setMonthlyInput] = useState(
    initialMonthlyLimit ? String(initialMonthlyLimit) : "",
  );

  const [categoryRows, setCategoryRows] =
    useState<CategoryBudgetRow[]>(initialCategoryRows);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catLimitInput, setCatLimitInput] = useState("");

  const overall = getBudgetStatus(cycleExpense, monthlyLimit);

  async function saveMonthlyBudget(e: React.FormEvent) {
    e.preventDefault();
    const val = monthlyInput.trim()
      ? Number(monthlyInput.replace(/\D/g, ""))
      : null;

    const res = await fetch("/api/budgets", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthlyBudgetLimit: val && val > 0 ? val : null }),
    });
    if (res.ok) {
      setMonthlyLimit(val && val > 0 ? val : null);
      setEditingMonthly(false);
      router.refresh();
    }
  }

  async function saveCategoryBudget(categoryId: string) {
    const val = catLimitInput.trim()
      ? Number(catLimitInput.replace(/\D/g, ""))
      : 0;

    const res = await fetch("/api/budgets", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryId, limit: val > 0 ? val : null }),
    });
    if (res.ok) {
      setCategoryRows((prev) =>
        prev.map((row) =>
          row.categoryId === categoryId
            ? { ...row, limit: val > 0 ? val : null }
            : row,
        ),
      );
      setEditingCatId(null);
      router.refresh();
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Anggaran Pengeluaran
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Siklus aktif: {cycleLabel}
        </p>
      </div>

      {/* Overall Cycle Budget */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">
              Batas Pengeluaran Siklus Ini
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Atur batas maksimal pengeluaran dalam 1 siklus bulanan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMonthlyInput(monthlyLimit ? String(monthlyLimit) : "");
              setEditingMonthly((v) => !v);
            }}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {editingMonthly
              ? "Batal"
              : monthlyLimit
                ? "Ubah Batas"
                : "Atur Batas"}
          </button>
        </div>

        {editingMonthly && (
          <form
            onSubmit={saveMonthlyBudget}
            className="mt-3 flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              inputMode="numeric"
              value={monthlyInput}
              onChange={(e) =>
                setMonthlyInput(e.target.value.replace(/\D/g, ""))
              }
              placeholder="Contoh: 1500000 (kosongkan untuk hapus)"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Simpan
            </button>
          </form>
        )}

        {monthlyLimit ? (
          <div className="mt-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium">
                Terpakai:{" "}
                <span className="font-bold">{formatIDR(cycleExpense)}</span> /{" "}
                {formatIDR(monthlyLimit)}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${
                  overall.status === "over"
                    ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                    : overall.status === "warn"
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                      : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                }`}
              >
                {(overall.status === "over" || overall.status === "warn") && (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                {overall.pct}%{" "}
                {overall.status === "over"
                  ? "· Melewati Batas!"
                  : overall.status === "warn"
                    ? "· Mendekati Batas"
                    : "· Aman"}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`animate-bar-x h-full rounded-full transition-all ${
                  overall.status === "over"
                    ? "bg-rose-500"
                    : overall.status === "warn"
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                }`}
                style={{ width: `${Math.min(overall.pct, 100)}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {monthlyLimit - cycleExpense >= 0
                ? `Sisa anggaran: ${formatIDR(monthlyLimit - cycleExpense)}`
                : `Melebihi anggaran sebesar ${formatIDR(cycleExpense - monthlyLimit)}`}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-400">
            Belum ada batas anggaran bulanan yang diatur.
          </p>
        )}
      </section>

      {/* Per-Category Budgets */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-sm font-semibold">Anggaran per Kategori</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {categoryRows.map((row, idx) => {
            const st = getBudgetStatus(row.spent, row.limit);
            const isEditing = editingCatId === row.categoryId;

            return (
              <div key={row.categoryId} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: row.color || "#64748b" }}
                    />
                    <span className="text-sm font-medium">
                      {row.categoryName}
                    </span>
                    {st.status === "over" && (
                      <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                        Over {st.pct}%
                      </span>
                    )}
                    {st.status === "warn" && (
                      <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                        Hampir Habis ({st.pct}%)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {formatIDR(row.spent)}
                      {row.limit ? ` / ${formatIDR(row.limit)}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setEditingCatId(null);
                        } else {
                          setEditingCatId(row.categoryId);
                          setCatLimitInput(row.limit ? String(row.limit) : "");
                        }
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {isEditing ? "Batal" : row.limit ? "Ubah" : "Atur"}
                    </button>
                  </div>
                </div>

                {row.limit && (
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`animate-bar-x h-full rounded-full ${
                        st.status === "over"
                          ? "bg-rose-500"
                          : st.status === "warn"
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                      }`}
                      style={{
                        width: `${Math.min(st.pct, 100)}%`,
                        animationDelay: `${idx * 45}ms`,
                      }}
                    />
                  </div>
                )}

                {isEditing && (
                  <div className="mt-2.5 flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={catLimitInput}
                      onChange={(e) =>
                        setCatLimitInput(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="Batas kategori (kosongkan untuk hapus)"
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => saveCategoryBudget(row.categoryId)}
                      className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Simpan
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
