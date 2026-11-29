import { useEffect, useState } from "react";
import { Plus, Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatIDR } from "../../utils";
import { useApp } from "../../hooks/useAppContext";
import { CategoryCard } from "./CategoryCard";
import { useBudgetStore } from "./budget.store";
import { grandTotal } from "./budget.utils";

export function BudgetPage() {
  const navigate = useNavigate();
  const categories = useBudgetStore((s) => s.categories);
  const loading = useBudgetStore((s) => s.loading);
  const loadError = useBudgetStore((s) => s.error);
  const fetchCategories = useBudgetStore((s) => s.fetchCategories);
  const addCategory = useBudgetStore((s) => s.addCategory);
  const { showToast } = useApp();
  const [nama, setNama] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const itemCount = categories.reduce((n, c) => n + c.items.length, 0);

  async function submit() {
    if (submitting) return;
    const trimmed = nama.trim();
    if (!trimmed) return setError("Isi nama kategori");

    setSubmitting(true);
    setError("");
    try {
      await addCategory(trimmed);
      setNama("");
      showToast(`✅ Kategori ${trimmed} ditambahkan`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal menambahkan kategori";
      setError(msg);
      showToast(`❌ ${msg}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 overflow-y-auto h-screen hide-scrollbar px-5 pb-28">
      <div className="flex justify-between items-center py-3">
        <h1 className="text-xl font-bold text-ink">Budget</h1>
        <button
          type="button"
          onClick={() => navigate("/dompet")}
          className="px-3 py-1.5 rounded-xl bg-surface border border-border text-xs font-bold text-ink flex items-center gap-1.5 cursor-pointer active:bg-amber-light active:border-amber transition-colors"
        >
          <Wallet size={14} className="text-amber" />
          Dompet
        </button>
      </div>

      {/* Hero Summary Card */}
      <div className="bg-ink rounded-[18px] p-6 mb-5 relative overflow-hidden">
        <div
          className="absolute -top-8 -right-8 w-28 h-28 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(201,131,42,0.18) 0%, transparent 70%)",
          }}
        />
        <p className="text-[11px] text-[#7a6a5a] uppercase tracking-widest mb-1.5">
          Budget Bulanan
        </p>
        <p className="text-4xl font-bold text-bg tracking-tight font-mono">
          Rp {formatIDR(grandTotal(categories))}
        </p>
        <p className="text-xs text-[#7a6a5a] mt-2">
          {categories.length} kategori · {itemCount} sub item
        </p>
      </div>

      {/* Hint */}
      <div className="mb-4 bg-amber-light border border-amber-mid rounded-[12px] px-3.5 py-2.5 flex gap-2.5">
        <span className="text-base shrink-0 mt-0.5">💡</span>
        <p className="text-[11px] text-[#7a4a10] leading-relaxed">
          Setiap sub-item dibagi rata per bulan sesuai lama pemakaian, lalu
          dijumlahkan per kategori.
        </p>
      </div>

      <p className="text-[11px] font-bold text-ink-2 uppercase tracking-wider mb-3">
        Daftar Kategori
      </p>

      {loading && categories.length === 0 ? (
        <div className="space-y-3 mb-4">
          <div className="h-[68px] bg-surface border border-border rounded-[18px] animate-pulse" />
          <div className="h-[68px] bg-surface border border-border rounded-[18px] animate-pulse" />
        </div>
      ) : loadError && categories.length === 0 ? (
        <div className="mb-4 bg-red-light border border-border rounded-[18px] py-6 px-4 text-center">
          <p className="text-sm font-semibold text-red mb-1">
            Gagal memuat budget
          </p>
          <p className="text-xs text-ink-2 mb-3">{loadError}</p>
          <button
            type="button"
            onClick={() => void fetchCategories()}
            className="px-4 py-2 rounded-xl bg-ink text-bg text-xs font-bold cursor-pointer"
          >
            Coba lagi
          </button>
        </div>
      ) : (
        categories.length === 0 && (
          <div className="mb-4 bg-surface border border-dashed border-border rounded-[18px] py-8 px-4 text-center">
            <p className="text-sm font-semibold text-ink-2 mb-1">
              Belum ada kategori budget
            </p>
            <p className="text-xs text-ink-3">
              Tambahkan kategori pertamamu di bawah ini.
            </p>
          </div>
        )
      )}

      {categories.map((c) => (
        <CategoryCard key={c.id} category={c} />
      ))}

      <div className="flex gap-2 mt-2">
        <input
          value={nama}
          disabled={submitting}
          onChange={(e) => {
            setNama(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => e.key === "Enter" && void submit()}
          placeholder="Nama kategori baru"
          className="flex-1 min-w-0 bg-surface border-[1.5px] border-border rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 outline-none focus:border-amber transition-colors disabled:opacity-60"
        />
        <button
          type="button"
          disabled={submitting}
          onClick={() => void submit()}
          className="px-4 py-2.5 rounded-xl bg-ink text-bg text-sm font-bold flex items-center gap-1.5 cursor-pointer active:bg-amber transition-colors shrink-0 disabled:opacity-60"
        >
          <Plus size={15} /> {submitting ? "Menyimpan..." : "Kategori"}
        </button>
      </div>
      {error && (
        <p className="text-xs text-red font-semibold mt-1.5">{error}</p>
      )}
    </div>
  );
}
