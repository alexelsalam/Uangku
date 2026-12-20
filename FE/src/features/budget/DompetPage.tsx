import { useEffect, useState } from "react";
import { Plus, Pencil, Archive, SlidersHorizontal, Wallet as WalletIcon } from "lucide-react";
import { formatIDR } from "../../utils";
import { useWalletStore } from "./wallet.store";
import type { Wallet, WalletInput, WalletType } from "./budget.types";

const TYPES: WalletType[] = ["Tunai", "Bank", "E-wallet", "Lainnya"];
const signedRp = (value: number) => value < 0 ? `-Rp ${formatIDR(Math.abs(value))}` : `Rp ${formatIDR(value)}`;
const blankForm = (): WalletInput => ({ nama: "", jenis: "Tunai", saldoAwal: 0 });

export function DompetPage() {
  const wallets = useWalletStore((s) => s.wallets ?? []);
  const loading = useWalletStore((s) => s.loading);
  const error = useWalletStore((s) => s.error);
  const fetchWallets = useWalletStore((s) => s.fetchWallets);
  const saveWallet = useWalletStore((s) => s.saveWallet);
  const archiveWallet = useWalletStore((s) => s.archiveWallet);
  const adjustBalance = useWalletStore((s) => s.adjustBalance);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [form, setForm] = useState<WalletInput>(blankForm());
  const [adjusting, setAdjusting] = useState<Wallet | null>(null);
  const [actualBalance, setActualBalance] = useState("");
  const [busy, setBusy] = useState(false);
  const activeWallets = wallets.filter((wallet) => !wallet.archived);
  const totalBalance = activeWallets.reduce((sum, wallet) => sum + wallet.saldo, 0);

  useEffect(() => { void fetchWallets(); }, [fetchWallets]);

  const openCreate = () => { setEditing(null); setForm(blankForm()); setShowForm(true); };
  const openEdit = (wallet: Wallet) => {
    setEditing(wallet);
    setForm({ nama: wallet.nama, jenis: wallet.jenis, saldoAwal: wallet.saldoAwal });
    setShowForm(true);
  };
  const submitWallet = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !form.nama.trim()) return;
    setBusy(true);
    try { await saveWallet(form, editing?.id); setShowForm(false); }
    catch (err) { window.alert(err instanceof Error ? err.message : "Gagal menyimpan dompet"); }
    finally { setBusy(false); }
  };
  const submitAdjustment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!adjusting || busy || actualBalance === "") return;
    setBusy(true);
    try {
      await adjustBalance(adjusting.id, Number(actualBalance));
      setAdjusting(null);
      setActualBalance("");
    } catch (err) { window.alert(err instanceof Error ? err.message : "Gagal menyesuaikan saldo"); }
    finally { setBusy(false); }
  };
  const handleArchive = async (wallet: Wallet) => {
    if (!window.confirm(`Arsipkan dompet ${wallet.nama}? Riwayat transaksi tetap disimpan.`)) return;
    try { await archiveWallet(wallet.id); }
    catch (err) { window.alert(err instanceof Error ? err.message : "Gagal mengarsipkan dompet"); }
  };

  return (
    <div className="flex-1 overflow-y-auto h-screen hide-scrollbar px-5 pb-28">
      <div className="flex justify-between items-center py-3">
        <h1 className="text-xl font-bold text-ink">Dompet</h1>
        <button type="button" onClick={openCreate} className="px-3 py-2 rounded-xl bg-ink text-bg text-xs font-bold flex items-center gap-1.5"><Plus size={14} />Tambah dompet</button>
      </div>
      <div className="bg-ink rounded-[18px] p-6 mb-5">
        <p className="text-[11px] text-[#a89888] uppercase tracking-widest mb-1">Total saldo dompet</p>
        <p className={`text-3xl font-bold font-mono ${totalBalance < 0 ? "text-[#e87070]" : "text-bg"}`}>{signedRp(totalBalance)}</p>
        <p className="text-xs text-[#a89888] mt-2">Saldo dihitung dari saldo awal + pemasukan − pengeluaran</p>
      </div>
      {error && <div className="mb-4 rounded-xl bg-red-light p-3 text-xs text-red">{error}<button type="button" onClick={() => void fetchWallets()} className="ml-2 underline">Coba lagi</button></div>}
      {loading && wallets.length === 0 ? <p className="py-8 text-center text-sm text-ink-3">Memuat dompet...</p> : activeWallets.length === 0 ? (
        <div className="bg-surface border border-dashed border-border rounded-[18px] py-8 px-4 text-center">
          <WalletIcon size={26} className="mx-auto mb-2 text-amber" />
          <p className="text-sm font-semibold text-ink-2 mb-1">Belum ada dompet</p>
          <p className="text-xs text-ink-3 mb-3">Buat dompet lalu isi saldo awal untuk mulai mencatat transaksi.</p>
          <button type="button" onClick={openCreate} className="px-4 py-2 rounded-xl bg-ink text-bg text-xs font-bold">Buat dompet</button>
        </div>
      ) : <div className="space-y-3">{activeWallets.map((wallet) => (
        <article key={wallet.id} className="bg-surface border border-border rounded-[18px] p-4">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-[15px] font-bold text-ink">{wallet.nama}</p><p className="text-xs text-ink-3 mt-0.5">{wallet.jenis}</p></div>
            <p className={`text-sm font-bold font-mono ${wallet.saldo < 0 ? "text-red" : "text-green"}`}>{signedRp(wallet.saldo)}</p>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-border text-xs">
            <div><p className="text-ink-3">Saldo awal</p><p className="font-mono font-semibold text-ink mt-1">Rp {formatIDR(wallet.saldoAwal)}</p></div>
            <div><p className="text-ink-3">Pemasukan</p><p className="font-mono font-semibold text-green mt-1">Rp {formatIDR(wallet.pemasukan)}</p></div>
            <div><p className="text-ink-3">Pengeluaran</p><p className="font-mono font-semibold text-red mt-1">Rp {formatIDR(wallet.pengeluaran)}</p></div>
          </div>
          <div className="flex gap-2 mt-4">
            <button type="button" onClick={() => { setAdjusting(wallet); setActualBalance(String(wallet.saldo)); }} className="flex-1 py-2 rounded-lg bg-amber-light text-amber text-xs font-bold">Sesuaikan saldo</button>
            <button type="button" onClick={() => openEdit(wallet)} aria-label="Edit dompet" className="p-2 rounded-lg border border-border text-ink-2"><Pencil size={14}/></button>
            <button type="button" onClick={() => void handleArchive(wallet)} aria-label="Arsipkan dompet" className="p-2 rounded-lg border border-border text-ink-2"><Archive size={14}/></button>
          </div>
        </article>
      ))}</div>}

      {showForm && <div className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center p-4" onClick={() => setShowForm(false)}><form onSubmit={(event) => void submitWallet(event)} onClick={(event) => event.stopPropagation()} className="w-full max-w-sm bg-bg rounded-2xl p-5 space-y-4">
        <h2 className="text-lg font-bold text-ink">{editing ? "Edit dompet" : "Dompet baru"}</h2>
        <label className="block text-xs font-semibold text-ink-2">Nama<input required maxLength={80} value={form.nama} onChange={(event) => setForm({ ...form, nama: event.target.value })} className="mt-1 w-full rounded-xl border border-border bg-surface p-3 text-sm" placeholder="Contoh: Rekening utama"/></label>
        <label className="block text-xs font-semibold text-ink-2">Jenis<select value={form.jenis} onChange={(event) => setForm({ ...form, jenis: event.target.value as WalletType })} className="mt-1 w-full rounded-xl border border-border bg-surface p-3 text-sm">{TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
        <label className="block text-xs font-semibold text-ink-2">Saldo awal<input type="number" min="0" step="1" required value={form.saldoAwal} onChange={(event) => setForm({ ...form, saldoAwal: Number(event.target.value) })} className="mt-1 w-full rounded-xl border border-border bg-surface p-3 text-sm"/></label>
        <div className="flex gap-2"><button type="button" onClick={() => setShowForm(false)} className="flex-1 rounded-xl border border-border py-3 text-sm font-bold">Batal</button><button disabled={busy} className="flex-1 rounded-xl bg-ink py-3 text-sm font-bold text-bg disabled:opacity-60">Simpan</button></div>
      </form></div>}

      {adjusting && <div className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center p-4" onClick={() => setAdjusting(null)}><form onSubmit={(event) => void submitAdjustment(event)} onClick={(event) => event.stopPropagation()} className="w-full max-w-sm bg-bg rounded-2xl p-5 space-y-4">
        <h2 className="text-lg font-bold text-ink">Sesuaikan saldo · {adjusting.nama}</h2>
        <p className="text-xs text-ink-3">Masukkan saldo sebenarnya. Selisih dicatat sebagai penyesuaian saldo dan riwayat transaksi tetap utuh.</p>
        <label className="block text-xs font-semibold text-ink-2">Saldo aktual<input type="number" min="0" step="1" required value={actualBalance} onChange={(event) => setActualBalance(event.target.value)} className="mt-1 w-full rounded-xl border border-border bg-surface p-3 text-sm"/></label>
        <div className="flex gap-2"><button type="button" onClick={() => setAdjusting(null)} className="flex-1 rounded-xl border border-border py-3 text-sm font-bold">Batal</button><button disabled={busy} className="flex-1 rounded-xl bg-ink py-3 text-sm font-bold text-bg disabled:opacity-60">Simpan</button></div>
      </form></div>}
    </div>
  );
}
