import type { Request, Response } from "express";
import * as service from "../services/wallet.service.js";
import type { WalletPayload, WalletType } from "../types/wallet.types.js";
import { isValidUuid } from "../validators/transaction.validator.js";

const TYPES: WalletType[] = ["Tunai", "Bank", "E-wallet", "Lainnya"];

function validatePayload(body: Partial<WalletPayload>): string | null {
  if (typeof body.nama !== "string" || !body.nama.trim() || body.nama.trim().length > 80)
    return "Nama dompet wajib diisi dan maksimal 80 karakter";
  if (!body.jenis || !TYPES.includes(body.jenis)) return "Jenis dompet tidak valid";
  if (typeof body.saldoAwal !== "number" || !Number.isSafeInteger(body.saldoAwal) || body.saldoAwal < 0)
    return "Saldo awal harus bilangan bulat nol atau lebih";
  return null;
}

export async function list(req: Request, res: Response) {
  try {
    return res.json(await service.listWallets(req.user as string));
  } catch (error) {
    console.error("listWallets:", error);
    return res.status(500).json({ error: "Terjadi kesalahan server" });
  }
}

export async function create(req: Request, res: Response) {
  const error = validatePayload(req.body);
  if (error) return res.status(400).json({ error });
  try {
    return res.status(201).json(await service.createWallet(req.user as string, req.body as WalletPayload));
  } catch (err) {
    console.error("createWallet:", err);
    return res.status(500).json({ error: "Terjadi kesalahan server" });
  }
}

export async function update(req: Request, res: Response) {
  const id = req.params.id as string;
  if (!isValidUuid(id)) return res.status(400).json({ error: "ID dompet tidak valid" });
  const error = validatePayload(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const wallet = await service.updateWallet(req.user as string, id, req.body as WalletPayload);
    return wallet ? res.json(wallet) : res.status(404).json({ error: "Dompet tidak ditemukan atau sudah diarsipkan" });
  } catch (err) {
    console.error("updateWallet:", err);
    return res.status(500).json({ error: "Terjadi kesalahan server" });
  }
}

export async function archive(req: Request, res: Response) {
  const id = req.params.id as string;
  if (!isValidUuid(id)) return res.status(400).json({ error: "ID dompet tidak valid" });
  try {
    const affected = await service.archiveWallet(req.user as string, id);
    return affected ? res.json({ message: "Dompet diarsipkan" }) : res.status(404).json({ error: "Dompet tidak ditemukan atau sudah diarsipkan" });
  } catch (err) {
    console.error("archiveWallet:", err);
    return res.status(500).json({ error: "Terjadi kesalahan server" });
  }
}

export async function adjust(req: Request, res: Response) {
  const id = req.params.id as string;
  if (!isValidUuid(id)) return res.status(400).json({ error: "ID dompet tidak valid" });
  const saldoAktual = req.body?.saldoAktual;
  if (typeof saldoAktual !== "number" || !Number.isSafeInteger(saldoAktual) || saldoAktual < 0)
    return res.status(400).json({ error: "Saldo aktual harus bilangan bulat nol atau lebih" });
  try {
    const wallet = await service.adjustBalance(req.user as string, id, saldoAktual);
    return wallet ? res.json(wallet) : res.status(404).json({ error: "Dompet tidak ditemukan atau sudah diarsipkan" });
  } catch (err) {
    console.error("adjustWallet:", err);
    return res.status(500).json({ error: "Terjadi kesalahan server" });
  }
}
