import { getDatabase } from "../database/database";
import {
  createTransaction as createTransactionRepository,
  getTransactions as getTransactionsRepository,
  getTransactionById as getTransactionByIdRepository,
  type TransactionFilters,
  type TransactionListItem,
  deleteTransactionRecord,
  updateTransactionRecord,
} from "../repositories/transaction.repository";
import { toCents } from "../utils/money";
import type { TransactionType } from "../types";

export type { TransactionFilters, TransactionListItem };

export interface CreateTransactionData {
  type: TransactionType;
  description: string;
  amount: number;
  date: string;
  categoryId?: number | null;
  obligationId?: number | null;
  notes?: string;
}

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));

  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export async function createTransaction(walletId: number, data: CreateTransactionData): Promise<number> {
  const description = data.description.trim();

  if (!description) {
    throw new Error("Debes ingresar una descripción.");
  }

  if (!["income", "expense"].includes(data.type)) {
    throw new Error("El tipo de movimiento no es válido.");
  }

  if (!isValidDate(data.date)) {
    throw new Error("La fecha del movimiento no es válida.");
  }

  const amount = toCents(data.amount);

  if (data.categoryId !== undefined && data.categoryId !== null && (!Number.isInteger(data.categoryId) || data.categoryId <= 0)) {
    throw new Error("La categoría seleccionada no es válida.");
  }

  const db = await getDatabase();

  return createTransactionRepository(db, {
    walletId,
    type: data.type,
    description,
    amount,
    date: data.date,
    categoryId: data.categoryId ?? null,
    obligationId: data.obligationId ?? null,
    notes: data.notes?.trim() || null,
  });
}

export async function getTransactions(walletId: number, filters: TransactionFilters = {}): Promise<TransactionListItem[]> {
  const db = await getDatabase();

  return getTransactionsRepository(db, walletId, filters);
}

export async function getTransactionById(walletId: number, transactionId: number): Promise<TransactionListItem | null> {
  const db = await getDatabase();

  return getTransactionByIdRepository(db, walletId, transactionId);
}

export interface UpdateTransactionData {
  type: TransactionType;
  description: string;
  amount: number; // Soles
  date: string;
  categoryId?: number | null;
  notes?: string;
}

export async function updateTransaction(walletId: number, transactionId: number, data: UpdateTransactionData): Promise<void> {
  const description = data.description.trim();

  if (!description) {
    throw new Error("Ingresa una descripción.");
  }

  if (!["income", "expense"].includes(data.type)) {
    throw new Error("El tipo de movimiento no es válido.");
  }

  if (!isValidDate(data.date)) {
    throw new Error("La fecha no es válida.");
  }

  const amount = toCents(data.amount);

  const db = await getDatabase();

  const updated = await updateTransactionRecord(db, {
    walletId,
    transactionId,
    type: data.type,
    description,
    amount,
    date: data.date,
    categoryId: data.categoryId ?? null,
    notes: data.notes?.trim() || null,
  });

  if (!updated) {
    throw new Error("No se pudo actualizar el movimiento. Puede que no exista o esté vinculado a un pago de obligación.");
  }
}

export async function deleteTransaction(walletId: number, transactionId: number): Promise<void> {
  const db = await getDatabase();

  const deleted = await deleteTransactionRecord(db, walletId, transactionId);

  if (!deleted) {
    throw new Error("No se pudo eliminar el movimiento. Puede que no exista o esté vinculado a un pago de obligación.");
  }
}
