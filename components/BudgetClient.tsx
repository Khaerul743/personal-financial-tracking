"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  PiggyBank,
  Plus,
  Target,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { formatDateID, formatIDR, toJakartaDateInputValue } from "@/lib/cycle";

export interface CategoryBudgetRow {
  categoryId: string;
  categoryName: string;
  color: string | null;
  limit: number | null;
  spent: number;
}

export interface SavingAllocationRow {
  id: string;
  amount: number;
  note: string | null;
  date: string;
}

export interface SavingGoalRow {
  id: string;
  name: string;
  targetAmount: number;
  deadline: string | null;
  color: string | null;
  isCompleted: boolean;
  savedAmount: number;
  allocations: SavingAllocationRow[];
}

interface BudgetClientProps {
  cycleLabel: string;
  totalBalance: number;
  totalAllocated: number;
  cycleExpense: number;
  monthlyBudgetLimit: number | null;
  categoryRows: CategoryBudgetRow[];
  savingGoals: SavingGoalRow[];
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
  totalBalance,
  totalAllocated,
  cycleExpense,
  monthlyBudgetLimit: initialMonthlyLimit,
  categoryRows: initialCategoryRows,
  savingGoals: initialGoals,
}: BudgetClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"budget" | "savings">("budget");

  // Overall budget state
  const [monthlyLimit, setMonthlyLimit] = useState<number | null>(
    initialMonthlyLimit,
  );
  const [editingMonthly, setEditingMonthly] = useState(false);
  const [monthlyInput, setMonthlyInput] = useState(
    initialMonthlyLimit ? String(initialMonthlyLimit) : "",
  );

  // Category budgets state
  const [categoryRows, setCategoryRows] =
    useState<CategoryBudgetRow[]>(initialCategoryRows);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catLimitInput, setCatLimitInput] = useState("");

  // Savings state
  const [goals, setGoals] = useState<SavingGoalRow[]>(initialGoals);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalDeadline, setGoalDeadline] = useState("");

  // Allocate modal state
  const [allocateGoal, setAllocateGoal] = useState<{
    goal: SavingGoalRow;
    direction: "DEPOSIT" | "WITHDRAW";
  } | null>(null);
  const [allocAmount, setAllocAmount] = useState("");
  const [allocNote, setAllocNote] = useState("");
  const [allocDate, setAllocDate] = useState(() =>
    toJakartaDateInputValue(new Date()),
  );
  const [allocError, setAllocError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const availableBalance = totalBalance - totalAllocated;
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

  async function handleCreateGoal(e: React.FormEvent) {
    e.preventDefault();
    const targetAmount = Number(goalTarget.replace(/\D/g, ""));
    if (!goalName.trim() || !targetAmount) return;

    setSaving(true);
    try {
      const res = await fetch("/api/savings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: goalName.trim(),
          targetAmount,
          deadline: goalDeadline || null,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          goal: {
            id: string;
            name: string;
            targetAmount: number;
            deadline: string | null;
            color: string | null;
            isCompleted: boolean;
          };
        };
        setGoals((prev) => [
          ...prev,
          { ...data.goal, savedAmount: 0, allocations: [] },
        ]);
        setGoalModalOpen(false);
        setGoalName("");
        setGoalTarget("");
        setGoalDeadline("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteGoal(id: string) {
    if (!confirm("Hapus tujuan tabungan ini? Dana alokasinya akan kembali ke saldo bebas.")) {
      return;
    }
    const res = await fetch(`/api/savings/${id}`, { method: "DELETE" });
    if (res.ok) {
      setGoals((prev) => prev.filter((g) => g.id !== id));
      router.refresh();
    }
  }

  async function handleSubmitAllocation(e: React.FormEvent) {
    e.preventDefault();
    if (!allocateGoal) return;
    setAllocError(null);

    const amount = Number(allocAmount.replace(/\D/g, ""));
    if (!amount || amount <= 0) {
      setAllocError("Nominal harus lebih dari 0.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(
        `/api/savings/${allocateGoal.goal.id}/allocate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount,
            direction: allocateGoal.direction,
            note: allocNote.trim() || null,
            date: allocDate,
          }),
        },
      );
      const data = (await res.json()) as {
        allocation?: SavingAllocationRow;
        error?: string;
      };
      if (!res.ok || !data.allocation) {
        setAllocError(data.error ?? "Gagal memproses alokasi.");
        return;
      }

      const newAlloc = data.allocation;
      setGoals((prev) =>
        prev.map((g) =>
          g.id === allocateGoal.goal.id
            ? {
                ...g,
                savedAmount: g.savedAmount + newAlloc.amount,
                allocations: [newAlloc, ...g.allocations],
              }
            : g,
        ),
      );
      setAllocateGoal(null);
      setAllocAmount("");
      setAllocNote("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Anggaran & Tabungan
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Siklus aktif: {cycleLabel}
        </p>
      </div>

      {/* Fund Allocation Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Saldo</span>
            <Wallet className="h-4 w-4" />
          </div>
          <div className="mt-1.5 text-lg font-bold">{formatIDR(totalBalance)}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Dialokasikan (Tabungan)</span>
            <PiggyBank className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
            {formatIDR(totalAllocated)}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-600 p-4 text-white shadow-xs dark:border-emerald-800">
          <div className="flex items-center justify-between text-xs text-emerald-100">
            <span>Dana Tersedia (Bebas)</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="mt-1.5 text-lg font-bold">
            {formatIDR(availableBalance)}
          </div>
        </div>
      </div>

      {/* Mobile-friendly Segmented Control */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setTab("budget")}
          className={`min-h-[42px] rounded-lg text-sm font-semibold transition ${
            tab === "budget"
              ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          Anggaran Siklus
        </button>
        <button
          type="button"
          onClick={() => setTab("savings")}
          className={`min-h-[42px] rounded-lg text-sm font-semibold transition ${
            tab === "savings"
              ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          Tabungan & Alokasi
        </button>
      </div>

      {tab === "budget" ? (
        <div className="space-y-5">
          {/* Overall Cycle Budget */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">
                  Anggaran Total Siklus Ini
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Batas total pengeluaran untuk 1 siklus bulanan.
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
                    <span className="font-bold">{formatIDR(cycleExpense)}</span>{" "}
                    / {formatIDR(monthlyLimit)}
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
            <h2 className="mb-4 text-sm font-semibold">
              Anggaran per Kategori
            </h2>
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
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sisihkan dana dari saldo bebas tanpa tercatat sebagai pengeluaran.
            </p>
            <button
              type="button"
              onClick={() => setGoalModalOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Tujuan Baru
            </button>
          </div>

          {goals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
              <Target className="mx-auto mb-2 h-8 w-8 text-slate-400" />
              <p className="text-sm font-medium">Belum ada tujuan tabungan</p>
              <p className="mt-1 text-xs text-slate-400">
                Buat target seperti Dana Darurat, Laptop, atau Mudik.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {goals.map((goal, idx) => {
                const pct =
                  goal.targetAmount > 0
                    ? Math.round((goal.savedAmount / goal.targetAmount) * 100)
                    : 0;
                return (
                  <div
                    key={goal.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold">{goal.name}</h3>
                          {goal.deadline && (
                            <p className="text-[11px] text-slate-400">
                              Target: {formatDateID(goal.deadline)}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(goal.id)}
                          aria-label={`Hapus ${goal.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-baseline justify-between text-xs">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {formatIDR(goal.savedAmount)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          dari {formatIDR(goal.targetAmount)} ({pct}%)
                        </span>
                      </div>

                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="animate-bar-x h-full rounded-full bg-emerald-500 transition-all"
                          style={{
                            width: `${Math.min(pct, 100)}%`,
                            animationDelay: `${idx * 65}ms`,
                          }}
                        />
                      </div>

                      {goal.allocations.length > 0 && (
                        <div className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                          {goal.allocations.slice(0, 3).map((a) => (
                            <div
                              key={a.id}
                              className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400"
                            >
                              <span className="truncate">
                                {formatDateID(a.date)}
                                {a.note ? ` · ${a.note}` : ""}
                              </span>
                              <span
                                className={`font-semibold ${
                                  a.amount >= 0
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-rose-600 dark:text-rose-400"
                                }`}
                              >
                                {a.amount >= 0 ? "+" : ""}
                                {formatIDR(a.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAllocError(null);
                          setAllocAmount("");
                          setAllocNote("");
                          setAllocateGoal({ goal, direction: "DEPOSIT" });
                        }}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <ArrowDownToLine className="h-3.5 w-3.5" />
                        Sisihkan
                      </button>
                      <button
                        type="button"
                        disabled={goal.savedAmount <= 0}
                        onClick={() => {
                          setAllocError(null);
                          setAllocAmount("");
                          setAllocNote("");
                          setAllocateGoal({ goal, direction: "WITHDRAW" });
                        }}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <ArrowUpFromLine className="h-3.5 w-3.5" />
                        Tarik
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* New Saving Goal Modal */}
      {goalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4">
          <div className="w-full rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-2xl dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">Tujuan Tabungan Baru</h2>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateGoal} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Nama Tujuan
                </label>
                <input
                  type="text"
                  required
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="Contoh: Dana Darurat, Laptop Baru"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Target Nominal (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={goalTarget}
                  onChange={(e) =>
                    setGoalTarget(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Contoh: 2000000"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Target Tanggal (opsional)
                </label>
                <input
                  type="date"
                  value={goalDeadline}
                  onChange={(e) => setGoalDeadline(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGoalModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Allocate / Withdraw Modal */}
      {allocateGoal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4">
          <div className="w-full rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-2xl dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">
                {allocateGoal.direction === "DEPOSIT"
                  ? `Sisihkan ke ${allocateGoal.goal.name}`
                  : `Tarik dari ${allocateGoal.goal.name}`}
              </h2>
              <button
                type="button"
                onClick={() => setAllocateGoal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitAllocation} className="space-y-3.5">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                  <span>Nominal (Rp)</span>
                  <span>
                    {allocateGoal.direction === "DEPOSIT"
                      ? `Dana bebas: ${formatIDR(availableBalance)}`
                      : `Tersimpan: ${formatIDR(allocateGoal.goal.savedAmount)}`}
                  </span>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={allocAmount}
                  onChange={(e) =>
                    setAllocAmount(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Contoh: 100000"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[50000, 100000, 250000, 500000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setAllocAmount(
                          String((Number(allocAmount || 0) || 0) + val),
                        )
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      +{val / 1000}rb
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={allocDate}
                    onChange={(e) => setAllocDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Catatan (opsional)
                  </label>
                  <input
                    type="text"
                    value={allocNote}
                    onChange={(e) => setAllocNote(e.target.value)}
                    placeholder="Misal: Sisa uang saku"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              {allocError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                  {allocError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAllocateGoal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {saving ? "Memproses..." : "Konfirmasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

