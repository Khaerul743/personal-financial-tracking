"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Plus, Tag, Trash2, X } from "lucide-react";

interface CategoryWithItems {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  color: string | null;
  items: Array<{ id: string; name: string }>;
  _count: { transactions: number };
}

interface PlaceWithCount {
  id: string;
  name: string;
  _count: { transactions: number };
}

interface CategoriesClientProps {
  initialCategories: CategoryWithItems[];
  initialPlaces: PlaceWithCount[];
}

export function CategoriesClient({
  initialCategories,
  initialPlaces,
}: CategoriesClientProps) {
  const router = useRouter();
  const [categories, setCategories] =
    useState<CategoryWithItems[]>(initialCategories);
  const [places, setPlaces] = useState<PlaceWithCount[]>(initialPlaces);

  const [newCatName, setNewCatName] = useState("");
  const [newCatType, setNewCatType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [itemInputs, setItemInputs] = useState<Record<string, string>>({});
  const [newPlaceName, setNewPlaceName] = useState("");

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const name = newCatName.trim();
    if (!name) return;

    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, type: newCatType }),
    });
    if (res.ok) {
      const data = (await res.json()) as { category: CategoryWithItems };
      setCategories((prev) => [...prev, data.category]);
      setNewCatName("");
      router.refresh();
    }
  }

  async function handleDeleteCategory(id: string) {
    if (!confirm("Hapus kategori ini? Transaksi lama tetap tersimpan.")) return;
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      router.refresh();
    }
  }

  async function handleAddItem(categoryId: string) {
    const name = (itemInputs[categoryId] ?? "").trim();
    if (!name) return;

    const res = await fetch(`/api/categories/${categoryId}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const data = (await res.json()) as { item: { id: string; name: string } };
      setCategories((prev) =>
        prev.map((c) =>
          c.id === categoryId ? { ...c, items: [...c.items, data.item] } : c,
        ),
      );
      setItemInputs((prev) => ({ ...prev, [categoryId]: "" }));
      router.refresh();
    }
  }

  async function handleDeleteItem(categoryId: string, itemId: string) {
    const res = await fetch(`/api/items/${itemId}`, { method: "DELETE" });
    if (res.ok) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === categoryId
            ? { ...c, items: c.items.filter((i) => i.id !== itemId) }
            : c,
        ),
      );
      router.refresh();
    }
  }

  async function handleAddPlace(e: React.FormEvent) {
    e.preventDefault();
    const name = newPlaceName.trim();
    if (!name) return;

    const res = await fetch("/api/places", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const data = (await res.json()) as { place: PlaceWithCount };
      setPlaces((prev) => {
        if (prev.some((p) => p.id === data.place.id)) return prev;
        return [...prev, data.place].sort((a, b) =>
          a.name.localeCompare(b.name),
        );
      });
      setNewPlaceName("");
      router.refresh();
    }
  }

  async function handleDeletePlace(id: string) {
    if (!confirm("Hapus tempat ini?")) return;
    const res = await fetch(`/api/places/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPlaces((prev) => prev.filter((p) => p.id !== id));
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Kategori, Item & Tempat
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Sesuaikan kategori pengeluaran, item harian, dan daftar nama tempat/merchant.
        </p>
      </div>

      {/* Add Category Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <Tag className="h-4 w-4 text-emerald-600" />
          Tambah Kategori Baru
        </h2>
        <form onSubmit={handleAddCategory} className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Nama kategori..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
          />
          <select
            value={newCatType}
            onChange={(e) =>
              setNewCatType(e.target.value as "EXPENSE" | "INCOME")
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="EXPENSE">Pengeluaran</option>
            <option value="INCOME">Pemasukan</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Tambah
          </button>
        </form>
      </section>

      {/* Categories Grid */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: cat.color || "#64748b" }}
                  />
                  <h3 className="text-sm font-semibold">{cat.name}</h3>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                      cat.type === "INCOME"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                    }`}
                  >
                    {cat.type === "INCOME" ? "Pemasukan" : "Pengeluaran"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id)}
                  aria-label={`Hapus kategori ${cat.name}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {cat.type === "EXPENSE" && (
                <div className="mb-4 flex flex-wrap gap-1.5">
                  {cat.items.length === 0 ? (
                    <span className="text-xs text-slate-400">Belum ada item.</span>
                  ) : (
                    cat.items.map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {item.name}
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(cat.id, item.id)}
                          aria-label={`Hapus item ${item.name}`}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              )}
            </div>

            {cat.type === "EXPENSE" && (
              <div className="flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <input
                  type="text"
                  value={itemInputs[cat.id] ?? ""}
                  onChange={(e) =>
                    setItemInputs((prev) => ({
                      ...prev,
                      [cat.id]: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddItem(cat.id);
                    }
                  }}
                  placeholder="Tambah item baru..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="button"
                  onClick={() => handleAddItem(cat.id)}
                  className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600"
                >
                  + Item
                </button>
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Places / Merchants */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold">
          <MapPin className="h-4 w-4 text-amber-500" />
          Daftar Nama Tempat / Merchant
        </h2>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Tempat baru yang diketik saat mencatat transaksi juga otomatis tersimpan di sini.
        </p>

        <form onSubmit={handleAddPlace} className="mb-4 flex gap-2">
          <input
            type="text"
            value={newPlaceName}
            onChange={(e) => setNewPlaceName(e.target.value)}
            placeholder="Contoh: Warteg Bahari, Indomaret..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Tambah
          </button>
        </form>

        {places.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">
            Belum ada tempat tersimpan.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {places.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {p.name}
                <span className="text-slate-400">({p._count.transactions})</span>
                <button
                  type="button"
                  onClick={() => handleDeletePlace(p.id)}
                  aria-label={`Hapus tempat ${p.name}`}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

