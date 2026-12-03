import { getDatabase } from "../database/database";
import { toCents } from "../utils/money";

import type { RecurringFrequency } from "../types";
import { createTransaction } from "./transaction.service";

// -----------------------------------------------------------------------------
// TIPOS
// -----------------------------------------------------------------------------

export interface CreateReceivableData {
  name: string;
  amount: number;
  startDate: string;
  dueDay: number;
  frequency: RecurringFrequency;
  notes?: string | null;
}

export interface UpdateReceivableData {
  name: string;
  amount: number;
  dueDay: number;
  notes?: string | null;
}

export interface ReceivableItem {
  id: number;
  recurring_rule_id: number;
  name: string;
  amount_due: number;
  amount_paid: number;
  amount_pending: number;
  due_date: string;
  period: string;
  frequency: RecurringFrequency;
  notes: string | null;
  active: number;
  status: "pending" | "partial" | "paid";
}

export interface ReceivablePayment {
  id: number;
  description: string;
  amount: number;
  date: string;
  notes: string | null;
}

export interface ReceivableRule {
  id: number;
  name: string;
  amount: number;
  start_date: string;
  due_day: number;
  frequency: RecurringFrequency;
  notes: string | null;
  active: number;
}

// -----------------------------------------------------------------------------
// UTILIDADES Y VALIDACIONES
// -----------------------------------------------------------------------------

function getToday(): string {
  const now = new Date();

  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function validateWalletId(walletId: number): void {
  if (!Number.isInteger(walletId) || walletId <= 0) {
    throw new Error("La billetera no es válida");
  }
}

function validateObligationId(obligationId: number): void {
  if (!Number.isInteger(obligationId) || obligationId <= 0) {
    throw new Error("La cuenta por cobrar no es válida");
  }
}

function validateRuleId(ruleId: number): void {
  if (!Number.isInteger(ruleId) || ruleId <= 0) {
    throw new Error("La cuenta por cobrar no es válida");
  }
}

function validateName(name: string): string {
  const value = name.trim();

  if (!value) {
    throw new Error("Ingresa el nombre de la cuenta por cobrar");
  }

  if (value.length > 100) {
    throw new Error("El nombre no puede superar los 100 caracteres");
  }

  return value;
}

function validateDueDay(dueDay: number): void {
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
    throw new Error("El día de vencimiento debe estar entre 1 y 31");
  }
}

function getDueDate(year: number, month: number, dueDay: number): string {
  const lastDay = new Date(year, month, 0).getDate();
  const day = Math.min(dueDay, lastDay);

  return [year, String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
}

// -----------------------------------------------------------------------------
// VALIDACIÓN DE BILLETERA
// -----------------------------------------------------------------------------

async function ensureWalletExists(walletId: number): Promise<void> {
  validateWalletId(walletId);

  const db = await getDatabase();

  const wallet = await db.getFirstAsync<{ id: number }>(
    `SELECT id
     FROM wallets
     WHERE id = ?`,
    [walletId],
  );

  if (!wallet) {
    throw new Error("No se encontró la billetera");
  }
}

// -----------------------------------------------------------------------------
// GENERACIÓN DE OBLIGACIONES
// -----------------------------------------------------------------------------

export async function generateReceivableObligations(walletId: number): Promise<void> {
  await ensureWalletExists(walletId);

  const db = await getDatabase();
  const today = getToday();

  const rules = await db.getAllAsync<{
    id: number;
    start_date: string;
    due_day: number;
    frequency: RecurringFrequency;
    amount: number;
  }>(
    `SELECT
      id,
      start_date,
      due_day,
      frequency,
      amount
     FROM recurring_rules
     WHERE wallet_id = ?
       AND type = 'income'
       AND active = 1`,
    [walletId],
  );

  for (const rule of rules) {
    if (rule.frequency === "once") {
      await db.runAsync(
        `INSERT OR IGNORE INTO obligations (
          recurring_rule_id,
          period,
          amount_due,
          due_date
        ) VALUES (?, ?, ?, ?)`,
        [rule.id, rule.start_date, rule.amount, rule.start_date],
      );

      continue;
    }

    const [startYear, startMonth] = rule.start_date.split("-").map(Number);

    const [currentYear, currentMonth] = today.split("-").map(Number);

    let year = startYear;
    let month = startMonth;

    while (year < currentYear || (year === currentYear && month <= currentMonth)) {
      const dueDate = getDueDate(year, month, rule.due_day);

      if (dueDate >= rule.start_date) {
        const period = `${year}-${String(month).padStart(2, "0")}`;

        await db.runAsync(
          `INSERT OR IGNORE INTO obligations (
            recurring_rule_id,
            period,
            amount_due,
            due_date
          ) VALUES (?, ?, ?, ?)`,
          [rule.id, period, rule.amount, dueDate],
        );
      }

      month++;

      if (month > 12) {
        month = 1;
        year++;
      }
    }
  }
}

// -----------------------------------------------------------------------------
// CREAR CUENTA POR COBRAR
// -----------------------------------------------------------------------------

export async function createReceivable(walletId: number, data: CreateReceivableData): Promise<number> {
  await ensureWalletExists(walletId);

  const name = validateName(data.name);

  if (!isValidDate(data.startDate)) {
    throw new Error("La fecha de inicio no es válida");
  }

  validateDueDay(data.dueDay);

  if (data.frequency !== "monthly" && data.frequency !== "once") {
    throw new Error("La frecuencia no es válida");
  }

  const amount = toCents(data.amount);
  const db = await getDatabase();

  let ruleId = 0;

  await db.withTransactionAsync(async () => {
    const result = await db.runAsync(
      `INSERT INTO recurring_rules (
        wallet_id,
        type,
        name,
        amount,
        start_date,
        due_day,
        frequency,
        active,
        notes
      ) VALUES (?, 'income', ?, ?, ?, ?, ?, 1, ?)`,
      [walletId, name, amount, data.startDate, data.dueDay, data.frequency, data.notes?.trim() || null],
    );

    ruleId = result.lastInsertRowId;

    await generateReceivableObligations(walletId);

    // Una cuenta única representa dinero que prestamos.
    if (data.frequency === "once") {
      const obligation = await db.getFirstAsync<{ id: number }>(
        `SELECT id
        FROM obligations
        WHERE recurring_rule_id = ?
          AND period = ?`,
        ruleId,
        data.startDate,
      );

      if (!obligation) {
        throw new Error("No se pudo generar la obligación por cobrar.");
      }

      await createTransaction(walletId, {
        type: "expense",
        description: `Préstamo a ${name}`,
        amount: data.amount,
        date: data.startDate,
        obligationId: obligation.id,
        notes: data.notes?.trim(),
      });
    }
  });

  return ruleId;
}

// -----------------------------------------------------------------------------
// CONSULTAR CUENTAS POR COBRAR
// -----------------------------------------------------------------------------

export async function getReceivables(walletId: number): Promise<ReceivableItem[]> {
  await generateReceivableObligations(walletId);

  const db = await getDatabase();

  const rows = await db.getAllAsync<{
    id: number;
    recurring_rule_id: number;
    name: string;
    amount_due: number;
    amount_paid: number;
    due_date: string;
    period: string;
    frequency: RecurringFrequency;
    active: number;
    notes: string | null;
  }>(
    `
    SELECT
      o.id,
      o.recurring_rule_id,
      r.name,
      o.amount_due,
      COALESCE(SUM(t.amount), 0) AS amount_paid,
      o.due_date,
      o.period,
      r.frequency,
      r.active,
      r.notes
      FROM obligations o
    INNER JOIN recurring_rules r
        ON r.id = o.recurring_rule_id
    LEFT JOIN transactions t
      ON t.obligation_id = o.id
      AND t.type = 'income'
      AND t.wallet_id = r.wallet_id
      WHERE r.wallet_id = ?
        AND r.type = 'income'
      GROUP BY o.id
      ORDER BY o.due_date DESC, o.id DESC
     `,
    [walletId],
  );

  return rows.map((row) => {
    const pending = Math.max(0, row.amount_due - row.amount_paid);

    let status: ReceivableItem["status"] = "pending";

    if (pending === 0) {
      status = "paid";
    } else if (row.amount_paid > 0) {
      status = "partial";
    }

    return {
      ...row,
      amount_pending: pending,
      status,
    };
  });
}

export async function getReceivablePayments(walletId: number, obligationId: number): Promise<ReceivablePayment[]> {
  await ensureWalletExists(walletId);
  validateObligationId(obligationId);

  const db = await getDatabase();

  return db.getAllAsync<ReceivablePayment>(
    `SELECT
      t.id,
      t.description,
      t.amount,
      t.date,
      t.notes
     FROM transactions t
     INNER JOIN obligations o
       ON o.id = t.obligation_id
     INNER JOIN recurring_rules r
       ON r.id = o.recurring_rule_id
     WHERE t.wallet_id = ?
       AND o.id = ?
       AND r.type = 'income'
       AND r.wallet_id = ?
       AND t.type = 'income'
     ORDER BY t.date DESC, t.id DESC`,
    [walletId, obligationId, walletId],
  );
}

// -----------------------------------------------------------------------------
// REGISTRAR PAGO
// -----------------------------------------------------------------------------

export async function registerReceivablePayment(walletId: number, obligationId: number, amount: number, date: string = getToday()): Promise<number> {
  await ensureWalletExists(walletId);
  validateObligationId(obligationId);

  if (!isValidDate(date)) {
    throw new Error("La fecha del pago no es válida");
  }

  const paymentAmount = toCents(amount);
  const db = await getDatabase();

  let transactionId = 0;

  await db.withTransactionAsync(async () => {
    const obligation = await db.getFirstAsync<{
      id: number;
      amount_due: number;
      name: string;
      period: string;
    }>(
      `SELECT
        o.id,
        o.amount_due,
        r.name,
        o.period
       FROM obligations o
       INNER JOIN recurring_rules r
         ON r.id = o.recurring_rule_id
       WHERE o.id = ?
         AND r.wallet_id = ?
         AND r.type = 'income'`,
      [obligationId, walletId],
    );

    if (!obligation) {
      throw new Error("No se encontró la cuenta por cobrar");
    }

    const paid = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM transactions
       WHERE obligation_id = ?
         AND type = 'income'`,
      [obligationId],
    );

    const pending = obligation.amount_due - (paid?.total ?? 0);

    if (pending <= 0) {
      throw new Error("Esta cuenta por cobrar ya está pagada");
    }

    if (paymentAmount > pending) {
      throw new Error("El pago supera el importe pendiente");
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
      ) VALUES (?, 'income', ?, ?, ?, NULL, ?, NULL)`,
      [walletId, `Cobro de ${obligation.name} - ${obligation.period}`, paymentAmount, date, obligationId],
    );

    transactionId = result.lastInsertRowId;
  });

  return transactionId;
}

/**
 * Obtiene los datos originales de una cuenta por cobrar.
 */
export async function getReceivableRule(walletId: number, ruleId: number): Promise<ReceivableRule> {
  await ensureWalletExists(walletId);
  validateRuleId(ruleId);

  const db = await getDatabase();

  const rule = await db.getFirstAsync<ReceivableRule>(
    `SELECT
      id,
      name,
      amount,
      start_date,
      due_day,
      frequency,
      notes,
      active
     FROM recurring_rules
     WHERE id = ?
       AND wallet_id = ?
       AND type = 'income'`,
    [ruleId, walletId],
  );

  if (!rule) {
    throw new Error("No se encontró la cuenta por cobrar");
  }

  return rule;
}

// -----------------------------------------------------------------------------
// EDITAR CUENTA POR COBRAR
// -----------------------------------------------------------------------------

/**
 * Actualiza una cuenta por cobrar.
 *
 * Conserva las obligaciones que tienen pagos.
 * Regenera las obligaciones futuras sin pagos.
 */
export async function updateReceivable(walletId: number, ruleId: number, data: UpdateReceivableData): Promise<void> {
  await ensureWalletExists(walletId);
  validateRuleId(ruleId);

  const name = validateName(data.name);
  validateDueDay(data.dueDay);

  const amount = toCents(data.amount);
  const db = await getDatabase();
  const today = getToday();

  await db.withTransactionAsync(async () => {
    const rule = await db.getFirstAsync<{
      frequency: RecurringFrequency;
      amount: number;
    }>(
      `SELECT frequency, amount
       FROM recurring_rules
       WHERE id = ?
         AND wallet_id = ?
         AND type = 'income'
         AND active = 1`,
      [ruleId, walletId],
    );

    if (!rule) {
      throw new Error("No se encontró la cuenta por cobrar activa");
    }

    const payments = await db.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) AS total
       FROM obligations o
       INNER JOIN transactions t
         ON t.obligation_id = o.id
       WHERE o.recurring_rule_id = ?
         AND t.wallet_id = ?
         AND t.type = 'income'`,
      [ruleId, walletId],
    );

    const hasPayments = (payments?.total ?? 0) > 0;

    // Una cuenta única con pagos conserva su importe original.
    if (rule.frequency === "once" && hasPayments) {
      if (amount !== rule.amount) {
        throw new Error("Esta cuenta ya tiene pagos registrados. No puedes modificar su importe.");
      }

      await db.runAsync(
        `UPDATE recurring_rules
         SET name = ?,
             notes = ?
         WHERE id = ?
           AND wallet_id = ?
           AND type = 'income'
           AND active = 1`,
        [name, data.notes?.trim() || null, ruleId, walletId],
      );

      return;
    }

    // Elimina obligaciones sin pagos que pueden regenerarse.
    if (rule.frequency === "once") {
      await db.runAsync(
        `DELETE FROM obligations
         WHERE recurring_rule_id = ?
           AND NOT EXISTS (
             SELECT 1
             FROM transactions t
             WHERE t.obligation_id = obligations.id
           )`,
        [ruleId],
      );
    } else {
      await db.runAsync(
        `DELETE FROM obligations
         WHERE recurring_rule_id = ?
           AND due_date > ?
           AND NOT EXISTS (
             SELECT 1
             FROM transactions t
             WHERE t.obligation_id = obligations.id
           )`,
        [ruleId, today],
      );
    }

    const result = await db.runAsync(
      `UPDATE recurring_rules
       SET name = ?,
           amount = ?,
           due_day = ?,
           notes = ?
       WHERE id = ?
         AND wallet_id = ?
         AND type = 'income'
         AND active = 1`,
      [name, amount, data.dueDay, data.notes?.trim() || null, ruleId, walletId],
    );

    if (result.changes === 0) {
      throw new Error("No se pudo actualizar la cuenta por cobrar");
    }
  });

  await generateReceivableObligations(walletId);
}

// -----------------------------------------------------------------------------
// ELIMINAR CUENTA POR COBRAR
// -----------------------------------------------------------------------------

export async function deleteReceivable(walletId: number, ruleId: number): Promise<void> {
  await ensureWalletExists(walletId);
  validateRuleId(ruleId);

  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    const rule = await db.getFirstAsync<{ id: number }>(
      `SELECT id
       FROM recurring_rules
       WHERE id = ?
         AND wallet_id = ?
         AND type = 'income'`,
      [ruleId, walletId],
    );

    if (!rule) {
      throw new Error("No se encontró la cuenta por cobrar");
    }

    const payments = await db.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) AS total
       FROM transactions t
       INNER JOIN obligations o
         ON o.id = t.obligation_id
       WHERE o.recurring_rule_id = ?`,
      [ruleId],
    );

    if ((payments?.total ?? 0) > 0) {
      throw new Error("No puedes eliminar esta cuenta porque tiene pagos registrados. " + "Puedes desactivarla para conservar su historial.");
    }

    await db.runAsync(
      `DELETE FROM obligations
       WHERE recurring_rule_id = ?`,
      [ruleId],
    );

    const result = await db.runAsync(
      `DELETE FROM recurring_rules
       WHERE id = ?
         AND wallet_id = ?
         AND type = 'income'`,
      [ruleId, walletId],
    );

    if (result.changes === 0) {
      throw new Error("No se pudo eliminar la cuenta por cobrar");
    }
  });
}

// -----------------------------------------------------------------------------
// DESACTIVAR CUENTA POR COBRAR
// -----------------------------------------------------------------------------

export async function deactivateReceivable(walletId: number, ruleId: number): Promise<void> {
  await ensureWalletExists(walletId);
  validateRuleId(ruleId);

  const db = await getDatabase();

  const result = await db.runAsync(
    `UPDATE recurring_rules
     SET active = 0
     WHERE id = ?
       AND wallet_id = ?
       AND type = 'income'
       AND active = 1`,
    [ruleId, walletId],
  );

  if (result.changes === 0) {
    throw new Error("No se encontró la cuenta por cobrar activa");
  }
}
