import { getDatabase } from "@/src/database/database";
import type { Wallet } from "@/src/types";

export interface CreateWalletData {
  name: string;
  description?: string;
}

export interface UpdateWalletData {
  name: string;
  description?: string;
}

export async function getWallets(): Promise<Wallet[]> {
  const db = await getDatabase();

  return db.getAllAsync<Wallet>(
    `SELECT *
     FROM wallets
     ORDER BY created_at ASC, id ASC`,
  );
}

export async function getWalletById(id: number): Promise<Wallet | null> {
  const db = await getDatabase();

  return db.getFirstAsync<Wallet>(
    `SELECT *
     FROM wallets
     WHERE id = ?`,
    id,
  );
}

export async function createWallet(data: CreateWalletData): Promise<number> {
  const db = await getDatabase();

  const name = data.name.trim();
  const description = data.description?.trim() || null;

  if (!name) {
    throw new Error("El nombre de la billetera es obligatorio");
  }

  const result = await db.runAsync(
    `INSERT INTO wallets (name, description)
     VALUES (?, ?)`,
    name,
    description,
  );

  return result.lastInsertRowId;
}

export async function updateWallet(id: number, data: UpdateWalletData): Promise<void> {
  const db = await getDatabase();

  const name = data.name.trim();
  const description = data.description?.trim() || null;

  if (!name) {
    throw new Error("El nombre de la billetera es obligatorio");
  }

  const result = await db.runAsync(
    `UPDATE wallets
     SET name = ?, description = ?
     WHERE id = ?`,
    name,
    description,
    id,
  );

  if (result.changes === 0) {
    throw new Error("No se encontró la billetera");
  }
}

export async function deleteWallet(id: number): Promise<void> {
  const db = await getDatabase();

  const result = await db.runAsync(
    `DELETE FROM wallets
     WHERE id = ?`,
    id,
  );

  if (result.changes === 0) {
    throw new Error("No se encontró la billetera");
  }
}
