import type { SQLiteDatabase } from "expo-sqlite";
import type { TransactionType } from "../types";

export interface TransactionListItem {
  id: number;
  wallet_id: number;
  type: TransactionType;
  description: string;
  amount: number;
  date: string;
  category_id: number | null;
  category_name: string | null;
  obligation_id: number | null;
  notes: string | null;
  created_at: string;
}

export interface TransactionFilters {
  type?: TransactionType | "all";
  startDate?: string;
  endDate?: string;
  categoryId?: number;
}

export interface CreateTransactionRecord {
  walletId: number;
  type: TransactionType;
  description: string;
  amount: number;
  date: string;
  categoryId: number | null;
  obligationId: number | null;
  notes: string | null;
}

export interface UpdateTransactionRecord {
  walletId: number;
  transactionId: number;
  type: TransactionType;
  description: string;
  amount: number; // Céntimos
  date: string;
  categoryId: number | null;
  notes: string | null;
}

export async function createTransaction(db: SQLiteDatabase, data: CreateTransactionRecord): Promise<number> {
  if (data.categoryId !== null) {
    const category = await db.getFirstAsync<{ id: number }>(
      `SELECT id
       FROM categories
       WHERE id = ?
         AND wallet_id = ?
         AND type = ?`,
      data.categoryId,
      data.walletId,
      data.type,
    );

    if (!category) {
      throw new Error("La categoría no pertenece a esta billetera o tipo de movimiento.");
    }
  }

  if (data.obligationId !== null) {
    const obligation = await db.getFirstAsync<{ id: number }>(
      `SELECT o.id
       FROM obligations o
       INNER JOIN recurring_rules r
         ON r.id = o.recurring_rule_id
       WHERE o.id = ?
         AND r.wallet_id = ?`,
      data.obligationId,
      data.walletId,
    );

    if (!obligation) {
      throw new Error("La obligación no pertenece a esta billetera.");
    }
  }

  const result = await db.runAsync(
    `INSERT INTO transactions (
      wallet_id,
      type,
      description,
      amount,
      date,
      category_id,
      obligation_id,
      notes
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    data.walletId,
    data.type,
    data.description,
    data.amount,
    data.date,
    data.categoryId,
    data.obligationId,
    data.notes,
  );

  return result.lastInsertRowId;
}

export async function getTransactions(db: SQLiteDatabase, walletId: number, filters: TransactionFilters = {}): Promise<TransactionListItem[]> {
  const conditions = ["t.wallet_id = ?"];
  const params: (string | number)[] = [walletId];

  if (filters.type && filters.type !== "all") {
    conditions.push("t.type = ?");
    params.push(filters.type);
  }

  if (filters.startDate) {
    conditions.push("t.date >= ?");
    params.push(filters.startDate);
  }

  if (filters.endDate) {
    conditions.push("t.date <= ?");
    params.push(filters.endDate);
  }

  if (filters.categoryId !== undefined) {
    conditions.push("t.category_id = ?");
    params.push(filters.categoryId);
  }

  return db.getAllAsync<TransactionListItem>(
    `SELECT
      t.id,
      t.wallet_id,
      t.type,
      t.description,
      t.amount,
      t.date,
      t.category_id,
      c.name AS category_name,
      t.obligation_id,
      t.notes,
      t.created_at
    FROM transactions t
    LEFT JOIN categories c
      ON c.id = t.category_id
      AND c.wallet_id = t.wallet_id
    WHERE ${conditions.join(" AND ")}
    ORDER BY t.date DESC, t.id DESC`,
    ...params,
  );
}

export async function getTransactionById(db: SQLiteDatabase, walletId: number, transactionId: number): Promise<TransactionListItem | null> {
  return db.getFirstAsync<TransactionListItem>(
    `SELECT
      t.id,
      t.wallet_id,
      t.type,
      t.description,
      t.amount,
      t.date,
      t.category_id,
      c.name AS category_name,
      t.obligation_id,
      t.notes,
      t.created_at
    FROM transactions t
    LEFT JOIN categories c
      ON c.id = t.category_id
      AND c.wallet_id = t.wallet_id
    WHERE t.id = ? AND t.wallet_id = ?`,
    transactionId,
    walletId,
  );
}

export async function updateTransactionRecord(db: SQLiteDatabase, data: UpdateTransactionRecord): Promise<boolean> {
  if (data.categoryId !== null) {
    const category = await db.getFirstAsync<{ id: number }>(
      `SELECT id
       FROM categories
       WHERE id = ? AND wallet_id = ? AND type = ?`,
      data.categoryId,
      data.walletId,
      data.type,
    );

    if (!category) {
      throw new Error("La categoría no pertenece a esta billetera o tipo de movimiento.");
    }
  }

  const result = await db.runAsync(
    `UPDATE transactions
     SET type = ?,
         description = ?,
         amount = ?,
         date = ?,
         category_id = ?,
         notes = ?
     WHERE id = ?
       AND wallet_id = ?
       AND obligation_id IS NULL`,
    data.type,
    data.description,
    data.amount,
    data.date,
    data.categoryId,
    data.notes,
    data.transactionId,
    data.walletId,
  );

  return result.changes > 0;
}

export async function deleteTransactionRecord(db: SQLiteDatabase, walletId: number, transactionId: number): Promise<boolean> {
  const result = await db.runAsync(
    `DELETE FROM transactions
     WHERE id = ?
       AND wallet_id = ?
       AND obligation_id IS NULL`,
    transactionId,
    walletId,
  );

  return result.changes > 0;
}
