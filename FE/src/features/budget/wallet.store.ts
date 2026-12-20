import { create } from "zustand";
import { walletApi } from "./budget.api";
import type { Wallet, WalletInput } from "./budget.types";

interface WalletState {
  wallets: Wallet[];
  loading: boolean;
  error: string | null;
  fetchWallets: () => Promise<void>;
  saveWallet: (input: WalletInput, id?: string) => Promise<void>;
  archiveWallet: (id: string) => Promise<void>;
  adjustBalance: (id: string, saldoAktual: number) => Promise<void>;
}

export const useWalletStore = create<WalletState>((set) => ({
  wallets: [],
  loading: false,
  error: null,
  fetchWallets: async () => {
    set({ loading: true, error: null });
    try {
      const wallets = await walletApi.list();
      set({ wallets: Array.isArray(wallets) ? wallets : [], loading: false });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Gagal memuat dompet", loading: false });
    }
  },
  saveWallet: async (input, id) => {
    if (id) await walletApi.update(id, input);
    else await walletApi.create(input);
    const wallets = await walletApi.list();
    set({ wallets });
  },
  archiveWallet: async (id) => {
    await walletApi.archive(id);
    set((state) => ({ wallets: state.wallets.map((wallet) => wallet.id === id ? { ...wallet, archived: true } : wallet) }));
  },
  adjustBalance: async (id, saldoAktual) => {
    const wallet = await walletApi.adjust(id, saldoAktual);
    set((state) => ({ wallets: state.wallets.map((item) => item.id === id ? wallet : item) }));
  },
}));
