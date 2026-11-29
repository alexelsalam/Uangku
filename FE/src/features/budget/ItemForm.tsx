import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { formatIDR } from "../../utils";
import { monthlyCost, parseNumber } from "./budget.utils";
import type { BudgetItem, BudgetItemInput } from "./budget.types";

interface Props {
  editing?: BudgetItem;
  onSubmit: (value: BudgetItemInput) => Promise<void> | void;
  onCancel?: () => void;
}

const inputCls =
  "w-full min-w-0 bg-surface border-[1.5px] border-border rounded-xl px-3 py-2.5 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-amber transition-colors disabled:opacity-60";

export function ItemForm({ editing, onSubmit, onCancel }: Props) {
  const [nama, setNama] = useState(editing?.nama ?? "");
  const [harga, setHarga] = useState(editing ? String(editing.harga) : "");
  const [lama, setLama] = useState(editing ? String(editing.lama) : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const h = parseNumber(harga);
  const l = parseNumber(lama);

  const change =
    (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
      set(e.target.value);
      setError("");
    };

  async function submit() {
    if (saving) return;
    if (!nama.trim()) return setError("Isi nama sub item");
    if (h <= 0) return setError("Harga harus lebih dari 0");
    if (l < 1) return setError("Lama pemakaian minimal 1 bulan");

    setSaving(true);
    setError("");
    try {
      await onSubmit({ nama: nama.trim(), harga: h, lama: l });
      if (!editing) {
        setNama("");
        setHarga("");
        setLama("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan sub item");
    } finally {
      setSaving(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") void submit();
  }

  return (
    <div className="px-4 py-3.5 border-t border-border bg-bg">
      <div className="flex flex-col gap-2">
        <input
          className={inputCls}
          placeholder="Nama sub item (mis. Ganti oli)"
          value={nama}
          disabled={saving}
          onChange={change(setNama)}
          onKeyDown={handleKeyDown}
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            className={`${inputCls} font-mono`}
            placeholder="Harga (Rp)"
            inputMode="numeric"
            value={harga}
            disabled={saving}
            onChange={change(setHarga)}
            onKeyDown={handleKeyDown}
          />
          <input
            className={`${inputCls} font-mono`}
            placeholder="Lama (bulan)"
            inputMode="numeric"
            value={lama}
            disabled={saving}
            onChange={change(setLama)}
            onKeyDown={handleKeyDown}
          />
        </div>
      </div>

      <p className="text-xs text-ink-2 my-2.5 min-h-[18px] font-mono">
        {h > 0 && l >= 1
          ? `Rp ${formatIDR(h)} ÷ ${l} bln = Rp ${formatIDR(monthlyCost({ harga: h, lama: l }))} / bln`
          : "Isi harga & lama pemakaian untuk hitung cicilan bulanan"}
      </p>
      {error && <p className="text-xs text-red font-semibold mb-2">{error}</p>}

      <div className="flex gap-2">
        {editing && onCancel && (
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl bg-surface border-[1.5px] border-border text-sm font-bold text-ink-2 flex items-center gap-1.5 cursor-pointer active:bg-amber-light transition-colors disabled:opacity-60"
          >
            <X size={15} /> Batal
          </button>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={() => void submit()}
          className="flex-1 py-2.5 rounded-xl bg-ink text-bg text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer active:bg-amber transition-colors disabled:opacity-60"
        >
          {editing ? <Check size={15} /> : <Plus size={15} />}
          {saving
            ? "Menyimpan..."
            : editing
              ? "Simpan perubahan"
              : "Tambah sub item"}
        </button>
      </div>
    </div>
  );
}
