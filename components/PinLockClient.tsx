"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, Wallet } from "lucide-react";

interface PinLockClientProps {
  hasPin: boolean;
}

export function PinLockClient({ hasPin }: PinLockClientProps) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!/^\d{4,8}$/.test(pin)) {
      setError("PIN harus 4–8 digit angka.");
      return;
    }

    if (!hasPin && pin !== confirmPin) {
      setError("Konfirmasi PIN tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: hasPin ? "login" : "setup",
          pin,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal memproses PIN.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            {hasPin ? <Lock className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <Wallet className="h-3.5 w-3.5" />
            Personal Finance
          </div>
          <h1 className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">
            {hasPin ? "Masukkan PIN" : "Buat PIN Akses"}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {hasPin
              ? "Buka catatan keuangan pribadimu."
              : "Atur PIN 4–8 digit untuk melindungi catatan keuanganmu."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="pin-input"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {hasPin ? "PIN" : "PIN Baru (4–8 digit)"}
            </label>
            <input
              id="pin-input"
              type="password"
              inputMode="numeric"
              pattern="\d*"
              maxLength={8}
              autoFocus
              required
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-lg font-mono tracking-[0.4em] text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {!hasPin && (
            <div>
              <label
                htmlFor="confirm-pin-input"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Konfirmasi PIN
              </label>
              <input
                id="confirm-pin-input"
                type="password"
                inputMode="numeric"
                pattern="\d*"
                maxLength={8}
                required
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-lg font-mono tracking-[0.4em] text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? "Memproses..." : hasPin ? "Buka Aplikasi" : "Simpan & Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}

