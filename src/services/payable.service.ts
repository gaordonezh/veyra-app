import { getDatabase } from "../database/database";
import { toCents } from "../utils/money";

import type { RecurringFrequency } from "../types";
import { createTransaction } from "./transaction.service";

export interface CreatePayableData {
  name: string;
  amount: number;
  startDate: string;
  dueDay: number;
  frequency: RecurringFrequency;
  notes?: string | null;
}

export interface UpdatePayableData {
  name: string;
  amount: number;
  startDate: string;
  dueDay: number;
  notes?: string | null;
}

export interface PayableItem {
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

export interface PayablePayment {
  id: number;
  description: string;
  amount: number;
  date: string;
  notes: string | null;
}

export interface PayableRule {
  id: number;
  name: string;
  amount: number;
  start_date: string;
  due_day: number;
  frequency: RecurringFrequency;
  notes: string | null;
  active: number;
}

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

function validateName(value: string): string {
  const name = value.trim();

  if (!name) {
    throw new Error("Ingresa el nombre de la cuenta por pagar");
  }

  return name;
}

function validateDueDay(value: number): void {
  if (!Number.isInteger(value) || value < 1 || value > 31) {
    throw new Error("El día de vencimiento debe estar entre 1 y 31");
  }
}

function validateFrequency(value: string): void {
  if (value !== "monthly" && value !== "once") {
    throw new Error("La frecuencia no es válida");
  }
}

function validateId(value: number, label: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${label} no válido`);
  }
}

function getDueDate(year: number, month: number, dueDay: number): string {
  const lastDay = new Date(year, month, 0).getDate();
  const day = Math.min(dueDay, lastDay);

  return [year, String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
}

async function ensureWalletExists(walletId: number): Promise<void> {
  validateId(walletId, "La billetera");

  const db = await getDatabase();

  const wallet = await db.getFirstAsync<{ id: number }>(`SELECT id FROM wallets WHERE id = ?`, [walletId]);

  if (!wallet) {
    throw new Error("La billetera seleccionada no existe");
  }
}

async function ensurePayableRule(walletId: number, ruleId: number): Promise<void> {
  const db = await getDatabase();

  const rule = await db.getFirstAsync<{ id: number }>(
    `SELECT id
     FROM recurring_rules
     WHERE id = ?
       AND wallet_id = ?
       AND type = 'expense'`,
    [ruleId, walletId],
  );

  if (!rule) {
    throw new Error("No se encontró la cuenta por pagar");
  }
}

/**
 * Genera las obligaciones de las cuentas por pagar activas.
 */
export async function generatePayableObligations(walletId: number): Promise<void> {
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
    `SELECT id, start_date, due_day, frequency, amount
     FROM recurring_rules
     WHERE wallet_id = ?
       AND type = 'expense'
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

/**
 * Crea una cuenta por pagar.
 */

export async function createPayable(walletId: number, data: CreatePayableData): Promise<number> {
  await ensureWalletExists(walletId);

  const name = validateName(data.name);

  if (!isValidDate(data.startDate)) {
    throw new Error("La fecha de inicio no es válida");
  }

  validateDueDay(data.dueDay);
  validateFrequency(data.frequency);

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
      ) VALUES (?, 'expense', ?, ?, ?, ?, ?, 1, ?)`,
      [walletId, name, amount, data.startDate, data.dueDay, data.frequency, data.notes?.trim() || null],
    );

    ruleId = result.lastInsertRowId;

    await generatePayableObligations(walletId);

    // Una cuenta única representa dinero que recibimos prestado.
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
        throw new Error("No se pudo generar la obligación por pagar.");
      }

      await createTransaction(walletId, {
        type: "income",
        description: `Préstamo recibido: ${name}`,
        amount: data.amount,
        date: data.startDate,
        obligationId: obligation.id,
        notes: data.notes?.trim(),
      });
    }
  });

  return ruleId;
}

/**
 * Consulta las obligaciones y calcula sus saldos.
 */
export async function getPayables(walletId: number): Promise<PayableItem[]> {
  await generatePayableObligations(walletId);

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
    notes: string | null;
    active: number;
  }>(
    `SELECT
      o.id,
      o.recurring_rule_id,
      r.name,
      o.amount_due,
      COALESCE(SUM(t.amount), 0) AS amount_paid,
      o.due_date,
      o.period,
      r.frequency,
      r.notes,
      r.active
     FROM obligations o
     INNER JOIN recurring_rules r
       ON r.id = o.recurring_rule_id
     LEFT JOIN transactions t
       ON t.obligation_id = o.id
       AND t.type = 'expense'
       AND t.wallet_id = r.wallet_id
     WHERE r.wallet_id = ?
       AND r.type = 'expense'
     GROUP BY o.id
     ORDER BY o.due_date DESC, o.id DESC`,
    [walletId],
  );

  return rows.map((row) => {
    const pending = Math.max(0, row.amount_due - row.amount_paid);

    let status: PayableItem["status"] = "pending";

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

/**
 * Registra un pago como movimiento real de gasto.
 */
export async function registerPayablePayment(walletId: number, obligationId: number, amount: number, date: string = getToday()): Promise<number> {
  await ensureWalletExists(walletId);
  validateId(obligationId, "La obligación");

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
         AND r.type = 'expense'`,
      [obligationId, walletId],
    );

    if (!obligation) {
      throw new Error("No se encontró la cuenta por pagar");
    }

    const paid = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM transactions
       WHERE obligation_id = ?
         AND wallet_id = ?
         AND type = 'expense'`,
      [obligationId, walletId],
    );

    const pending = obligation.amount_due - (paid?.total ?? 0);

    if (pending <= 0) {
      throw new Error("Esta cuenta por pagar ya está pagada");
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
      ) VALUES (?, 'expense', ?, ?, ?, NULL, ?, NULL)`,
      [walletId, `Pago de ${obligation.name} - ${obligation.period}`, paymentAmount, date, obligationId],
    );

    transactionId = result.lastInsertRowId;
  });

  return transactionId;
}

/**
 * Consulta el historial de pagos de una obligación.
 */
export async function getPayablePayments(walletId: number, obligationId: number): Promise<PayablePayment[]> {
  await ensureWalletExists(walletId);
  validateId(obligationId, "La obligación");

  const db = await getDatabase();

  return db.getAllAsync<PayablePayment>(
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
       AND r.wallet_id = ?
       AND r.type = 'expense'
       AND t.type = 'expense'
     ORDER BY t.date DESC, t.id DESC`,
    [walletId, obligationId, walletId],
  );
}

/**
 * Obtiene los datos originales de una cuenta por pagar.
 */
export async function getPayableRule(walletId: number, ruleId: number): Promise<PayableRule> {
  await ensureWalletExists(walletId);
  validateId(ruleId, "La cuenta por pagar");

  const db = await getDatabase();

  const rule = await db.getFirstAsync<PayableRule>(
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
       AND type = 'expense'`,
    [ruleId, walletId],
  );

  if (!rule) {
    throw new Error("No se encontró la cuenta por pagar");
  }

  return rule;
}

/**
 * Actualiza una cuenta por pagar.
 *
 * Conserva las obligaciones pasadas y las que tienen pagos.
 * Regenera las obligaciones futuras que todavía no tienen pagos.
 */
/**
 * Actualiza una cuenta por pagar.
 *
 * Conserva las obligaciones históricas y las que tienen pagos.
 * Regenera las obligaciones futuras sin pagos.
 */
export async function updatePayable(walletId: number, ruleId: number, data: UpdatePayableData): Promise<void> {
  await ensureWalletExists(walletId);
  validateId(ruleId, "La cuenta por pagar");

  const name = validateName(data.name);

  if (!isValidDate(data.startDate)) {
    throw new Error("La fecha de inicio no es válida");
  }

  validateDueDay(data.dueDay);

  const amount = toCents(data.amount);
  const db = await getDatabase();
  const today = getToday();

  await db.withTransactionAsync(async () => {
    const rule = await db.getFirstAsync<{
      frequency: RecurringFrequency;
      amount: number;
      start_date: string;
    }>(
      `SELECT frequency, amount, start_date
       FROM recurring_rules
       WHERE id = ?
         AND wallet_id = ?
         AND type = 'expense'`,
      [ruleId, walletId],
    );

    if (!rule) {
      throw new Error("No se encontró la cuenta por pagar");
    }

    const payments = await db.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) AS total
       FROM obligations o
       INNER JOIN transactions t
         ON t.obligation_id = o.id
       WHERE o.recurring_rule_id = ?`,
      [ruleId],
    );

    const hasPayments = (payments?.total ?? 0) > 0;

    // Una cuenta única con pagos conserva su importe y fecha originales.
    if (rule.frequency === "once" && hasPayments) {
      if (amount !== rule.amount || data.startDate !== rule.start_date) {
        throw new Error("Esta cuenta ya tiene pagos registrados. No puedes modificar su monto ni su fecha.");
      }

      await db.runAsync(
        `UPDATE recurring_rules
         SET name = ?,
             notes = ?
         WHERE id = ?
           AND wallet_id = ?
           AND type = 'expense'`,
        [name, data.notes?.trim() || null, ruleId, walletId],
      );

      return;
    }

    // Elimina únicamente obligaciones que pueden regenerarse.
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

    await db.runAsync(
      `UPDATE recurring_rules
       SET name = ?,
           amount = ?,
           start_date = ?,
           due_day = ?,
           notes = ?
       WHERE id = ?
         AND wallet_id = ?
         AND type = 'expense'`,
      [name, amount, data.startDate, data.dueDay, data.notes?.trim() || null, ruleId, walletId],
    );

    await generatePayableObligations(walletId);
  });
}

/**
 * Elimina una cuenta por pagar cuando no tiene pagos registrados.
 */
export async function deletePayable(walletId: number, ruleId: number): Promise<void> {
  await ensureWalletExists(walletId);
  await ensurePayableRule(walletId, ruleId);

  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    const payments = await db.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) AS total
       FROM obligations o
       INNER JOIN transactions t
         ON t.obligation_id = o.id
       WHERE o.recurring_rule_id = ?`,
      [ruleId],
    );

    if ((payments?.total ?? 0) > 0) {
      throw new Error("Esta cuenta tiene pagos registrados. Debes desactivarla para conservar su historial.");
    }

    await db.runAsync(
      `DELETE FROM obligations
       WHERE recurring_rule_id = ?`,
      [ruleId],
    );

    await db.runAsync(
      `DELETE FROM recurring_rules
       WHERE id = ?
         AND wallet_id = ?
         AND type = 'expense'`,
      [ruleId, walletId],
    );
  });
}

/**
 * Desactiva una cuenta y conserva su historial.
 */
export async function deactivatePayable(walletId: number, ruleId: number): Promise<void> {
  await ensureWalletExists(walletId);

  const db = await getDatabase();

  const result = await db.runAsync(
    `UPDATE recurring_rules
     SET active = 0
     WHERE id = ?
       AND wallet_id = ?
       AND type = 'expense'`,
    [ruleId, walletId],
  );

  if (result.changes === 0) {
    throw new Error("No se encontró la cuenta por pagar");
  }
}
