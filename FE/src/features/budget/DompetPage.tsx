import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { formatIDR } from "../../utils";
import { useBudgetStore } from "./budget.store";
import {
  categoryTotal,
  grandTotal,
  grandWalletAllocated,
  grandWalletRemaining,
  grandWalletSpent,
} from "./budget.utils";

const formatSignedRp = (value: number) =>
  value < 0 ? `-Rp ${formatIDR(Math.abs(value))}` : `Rp ${formatIDR(value)}`;

export function DompetPage() {
  const navigate = useNavigate();
  const categories = useBudgetStore((s) => s.categories);
  const loading = useBudgetStore((s) => s.loading);
  const loadError = useBudgetStore((s) => s.error);
  const fetchCategories = useBudgetStore((s) => s.fetchCategories);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const totalMonthly = grandTotal(categories);
  const totalAllocated = grandWalletAllocated(categories);
  const totalSpent = grandWalletSpent(categories);
  const totalRemaining = grandWalletRemaining(categories);

  return (
    <div className="flex-1 overflow-y-auto h-screen hide-scrollbar px-5 pb-28">
      <div className="flex justify-between items-center py-3">
        <h1 className="text-xl font-bold text-ink">Dompet</h1>
        <button
          type="button"
          onClick={() => navigate("/budget")}
          className="px-3 py-1.5 rounded-xl bg-surface border border-border text-xs font-bold text-ink flex items-center gap-1.5 cursor-pointer active:bg-amber-light active:border-amber transition-colors"
        >
          <SlidersHorizontal size={13} className="text-amber" />
          Atur Budget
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
          Total Sisa Dompet
        </p>
        <p
          className={`text-3xl font-bold tracking-tight font-mono ${
            totalRemaining < 0 ? "text-[#e87070]" : "text-bg"
          }`}
        >
          {formatSignedRp(totalRemaining)}
        </p>
        <p className="text-xs text-[#a89888] mt-2 font-mono">
          Akumulasi Rp {formatIDR(totalAllocated)} · Budget Rp{" "}
          {formatIDR(totalMonthly)}/bln
        </p>
        <p className="text-xs text-[#7a6a5a] mt-1">
          Terpakai Rp {formatIDR(totalSpent)} · {categories.length} dompet
        </p>
      </div>

      {/* Hint */}
      <div className="mb-4 bg-amber-light border border-amber-mid rounded-[12px] px-3.5 py-2.5 flex gap-2.5">
        <span className="text-base shrink-0 mt-0.5">👛</span>
        <p className="text-[11px] text-[#7a4a10] leading-relaxed">
          Ringkasan saldo tiap dompet berdasarkan akumulasi budget kategori
          lintas bulan dikurangi pengeluaran yang menggunakan dompet tersebut.
        </p>
      </div>

      <p className="text-[11px] font-bold text-ink-2 uppercase tracking-wider mb-3">
        Ringkasan Dompet Kategori
      </p>

      {loading && categories.length === 0 ? (
        <div className="space-y-3 mb-4">
          <div className="h-[112px] bg-surface border border-border rounded-[18px] animate-pulse" />
          <div className="h-[112px] bg-surface border border-border rounded-[18px] animate-pulse" />
        </div>
      ) : loadError && categories.length === 0 ? (
        <div className="mb-4 bg-red-light border border-border rounded-[18px] py-6 px-4 text-center">
          <p className="text-sm font-semibold text-red mb-1">
            Gagal memuat dompet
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
      ) : categories.length === 0 ? (
        <div className="mb-4 bg-surface border border-dashed border-border rounded-[18px] py-8 px-4 text-center">
          <p className="text-sm font-semibold text-ink-2 mb-1">
            Belum ada dompet kategori
          </p>
          <p className="text-xs text-ink-3 mb-3">
            Buat kategori di halaman Budget terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={() => navigate("/budget")}
            className="px-4 py-2 rounded-xl bg-ink text-bg text-xs font-bold cursor-pointer"
          >
            Buka Budget
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((cat) => {
            const monthly = categoryTotal(cat);
            const usedPct =
              cat.allocatedTotal > 0
                ? Math.min(
                    100,
                    Math.round((cat.spentTotal / cat.allocatedTotal) * 100),
                  )
                : cat.spentTotal > 0
                  ? 100
                  : 0;

            return (
              <div
                key={cat.id}
                className="bg-surface border border-border rounded-[18px] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-ink truncate">
                      {cat.nama}
                    </p>
                    <p className="text-xs text-ink-3 font-mono mt-0.5">
                      Budget Rp {formatIDR(monthly)}/bln
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold font-mono px-2.5 py-1 rounded-lg whitespace-nowrap border ${
                      cat.remaining < 0
                        ? "bg-red-light text-red border-red/25"
                        : "bg-amber-light text-amber border-amber-mid/50"
                    }`}
                  >
                    Sisa {formatSignedRp(cat.remaining)}
                  </span>
                </div>

                {/* Usage bar */}
                <div className="mt-3 bg-border rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      cat.remaining < 0 ? "bg-red" : "bg-amber"
                    }`}
                    style={{ width: `${usedPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-border">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                      Akumulasi
                    </p>
                    <p className="text-xs font-bold font-mono text-ink mt-0.5">
                      Rp {formatIDR(cat.allocatedTotal)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                      Terpakai
                    </p>
                    <p
                      className={`text-xs font-bold font-mono mt-0.5 ${
                        cat.spentTotal > 0 ? "text-red" : "text-ink-2"
                      }`}
                    >
                      Rp {formatIDR(cat.spentTotal)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                      Sisa
                    </p>
                    <p
                      className={`text-xs font-bold font-mono mt-0.5 ${
                        cat.remaining < 0 ? "text-red" : "text-green"
                      }`}
                    >
                      {formatSignedRp(cat.remaining)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
