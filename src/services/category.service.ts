import { getDatabase } from "@/src/database/database";
import type { Category, TransactionType } from "@/src/types";

export interface CategoryData {
  name: string;
  type: TransactionType;
}

export async function getCategories(walletId: number, type?: TransactionType): Promise<Category[]> {
  const db = await getDatabase();

  if (type) {
    return db.getAllAsync<Category>(
      `SELECT *
       FROM categories
       WHERE wallet_id = ? AND type = ?
       ORDER BY name COLLATE NOCASE ASC`,
      walletId,
      type,
    );
  }

  return db.getAllAsync<Category>(
    `SELECT *
     FROM categories
     WHERE wallet_id = ?
     ORDER BY type ASC, name COLLATE NOCASE ASC`,
    walletId,
  );
}

export async function createCategory(walletId: number, data: CategoryData): Promise<number> {
  const db = await getDatabase();

  const name = data.name.trim();

  if (!name) {
    throw new Error("El nombre de la categoría es obligatorio");
  }

  const result = await db.runAsync(
    `INSERT INTO categories (wallet_id, name, type)
     VALUES (?, ?, ?)`,
    walletId,
    name,
    data.type,
  );

  return result.lastInsertRowId;
}

export async function updateCategory(walletId: number, categoryId: number, data: CategoryData): Promise<void> {
  const db = await getDatabase();

  const name = data.name.trim();

  if (!name) {
    throw new Error("El nombre de la categoría es obligatorio");
  }

  const result = await db.runAsync(
    `UPDATE categories
     SET name = ?, type = ?
     WHERE id = ? AND wallet_id = ?`,
    name,
    data.type,
    categoryId,
    walletId,
  );

  if (result.changes === 0) {
    throw new Error("No se encontró la categoría");
  }
}

export async function deleteCategory(walletId: number, categoryId: number): Promise<void> {
  const db = await getDatabase();

  const result = await db.runAsync(
    `DELETE FROM categories
     WHERE id = ? AND wallet_id = ?`,
    categoryId,
    walletId,
  );

  if (result.changes === 0) {
    throw new Error("No se encontró la categoría");
  }
}
