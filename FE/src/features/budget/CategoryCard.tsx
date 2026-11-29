import { useState } from "react";
import { Check, ChevronDown, Pencil, Trash2, X } from "lucide-react";
import { formatIDR } from "../../utils";
import { useApp } from "../../hooks/useAppContext";
import { ItemForm } from "./ItemForm";
import { useBudgetStore } from "./budget.store";
import { categoryTotal, monthlyCost } from "./budget.utils";
import type { BudgetCategory } from "./budget.types";

export function CategoryCard({ category }: { category: BudgetCategory }) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(category.nama);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const { showToast } = useApp();

  const updateCategory = useBudgetStore((s) => s.updateCategory);
  const addItem = useBudgetStore((s) => s.addItem);
  const updateItem = useBudgetStore((s) => s.updateItem);
  const removeItem = useBudgetStore((s) => s.removeItem);
  const removeCategory = useBudgetStore((s) => s.removeCategory);

  const editingItem = category.items.find((i) => i.id === editingId);

  async function handleRenameCategory() {
    if (busy) return;
    const trimmed = nameInput.trim();
    if (!trimmed) {
      showToast("⚠ Nama kategori wajib diisi");
      return;
    }
    if (trimmed === category.nama) {
      setEditingName(false);
      return;
    }
    setBusy(true);
    try {
      await updateCategory(category.id, trimmed);
      setEditingName(false);
      showToast(`✅ Kategori diubah menjadi ${trimmed}`);
    } catch (err) {
      showToast(
        `❌ ${err instanceof Error ? err.message : "Gagal mengubah nama kategori"}`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveItem(itemId: string, itemNama: string) {
    if (busy) return;
    setBusy(true);
    try {
      await removeItem(category.id, itemId);
      if (itemId === editingId) setEditingId(null);
      showToast(`🗑 ${itemNama} dihapus`);
    } catch (err) {
      showToast(
        `❌ ${err instanceof Error ? err.message : "Gagal menghapus sub item"}`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveCategory() {
    if (busy) return;
    setBusy(true);
    try {
      await removeCategory(category.id);
      showToast(`🗑 Kategori ${category.nama} dihapus`);
    } catch (err) {
      showToast(
        `❌ ${err instanceof Error ? err.message : "Gagal menghapus kategori"}`,
      );
      setBusy(false);
    }
  }

  return (
    <div className="mb-3 bg-surface border border-border rounded-[18px] overflow-hidden">
      {editingName ? (
        <div className="flex items-center gap-2 px-4 py-3">
          <input
            value={nameInput}
            disabled={busy}
            autoFocus
            onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void handleRenameCategory();
              if (e.key === "Escape") {
                setNameInput(category.nama);
                setEditingName(false);
              }
            }}
            placeholder="Nama kategori"
            className="flex-1 min-w-0 bg-bg border-[1.5px] border-amber rounded-xl px-3 py-1.5 text-sm font-bold text-ink outline-none disabled:opacity-60"
          />
          <button
            type="button"
            disabled={busy}
            aria-label="Simpan nama kategori"
            onClick={() => void handleRenameCategory()}
            className="w-8 h-8 rounded-lg bg-ink text-bg flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <Check size={15} />
          </button>
          <button
            type="button"
            disabled={busy}
            aria-label="Batal edit nama kategori"
            onClick={() => {
              setNameInput(category.nama);
              setEditingName(false);
            }}
            className="w-8 h-8 rounded-lg bg-bg border border-border text-ink-2 flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <X size={15} />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1 pr-3">
          <button
            type="button"
            onClick={() => {
              setOpen((p) => !p);
              setConfirmDelete(false);
            }}
            className="flex-1 min-w-0 flex items-center gap-3 pl-4 py-3.5 text-left cursor-pointer"
          >
            <ChevronDown
              size={18}
              className={`text-ink-3 shrink-0 transition-transform duration-200 ${open ? "" : "-rotate-90"}`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-bold text-ink truncate">
                {category.nama}
              </p>
              <p className="text-xs text-ink-3">
                {category.items.length} sub item
              </p>
            </div>
            <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-lg whitespace-nowrap bg-amber-light text-amber border border-amber-mid/50">
              Rp {formatIDR(categoryTotal(category))}/bln
            </span>
          </button>
          <button
            type="button"
            aria-label={`Edit kategori ${category.nama}`}
            onClick={() => {
              setNameInput(category.nama);
              setEditingName(true);
              setConfirmDelete(false);
            }}
            className="p-2 rounded-lg text-ink-3 hover:text-amber active:bg-amber-light cursor-pointer transition-colors"
          >
            <Pencil size={15} />
          </button>
        </div>
      )}

      {open && (
        <>
          {category.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center border-t border-border"
            >
              <button
                type="button"
                onClick={() =>
                  setEditingId(item.id === editingId ? null : item.id)
                }
                className={`flex-1 min-w-0 flex items-center gap-2 px-4 py-3 text-left cursor-pointer active:bg-amber-light transition-colors ${
                  item.id === editingId ? "bg-amber-light" : ""
                }`}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">
                    {item.nama}
                  </p>
                  <p className="text-xs text-ink-3 font-mono">
                    Rp {formatIDR(item.harga)} ÷ {item.lama} bln
                  </p>
                </div>
                <span className="text-sm font-bold font-mono text-ink whitespace-nowrap">
                  Rp {formatIDR(monthlyCost(item))}/bln
                </span>
              </button>
              <button
                type="button"
                disabled={busy}
                aria-label={`Hapus ${item.nama}`}
                onClick={() => void handleRemoveItem(item.id, item.nama)}
                className="px-3.5 py-3 text-ink-3 hover:text-red active:text-red cursor-pointer transition-colors disabled:opacity-50"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}

          <ItemForm
            key={editingId ?? "new"}
            editing={editingItem}
            onCancel={() => setEditingId(null)}
            onSubmit={async (value) => {
              if (editingItem) {
                await updateItem(category.id, editingItem.id, value);
                setEditingId(null);
                showToast(`✅ ${value.nama} diperbarui`);
              } else {
                await addItem(category.id, value);
                showToast(`✅ ${value.nama} ditambahkan`);
              }
            }}
          />

          {confirmDelete ? (
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-red-light border-t border-border">
              <span className="text-xs font-semibold text-red truncate">
                Hapus kategori {category.nama}?
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1 rounded-lg bg-surface border border-border text-xs font-bold text-ink-2 cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRemoveCategory()}
                  className="px-3 py-1 rounded-lg bg-red text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {busy ? "Menghapus..." : "Hapus"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full py-2.5 text-xs font-semibold text-red border-t border-border cursor-pointer active:bg-red-light transition-colors"
            >
              Hapus kategori
            </button>
          )}
        </>
      )}
    </div>
  );
}
