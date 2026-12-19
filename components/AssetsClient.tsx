"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Landmark,
  Layers,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { formatIDR } from "@/lib/cycle";

export type AssetCategoryKey =
  | "CASH_SAVING"
  | "EMERGENCY_FUND"
  | "INVESTMENT"
  | "OTHER";

const CATEGORY_META: Record<
  AssetCategoryKey,
  { label: string; barClass: string; badgeClass: string }
> = {
  CASH_SAVING: {
    label: "Kas & Tabungan",
    barClass: "bg-sky-500",
    badgeClass: "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
  },
  EMERGENCY_FUND: {
    label: "Dana Darurat",
    barClass: "bg-emerald-500",
    badgeClass:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
  },
  INVESTMENT: {
    label: "Investasi",
    barClass: "bg-violet-500",
    badgeClass:
      "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300",
  },
  OTHER: {
    label: "Lainnya",
    barClass: "bg-amber-500",
    badgeClass:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  },
};

export interface AssetRow {
  id: string;
  name: string;
  category: AssetCategoryKey;
  isActive: boolean;
}

export interface SnapshotItemRow {
  id: string;
  assetId: string;
  value: number;
  asset: { id: string; name: string; category: AssetCategoryKey };
}

export interface AssetSnapshotRow {
  id: string;
  monthKey: string;
  note: string | null;
  totalValue: number;
  items: SnapshotItemRow[];
}

interface AssetsClientProps {
  initialAssets: AssetRow[];
  initialSnapshots: AssetSnapshotRow[];
  currentMonthKey: string;
  appBalanceRef: number;
  appAllocatedRef: number;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  if (!y || !m) return monthKey;
  return new Intl.DateTimeFormat("id-ID", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

function formatCompactIDR(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}rb`;
  }
  return String(value);
}

export function AssetsClient({
  initialAssets,
  initialSnapshots,
  currentMonthKey,
  appBalanceRef,
  appAllocatedRef,
}: AssetsClientProps) {
  const router = useRouter();
  const [assets, setAssets] = useState<AssetRow[]>(initialAssets);
  const [snapshots, setSnapshots] =
    useState<AssetSnapshotRow[]>(initialSnapshots);

  // New Asset state
  const [newAssetName, setNewAssetName] = useState("");
  const [newAssetCat, setNewAssetCat] =
    useState<AssetCategoryKey>("INVESTMENT");

  // Snapshot Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [monthKey, setMonthKey] = useState(currentMonthKey);
  const [snapshotNote, setSnapshotNote] = useState("");
  const [itemValues, setItemValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string | null>(
    initialSnapshots.length > 0
      ? initialSnapshots[initialSnapshots.length - 1].id
      : null,
  );
  const [selectedCategory, setSelectedCategory] =
    useState<AssetCategoryKey | null>(null);

  const activeAssets = useMemo(
    () => assets.filter((a) => a.isActive),
    [assets],
  );

  const latestSnapshot =
    snapshots.length > 0 ? snapshots[snapshots.length - 1] : null;
  const prevSnapshot =
    snapshots.length > 1 ? snapshots[snapshots.length - 2] : null;

  const totalAssets = latestSnapshot?.totalValue ?? 0;
  const growthDelta =
    latestSnapshot && prevSnapshot
      ? latestSnapshot.totalValue - prevSnapshot.totalValue
      : null;
  const growthPct =
    latestSnapshot && prevSnapshot && prevSnapshot.totalValue > 0
      ? Math.round(
          ((latestSnapshot.totalValue - prevSnapshot.totalValue) /
            prevSnapshot.totalValue) *
            100,
        )
      : null;

  const composition = useMemo(() => {
    const map = new Map<AssetCategoryKey, number>();
    if (latestSnapshot) {
      for (const item of latestSnapshot.items) {
        map.set(
          item.asset.category,
          (map.get(item.asset.category) ?? 0) + item.value,
        );
      }
    }
    return (Object.keys(CATEGORY_META) as AssetCategoryKey[])
      .map((cat) => ({
        category: cat,
        label: CATEGORY_META[cat].label,
        barClass: CATEGORY_META[cat].barClass,
        amount: map.get(cat) ?? 0,
      }))
      .filter((c) => c.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [latestSnapshot]);

  const maxSnapshotVal = Math.max(
    1,
    ...snapshots.map((s) => s.totalValue),
  );

  function openSnapshotModal(targetMonth = currentMonthKey) {
    setError(null);
    setMonthKey(targetMonth);

    const existingForMonth = snapshots.find((s) => s.monthKey === targetMonth);
    const seedSource = existingForMonth ?? latestSnapshot;

    const initialMap: Record<string, string> = {};
    for (const a of activeAssets) {
      const found = seedSource?.items.find((i) => i.assetId === a.id);
      initialMap[a.id] = found ? String(found.value) : "0";
    }
    setItemValues(initialMap);
    setSnapshotNote(existingForMonth?.note ?? "");
    setModalOpen(true);
  }

  function handleMonthChange(nextMonth: string) {
    setMonthKey(nextMonth);
    const existingForMonth = snapshots.find((s) => s.monthKey === nextMonth);
    if (existingForMonth) {
      const map: Record<string, string> = {};
      for (const a of activeAssets) {
        const found = existingForMonth.items.find((i) => i.assetId === a.id);
        map[a.id] = found ? String(found.value) : "0";
      }
      setItemValues(map);
      setSnapshotNote(existingForMonth.note ?? "");
    }
  }

  async function handleAddAsset(e: React.FormEvent) {
    e.preventDefault();
    const name = newAssetName.trim();
    if (!name) return;

    const res = await fetch("/api/assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, category: newAssetCat }),
    });
    if (res.ok) {
      const data = (await res.json()) as { asset: AssetRow };
      setAssets((prev) => [...prev, data.asset]);
      setNewAssetName("");
      router.refresh();
    }
  }

  async function handleDeleteAsset(id: string) {
    if (!confirm("Hapus pos aset ini? Data di snapshot lama juga akan terhapus.")) {
      return;
    }
    const res = await fetch(`/api/assets/${id}`, { method: "DELETE" });
    if (res.ok) {
      setAssets((prev) => prev.filter((a) => a.id !== id));
      router.refresh();
    }
  }

  async function handleSaveSnapshot(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const items = activeAssets.map((a) => ({
      assetId: a.id,
      value: Number((itemValues[a.id] ?? "0").replace(/\D/g, "")) || 0,
    }));

    if (items.length === 0) {
      setError("Tambahkan minimal satu pos aset terlebih dahulu.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/assets/snapshots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthKey,
          note: snapshotNote.trim() || null,
          items,
        }),
      });
      const data = (await res.json()) as {
        snapshot?: AssetSnapshotRow;
        error?: string;
      };
      if (!res.ok || !data.snapshot) {
        setError(data.error ?? "Gagal menyimpan snapshot.");
        return;
      }

      const saved = data.snapshot;
      setSnapshots((prev) => {
        const filtered = prev.filter((s) => s.monthKey !== saved.monthKey);
        return [...filtered, saved].sort((a, b) =>
          a.monthKey.localeCompare(b.monthKey),
        );
      });
      setModalOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSnapshot(id: string) {
    if (!confirm("Hapus catatan snapshot bulan ini?")) return;
    const res = await fetch(`/api/assets/snapshots/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSnapshots((prev) => prev.filter((s) => s.id !== id));
      router.refresh();
    }
  }

  const modalTotalPreview = activeAssets.reduce(
    (sum, a) =>
      sum + (Number((itemValues[a.id] ?? "0").replace(/\D/g, "")) || 0),
    0,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Perkembangan Aset Finansial
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pantau pertumbuhan total aset dari tabungan, dana darurat, dan investasi tiap bulan.
          </p>
        </div>
        <button
          type="button"
          disabled={activeAssets.length === 0}
          onClick={() => openSnapshotModal(currentMonthKey)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Catat Snapshot Bulan Ini
        </button>
      </div>

      {/* Total Asset Hero Card */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-600 p-5 text-white shadow-xs dark:border-emerald-800">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-100">
            <span>
              Total Aset{" "}
              {latestSnapshot
                ? `(${formatMonthLabel(latestSnapshot.monthKey)})`
                : ""}
            </span>
            <Landmark className="h-4 w-4" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            {formatIDR(totalAssets)}
          </div>
          {growthDelta !== null ? (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-50">
              {growthDelta >= 0 ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" />
              )}
              <span>
                {growthDelta >= 0 ? "+" : ""}
                {formatIDR(growthDelta)}
                {growthPct !== null
                  ? ` (${growthPct >= 0 ? "+" : ""}${growthPct}%)`
                  : ""}{" "}
                vs bulan sebelumnya
              </span>
            </div>
          ) : (
            <div className="mt-1.5 text-xs text-emerald-100">
              Catat minimal 2 bulan snapshot untuk melihat pertumbuhan.
            </div>
          )}
        </div>

        {/* Asset Composition */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold">Komposisi Aset Terbaru</h2>
            </div>
            {composition.length > 0 && (
              <span className="text-[11px] text-slate-400">Ketuk untuk detail</span>
            )}
          </div>
          {selectedCategory && (() => {
            const sel = composition.find((c) => c.category === selectedCategory);
            if (!sel) return null;
            const pct = totalAssets > 0 ? Math.round((sel.amount / totalAssets) * 100) : 0;
            return (
              <div className="mb-3 flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2 text-xs dark:bg-slate-800">
                <span className="font-semibold">{sel.label}</span>
                <span>
                  <strong>{formatIDR(sel.amount)}</strong> · {pct}%
                </span>
              </div>
            );
          })()}
          {composition.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">
              Belum ada snapshot aset tercatat.
            </p>
          ) : (
            <div className="space-y-2">
              {composition.map((c, idx) => {
                const pct =
                  totalAssets > 0 ? Math.round((c.amount / totalAssets) * 100) : 0;
                const isSelected = selectedCategory === c.category;
                return (
                  <button
                    key={c.category}
                    type="button"
                    onClick={() =>
                      setSelectedCategory(isSelected ? null : c.category)
                    }
                    className={`group block w-full rounded-xl p-1.5 text-left transition ${
                      isSelected
                        ? "bg-slate-100/90 ring-1 ring-slate-300 dark:bg-slate-800/80 dark:ring-slate-700"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 transition-colors group-hover:text-slate-950 dark:text-slate-200 dark:group-hover:text-white">
                        {c.label}
                      </span>
                      <span className="font-semibold">
                        {formatIDR(c.amount)}{" "}
                        <span className="text-slate-400">· {pct}%</span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`animate-bar-x h-full rounded-full transition-opacity group-hover:opacity-85 ${c.barClass}`}
                        style={{
                          width: `${Math.max(pct, 4)}%`,
                          animationDelay: `${idx * 65}ms`,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Monthly Growth Line Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">
              Grafik Pertumbuhan Total Aset
            </h2>
            {snapshots.length > 0 && (
              <p className="text-[11px] text-slate-400">
                Ketuk titik bulan untuk melihat nilai aset
              </p>
            )}
          </div>
        </div>
        {(() => {
          const sel =
            snapshots.find((s) => s.id === selectedSnapshotId) ??
            latestSnapshot;
          if (!sel) return null;
          return (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-100 px-3.5 py-2 text-xs dark:bg-slate-800">
              <span className="font-semibold">
                {formatMonthLabel(sel.monthKey)}
                {sel.note ? ` · ${sel.note}` : ""}
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatIDR(sel.totalValue)}
              </span>
            </div>
          );
        })()}
        {snapshots.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            Tambahkan pos aset di bawah, lalu klik &ldquo;Catat Snapshot Bulan Ini&rdquo;.
          </p>
        ) : (
          (() => {
            const chartSnapshots = snapshots.slice(-12);
            const W = 640;
            const H = 210;
            const PAD_L = 48;
            const PAD_R = 20;
            const PAD_T = 24;
            const PAD_B = 28;
            const plotW = W - PAD_L - PAD_R;
            const plotH = H - PAD_T - PAD_B;

            const getX = (idx: number) =>
              chartSnapshots.length <= 1
                ? PAD_L + plotW / 2
                : PAD_L + (idx / (chartSnapshots.length - 1)) * plotW;

            const getY = (val: number) =>
              PAD_T + plotH - (val / maxSnapshotVal) * plotH;

            const linePath = chartSnapshots
              .map(
                (s, i) =>
                  `${i === 0 ? "M" : "L"}${getX(i).toFixed(1)},${getY(s.totalValue).toFixed(1)}`,
              )
              .join(" ");

            const areaPath =
              chartSnapshots.length > 1
                ? `${linePath} L${getX(chartSnapshots.length - 1).toFixed(1)},${(PAD_T + plotH).toFixed(1)} L${getX(0).toFixed(1)},${(PAD_T + plotH).toFixed(1)} Z`
                : "";

            return (
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="h-52 w-full min-w-[420px] select-none"
                  role="img"
                  aria-label="Grafik garis pertumbuhan total aset bulanan"
                >
                  <defs>
                    <linearGradient id="emeraldArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = PAD_T + plotH * (1 - t);
                    const val = Math.round(maxSnapshotVal * t);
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

                  {areaPath && <path d={areaPath} fill="url(#emeraldArea)" />}

                  {chartSnapshots.length > 1 && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="animate-line-draw"
                    />
                  )}

                  {chartSnapshots.map((s, idx) => {
                    const x = getX(idx);
                    const y = getY(s.totalValue);
                    const isSelected =
                      (selectedSnapshotId ?? latestSnapshot?.id) === s.id;

                    const boxW = 114;
                    const boxH = 34;
                    const boxX = Math.min(
                      Math.max(x - boxW / 2, PAD_L),
                      W - PAD_R - boxW,
                    );
                    const boxY = Math.max(4, y - boxH - 10);

                    return (
                      <g key={s.id}>
                        <text
                          x={x}
                          y={H - 6}
                          textAnchor="middle"
                          className={`text-[10.5px] ${
                            isSelected
                              ? "fill-emerald-600 font-bold dark:fill-emerald-400"
                              : "fill-slate-400"
                          }`}
                        >
                          {formatMonthLabel(s.monthKey)}
                        </text>

                        {isSelected && (
                          <line
                            x1={x}
                            x2={x}
                            y1={PAD_T}
                            y2={PAD_T + plotH}
                            stroke="#10b981"
                            strokeOpacity="0.35"
                            strokeWidth="1.5"
                          />
                        )}

                        <circle
                          cx={x}
                          cy={y}
                          r={isSelected ? 5.5 : 3.5}
                          fill="#10b981"
                          stroke="#ffffff"
                          strokeWidth={isSelected ? 2 : 1.5}
                        />

                        {isSelected && (
                          <g className="pointer-events-none">
                            <rect
                              x={boxX}
                              y={boxY}
                              width={boxW}
                              height={boxH}
                              rx={8}
                              className="fill-slate-900 dark:fill-slate-100"
                            />
                            <text
                              x={boxX + boxW / 2}
                              y={boxY + 13}
                              textAnchor="middle"
                              className="fill-white text-[9.5px] font-semibold dark:fill-slate-900"
                            >
                              {formatMonthLabel(s.monthKey)}
                            </text>
                            <text
                              x={boxX + boxW / 2}
                              y={boxY + 26}
                              textAnchor="middle"
                              className="fill-emerald-300 text-[10px] font-bold dark:fill-emerald-600"
                            >
                              {formatIDR(s.totalValue)}
                            </text>
                          </g>
                        )}

                        <circle
                          cx={x}
                          cy={y}
                          r={16}
                          fill="transparent"
                          className="cursor-pointer"
                          onClick={() => setSelectedSnapshotId(s.id)}
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>
            );
          })()
        )}
      </section>

      {/* Manage Asset List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-1 text-sm font-semibold">Daftar Pos Aset</h2>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Daftarkan semua pos asetmu di sini (misal: Bibit Reksa Dana, Dana Darurat SeaBank, Tabungan BCA, Emas).
        </p>

        <form
          onSubmit={handleAddAsset}
          className="mb-4 flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="text"
            value={newAssetName}
            onChange={(e) => setNewAssetName(e.target.value)}
            placeholder="Nama aset (contoh: Bibit Reksa Dana)..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
          />
          <select
            value={newAssetCat}
            onChange={(e) =>
              setNewAssetCat(e.target.value as AssetCategoryKey)
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="CASH_SAVING">Kas & Tabungan</option>
            <option value="EMERGENCY_FUND">Dana Darurat</option>
            <option value="INVESTMENT">Investasi</option>
            <option value="OTHER">Lainnya</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 dark:bg-slate-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Aset
          </button>
        </form>

        {assets.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">
            Belum ada pos aset yang didaftarkan.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
            {assets.map((a) => {
              const meta = CATEGORY_META[a.category];
              return (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{a.name}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAsset(a.id)}
                    aria-label={`Hapus aset ${a.name}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Snapshot History */}
      {snapshots.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-sm font-semibold">Riwayat Snapshot Bulanan</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...snapshots].reverse().map((s) => (
              <div key={s.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">
                      {formatMonthLabel(s.monthKey)}
                      {s.note && (
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          · {s.note}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {s.items.map((i) => (
                        <span key={i.id}>
                          {i.asset.name}: {formatIDR(i.value)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {formatIDR(s.totalValue)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openSnapshotModal(s.monthKey)}
                      className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSnapshot(s.id)}
                      aria-label={`Hapus snapshot ${s.monthKey}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Snapshot Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">
                Catat Snapshot Aset Bulanan
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Referensi aplikasi saat ini: Saldo Gabungan{" "}
              <strong>{formatIDR(appBalanceRef)}</strong> · Tabungan Teralokasi{" "}
              <strong>{formatIDR(appAllocatedRef)}</strong>
            </div>

            <form onSubmit={handleSaveSnapshot} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Bulan Snapshot
                  </label>
                  <input
                    type="month"
                    required
                    value={monthKey}
                    onChange={(e) => handleMonthChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Catatan (opsional)
                  </label>
                  <input
                    type="text"
                    value={snapshotNote}
                    onChange={(e) => setSnapshotNote(e.target.value)}
                    placeholder="Misal: Akhir bulan gajian"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                {activeAssets.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col gap-1 rounded-xl border border-slate-100 bg-slate-50/60 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div>
                      <div className="text-sm font-medium">{a.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {CATEGORY_META[a.category].label}
                      </div>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={itemValues[a.id] ?? "0"}
                      onChange={(e) =>
                        setItemValues((prev) => ({
                          ...prev,
                          [a.id]: e.target.value.replace(/\D/g, ""),
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-right text-sm font-semibold outline-none focus:border-emerald-500 sm:w-44 dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm dark:bg-emerald-950/40">
                <span className="font-medium text-emerald-900 dark:text-emerald-200">
                  Total Aset Bulan Ini
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  {formatIDR(modalTotalPreview)}
                </span>
              </div>

              {error && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Snapshot"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

