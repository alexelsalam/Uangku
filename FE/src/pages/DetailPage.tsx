import { useEffect, useState } from "react";
import { useAppStore } from "../store/store";
import { formatIDR, formatDate } from "../utils/index";
import { useNavigate, useParams } from "react-router-dom";
import { CATEGORIES, FALLBACK_META } from "../data/catergoryMeta";
import apiData from "../api/apiData";
import { useApp } from "../hooks/useAppContext";
import { useBudgetStore } from "../features/budget/budget.store";
import { Check, Wallet, X } from "lucide-react";
import { jwtDecode } from "jwt-decode";
import { CustomJwtPayload, TransactionType } from "../types";
import { Payload } from "../utils/interfaces";

const EXPENSE_CATS = CATEGORIES.filter((c) => c.type === "Pengeluaran");
const INCOME_CATS = CATEGORIES.filter((c) => c.type === "Pemasukan");

const formatSignedRp = (value: number) =>
  value < 0 ? `-Rp ${formatIDR(Math.abs(value))}` : `Rp ${formatIDR(value)}`;

export function DetailPage() {
  const showToast = useApp().showToast;
  const { id } = useParams();
  const navigate = useNavigate();
  const { allTransactions, getAllTransactions, triggerRefetch } = useAppStore();
  const budgetCategories = useBudgetStore((s) => s.categories);
  const budgetLoading = useBudgetStore((s) => s.loading);
  const fetchBudgetCategories = useBudgetStore((s) => s.fetchCategories);

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [txType, setTxType] = useState<TransactionType>("Pengeluaran");
  const [amountRaw, setAmountRaw] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [categoryId, setCategoryId] = useState("FnB");
  const [walletCategoryId, setWalletCategoryId] = useState<string | null>(null);

  useEffect(() => {
    void getAllTransactions();
    void fetchBudgetCategories();
  }, [getAllTransactions, fetchBudgetCategories]);

  const tx = allTransactions.find((t) => String(t.id) === id);

  useEffect(() => {
    if (!isEditing || txType !== "Pengeluaran") return;
    if (budgetCategories.length === 0) {
      if (walletCategoryId !== null) setWalletCategoryId(null);
      return;
    }
    const exists = budgetCategories.some((w) => w.id === walletCategoryId);
    if (!walletCategoryId || !exists) {
      setWalletCategoryId(budgetCategories[0].id);
    }
  }, [isEditing, txType, budgetCategories, walletCategoryId]);

  if (!tx)
    return (
      <div className="flex-1 flex items-center justify-center text-ink-3">
        Transaksi tidak ditemukan
      </div>
    );
  const cat = CATEGORIES.find((c) => c.id === tx.kategori);
  const isExpense = tx.tipe === "Pengeluaran";

  const openEditModal = () => {
    const initialType: TransactionType =
      tx.tipe === "Pemasukan" ? "Pemasukan" : "Pengeluaran";
    const catsForType =
      initialType === "Pengeluaran" ? EXPENSE_CATS : INCOME_CATS;
    const matchedCat = catsForType.find((c) => c.id === tx.kategori);

    setTxType(initialType);
    setAmountRaw(String(Math.round(Number(tx.jumlah) || 0)));
    setNote(tx.catatan || "");
    setDate(String(tx.tanggal).slice(0, 10));
    setTime(String(tx.waktu || "00:00").slice(0, 5));
    setCategoryId(matchedCat ? matchedCat.id : catsForType[0].id);
    setWalletCategoryId(
      initialType === "Pengeluaran"
        ? (tx.wallet_category_id ?? budgetCategories[0]?.id ?? null)
        : null,
    );
    setIsEditing(true);
    void fetchBudgetCategories();
  };

  const handleSaveEdit = async () => {
    if (saving) return;
    const amount = parseInt(amountRaw || "0", 10);
    if (!amount || amount <= 0) {
      showToast("⚠ Masukkan jumlah transaksi yang valid");
      return;
    }
    if (!date) {
      showToast("⚠ Tanggal wajib diisi");
      return;
    }
    if (txType === "Pengeluaran" && !walletCategoryId) {
      showToast("⚠ Buat atau pilih dompet kategori di Budget terlebih dahulu");
      return;
    }

    const token = localStorage.getItem("token");
    let username = "";
    if (token) {
      try {
        const decoded = jwtDecode<CustomJwtPayload>(token);
        username = decoded.username || "";
      } catch {
        username = "";
      }
    }

    setSaving(true);
    try {
      const payload: Payload = {
        tipe: txType,
        kategori: categoryId,
        jumlah: amount,
        catatan: note,
        pembayaran: tx.pembayaran || "Cash",
        admin: tx.admin || "admin",
        waktu: time || "00:00",
        tanggal: date,
        users_id: username,
        wallet_category_id: txType === "Pengeluaran" ? walletCategoryId : null,
      };
      const res = await apiData(String(tx.id), null, "PUT", payload);
      if (!res) {
        throw new Error("Gagal memperbarui transaksi");
      }
      await getAllTransactions();
      triggerRefetch();
      await fetchBudgetCategories();
      setIsEditing(false);
      showToast("✅ Transaksi diperbarui");
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (txId: string) => {
    try {
      const res = await apiData(txId, null, "DELETE");
      if (!res) {
        throw new Error("gagal dihapus/id salah");
      }
      triggerRefetch();
      await fetchBudgetCategories();
      showToast("🗑 Transaksi dihapus");
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err));
    } finally {
      navigate("/home");
    }
  };

  const Icon = cat?.icon;
  const editCats = txType === "Pengeluaran" ? EXPENSE_CATS : INCOME_CATS;
  const editAmount = parseInt(amountRaw || "0", 10) || 0;
  const selectedWallet = budgetCategories.find(
    (w) => w.id === walletCategoryId,
  );
  const originalSameWalletDeduction =
    tx.tipe === "Pengeluaran" && tx.wallet_category_id === walletCategoryId
      ? Number(tx.jumlah) || 0
      : 0;
  const availableBeforeEdit = selectedWallet
    ? selectedWallet.remaining + originalSameWalletDeduction
    : 0;

  return (
    <div className="flex-1 overflow-y-auto hide-scrollbar h-screen">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3">
        <button
          onClick={() => navigate("/home")}
          className="w-9 h-9 bg-surface border border-border rounded-sm flex items-center justify-center text-base text-ink-2 cursor-pointer"
        >
          ‹
        </button>
        <h1 className="flex-1 text-[17px] font-bold text-ink">
          Detail Transaksi
        </h1>
        <button className="text-xl text-ink-2">⋯</button>
      </div>

      {/* Hero */}
      <div className="mx-5 mb-5 bg-ink rounded-xl p-7 text-center relative overflow-hidden">
        <div
          className="absolute -top-6 -right-6 w-20 h-20 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(201,131,42,0.12) 0%, transparent 70%)",
          }}
        />
        <span
          className={`inline-block px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-4
            ${
              isExpense
                ? "bg-red-900/20 text-[#e87070]"
                : "bg-green-900/20 text-[#5db882]"
            }`}
        >
          {isExpense ? "Pengeluaran" : "Pemasukan"}
        </span>
        <div className="w-14 h-14 rounded-md flex items-center justify-center text-xl shrink-0 mx-auto mb-3">
          {Icon ? (
            <Icon
              size={40}
              style={{ color: isExpense ? "#e87070" : "#5db882" }}
              strokeWidth={1.75}
            />
          ) : (
            "📦"
          )}
        </div>
        <p className="text-xl font-bold text-bg mb-2">
          {tx.catatan || cat?.id || tx.kategori}
        </p>
        <p
          className="text-4xl font-bold tracking-tight font-mono mb-1"
          style={{ color: isExpense ? "#e87070" : "#5db882" }}
        >
          {isExpense ? "−" : "+"} {formatIDR(tx.jumlah)}
        </p>
        <p className="text-xs text-[#7a6a5a]">
          {formatDate(tx.tanggal)} · {tx.waktu} WIB
        </p>
      </div>

      {/* Fields */}
      <div className="px-5">
        {[
          { label: "Kategori", value: `${cat?.id || tx.kategori}` },
          ...(isExpense
            ? [
                {
                  label: "Sumber Dana",
                  value: tx.wallet_name
                    ? `Dompet ${tx.wallet_name}`
                    : "Umum",
                },
              ]
            : []),
          { label: "Tanggal", value: formatDate(tx.tanggal) },
          { label: "Waktu", value: `${tx.waktu} WIB` },
          { label: "Catatan", value: tx.catatan || "—" },
          { label: "ID Transaksi", value: tx.id },
        ].map((f) => (
          <div
            key={f.label}
            className="flex justify-between items-start py-3.5 border-b border-border"
          >
            <span className="text-xs text-ink-3 font-semibold">{f.label}</span>
            <span
              className={`text-sm font-bold text-ink text-right max-w-[60%]
                ${f.label === "ID Transaksi" ? "font-mono text-xs text-ink-3" : ""}`}
            >
              {f.value}
            </span>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-2.5 mx-5 mt-5 mb-20">
        <button
          type="button"
          onClick={openEditModal}
          className="flex-1 py-3.5 text-sm font-bold rounded-xl bg-amber-light text-amber border-[1.5px] border-amber-mind cursor-pointer"
        >
          ✏ Edit
        </button>
        <button
          type="button"
          onClick={() => void handleDelete(String(tx.id))}
          className="flex-1 py-3.5 text-sm font-bold rounded-xl bg-red-light text-red border-[1.5px] border-red-mind cursor-pointer"
        >
          🗑 Hapus
        </button>
      </div>

      {/* Edit Modal */}
      {isEditing && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center"
          onClick={() => !saving && setIsEditing(false)}
        >
          <div
            className="w-full max-w-sm max-h-[90vh] overflow-y-auto hide-scrollbar bg-bg rounded-t-[24px] sm:rounded-[24px] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-ink">Edit Transaksi</h2>
              <button
                type="button"
                disabled={saving}
                aria-label="Tutup edit transaksi"
                onClick={() => setIsEditing(false)}
                className="w-8 h-8 rounded-[10px] bg-border flex items-center justify-center text-ink-2 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Type toggle */}
            <div className="flex mb-4 bg-surface border border-border rounded-[14px] p-1">
              <button
                type="button"
                onClick={() => {
                  setTxType("Pengeluaran");
                  if (!EXPENSE_CATS.some((c) => c.id === categoryId)) {
                    setCategoryId(EXPENSE_CATS[0].id);
                  }
                  setWalletCategoryId(
                    tx.wallet_category_id ?? budgetCategories[0]?.id ?? null,
                  );
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-[10px] transition-all cursor-pointer ${
                  txType === "Pengeluaran"
                    ? "bg-red-light text-red"
                    : "text-ink-3"
                }`}
              >
                ⬇ Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => {
                  setTxType("Pemasukan");
                  if (!INCOME_CATS.some((c) => c.id === categoryId)) {
                    setCategoryId(INCOME_CATS[0].id);
                  }
                  setWalletCategoryId(null);
                }}
                className={`flex-1 py-2 text-xs font-bold rounded-[10px] transition-all cursor-pointer ${
                  txType === "Pemasukan"
                    ? "bg-green-light text-green"
                    : "text-ink-3"
                }`}
              >
                ⬆ Pemasukan
              </button>
            </div>

            {/* Amount */}
            <div className="mb-3.5">
              <label className="block text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-1.5">
                Jumlah (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={amountRaw}
                onChange={(e) =>
                  setAmountRaw(e.target.value.replace(/\D/g, "").slice(0, 12))
                }
                placeholder="0"
                className="w-full bg-surface border-[1.5px] border-border rounded-xl px-3.5 py-2.5 text-base font-bold font-mono text-ink outline-none focus:border-amber"
              />
              <p className="text-[11px] text-ink-3 font-mono mt-1">
                Rp {formatIDR(editAmount)}
              </p>
            </div>

            {/* Note */}
            <div className="mb-3.5">
              <label className="block text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-1.5">
                Catatan
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan transaksi..."
                className="w-full bg-surface border-[1.5px] border-border rounded-xl px-3.5 py-2.5 text-sm text-ink outline-none focus:border-amber"
              />
            </div>

            {/* Date & Time */}
            <div className="grid grid-cols-2 gap-2.5 mb-3.5">
              <div>
                <label className="block text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-1.5">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-surface border-[1.5px] border-border rounded-xl px-3 py-2.5 text-xs text-ink outline-none focus:border-amber"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-1.5">
                  Waktu
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full bg-surface border-[1.5px] border-border rounded-xl px-3 py-2.5 text-xs text-ink outline-none focus:border-amber"
                />
              </div>
            </div>

            {/* Wallet selector (Pengeluaran only) */}
            {txType === "Pengeluaran" && (
              <div className="mb-3.5">
                <p className="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Wallet size={12} /> Ambil dari Dompet
                </p>
                {!budgetLoading && budgetCategories.length === 0 ? (
                  <div className="bg-surface border border-dashed border-border rounded-xl p-3 flex items-center justify-between gap-2">
                    <p className="text-xs text-ink-2">
                      Belum ada dompet kategori.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate("/budget")}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-ink text-bg text-xs font-bold cursor-pointer"
                    >
                      Buat Budget
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
                    {budgetCategories.map((w) => {
                      const selected = walletCategoryId === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setWalletCategoryId(w.id)}
                          className={`shrink-0 text-left px-3 py-2 rounded-xl border-[1.5px] transition-all cursor-pointer ${
                            selected
                              ? "bg-amber-light border-amber"
                              : "bg-surface border-border"
                          }`}
                        >
                          <p
                            className={`text-xs font-bold ${
                              selected ? "text-amber" : "text-ink"
                            }`}
                          >
                            {w.nama}
                          </p>
                          <p
                            className={`text-[10px] font-mono ${
                              w.remaining < 0
                                ? "text-red font-semibold"
                                : "text-ink-3"
                            }`}
                          >
                            Sisa {formatSignedRp(w.remaining)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedWallet && editAmount > availableBeforeEdit && (
                  <p className="text-[11px] text-red font-semibold mt-1">
                    Melebihi sisa dompet {selectedWallet.nama} — saldo dompet
                    akan menjadi{" "}
                    {formatSignedRp(availableBeforeEdit - editAmount)}
                  </p>
                )}
              </div>
            )}

            {/* Category */}
            <div className="mb-5">
              <p className="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-1.5">
                Kategori
              </p>
              <div className="grid grid-cols-4 gap-2">
                {editCats.map((c) => {
                  const CatIcon = c?.icon || FALLBACK_META.icon;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategoryId(c.id)}
                      className={`flex flex-col items-center gap-1 p-2 rounded-[10px] border-[1.5px] transition-all cursor-pointer ${
                        categoryId === c.id
                          ? "bg-amber-light border-amber"
                          : "bg-surface border-border"
                      }`}
                    >
                      <CatIcon size={18} color={c?.color} strokeWidth={1.75} />
                      <span
                        className={`text-[10px] font-semibold text-center capitalize truncate w-full ${
                          categoryId === c.id ? "text-amber" : "text-ink-2"
                        }`}
                      >
                        {c.id}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit / Cancel */}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setIsEditing(false)}
                className="px-4 py-3 rounded-xl bg-surface border border-border text-sm font-bold text-ink-2 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveEdit()}
                className="flex-1 py-3 rounded-xl bg-ink text-bg text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer active:bg-amber transition-colors disabled:opacity-60"
              >
                <Check size={16} />
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
