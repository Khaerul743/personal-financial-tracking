"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, CreditCard, KeyRound, Plus, Trash2 } from "lucide-react";

interface PaymentMethodItem {
  id: string;
  name: string;
  type: string;
  isActive: boolean;
  _count: { transactions: number };
}

interface SettingsClientProps {
  initialCycleStartDay: number;
  initialPaymentMethods: PaymentMethodItem[];
}

export function SettingsClient({
  initialCycleStartDay,
  initialPaymentMethods,
}: SettingsClientProps) {
  const router = useRouter();
  const [cycleStartDay, setCycleStartDay] = useState(initialCycleStartDay);
  const [cycleMsg, setCycleMsg] = useState<string | null>(null);

  const [methods, setMethods] = useState<PaymentMethodItem[]>(
    initialPaymentMethods,
  );
  const [newMethodName, setNewMethodName] = useState("");
  const [newMethodType, setNewMethodType] = useState("BANK");

  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  async function handleSaveCycle(e: React.FormEvent) {
    e.preventDefault();
    setCycleMsg(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cycleStartDay }),
    });
    if (res.ok) {
      setCycleMsg("Tanggal mulai siklus berhasil disimpan.");
      router.refresh();
    } else {
      setCycleMsg("Gagal menyimpan pengaturan siklus.");
    }
  }

  async function handleAddMethod(e: React.FormEvent) {
    e.preventDefault();
    const name = newMethodName.trim();
    if (!name) return;

    const res = await fetch("/api/payment-methods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, type: newMethodType }),
    });
    if (res.ok) {
      const data = (await res.json()) as { paymentMethod: PaymentMethodItem };
      setMethods((prev) => [...prev, data.paymentMethod]);
      setNewMethodName("");
      router.refresh();
    }
  }

  async function handleToggleMethod(id: string, isActive: boolean) {
    const res = await fetch(`/api/payment-methods/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    if (res.ok) {
      setMethods((prev) =>
        prev.map((m) => (m.id === id ? { ...m, isActive: !isActive } : m)),
      );
      router.refresh();
    }
  }

  async function handleDeleteMethod(id: string) {
    if (!confirm("Hapus metode pembayaran ini?")) return;
    const res = await fetch(`/api/payment-methods/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMethods((prev) => prev.filter((m) => m.id !== id));
      router.refresh();
    }
  }

  async function handleChangePin(e: React.FormEvent) {
    e.preventDefault();
    setPinMsg(null);

    if (!/^\d{4,8}$/.test(newPin)) {
      setPinMsg({ ok: false, text: "PIN baru harus 4–8 digit angka." });
      return;
    }
    if (newPin !== confirmPin) {
      setPinMsg({ ok: false, text: "Konfirmasi PIN baru tidak cocok." });
      return;
    }

    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPin, newPin }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };

    if (!res.ok) {
      setPinMsg({ ok: false, text: data.error ?? "Gagal mengubah PIN." });
      return;
    }

    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setPinMsg({ ok: true, text: "PIN berhasil diperbarui." });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Pengaturan
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Atur siklus tanggal keuangan, metode pembayaran, dan PIN keamanan.
        </p>
      </div>

      {/* Cycle Start Day */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
          <Calendar className="h-4 w-4 text-emerald-600" />
          Tanggal Mulai Siklus Bulanan
        </h2>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Sesuaikan dengan tanggal kiriman bulanan dari orang tua atau stipend magang (1–28).
        </p>

        <form onSubmit={handleSaveCycle} className="flex flex-wrap items-center gap-3">
          <select
            value={cycleStartDay}
            onChange={(e) => setCycleStartDay(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium outline-none dark:border-slate-700 dark:bg-slate-800"
          >
            {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
              <option key={day} value={day}>
                Setiap tanggal {day}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Simpan Siklus
          </button>
          {cycleMsg && (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {cycleMsg}
            </span>
          )}
        </form>
      </section>

      {/* Payment Methods */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
          <CreditCard className="h-4 w-4 text-sky-500" />
          Metode Pembayaran
        </h2>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Kelola metode pembayaran yang muncul saat mencatat transaksi.
        </p>

        <div className="mb-4 divide-y divide-slate-100 rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
          {methods.map((pm) => (
            <div
              key={pm.id}
              className="flex items-center justify-between px-3.5 py-2.5 text-sm"
            >
              <div className="flex items-center gap-2">
                <span className="font-medium">{pm.name}</span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {pm.type}
                </span>
                <span className="text-xs text-slate-400">
                  ({pm._count.transactions} transaksi)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleMethod(pm.id, pm.isActive)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    pm.isActive
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800"
                  }`}
                >
                  {pm.isActive ? "Aktif" : "Nonaktif"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteMethod(pm.id)}
                  aria-label={`Hapus ${pm.name}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddMethod} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={newMethodName}
            onChange={(e) => setNewMethodName(e.target.value)}
            placeholder="Tambah metode (misal: Tunai, SeaBank)..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
          />
          <select
            value={newMethodType}
            onChange={(e) => setNewMethodType(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="BANK">Bank</option>
            <option value="EWALLET">E-Wallet</option>
            <option value="CASH">Tunai</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 dark:bg-slate-700"
          >
            <Plus className="h-4 w-4" />
            Tambah
          </button>
        </form>
      </section>

      {/* Change PIN */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
          <KeyRound className="h-4 w-4 text-amber-500" />
          Ubah PIN Akses
        </h2>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Gunakan 4–8 digit angka untuk membuka aplikasi.
        </p>

        <form onSubmit={handleChangePin} className="max-w-sm space-y-3">
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            required
            value={currentPin}
            onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ""))}
            placeholder="PIN saat ini"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            required
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
            placeholder="PIN baru (4–8 digit)"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            required
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
            placeholder="Konfirmasi PIN baru"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
          />
          {pinMsg && (
            <p
              className={`text-xs font-medium ${
                pinMsg.ok
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {pinMsg.text}
            </p>
          )}
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Perbarui PIN
          </button>
        </form>
      </section>
    </div>
  );
}

