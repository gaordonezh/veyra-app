import { getDatabase } from "../database/database";
import type { TransactionListItem } from "../repositories/transaction.repository";

export interface DashboardSummary {
  balance: number;
  totalIncome: number;
  totalExpense: number;
  monthIncome: number;
  monthExpense: number;
  recentTransactions: TransactionListItem[];
}

function getCurrentMonthRange() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  return {
    start: `${year}-${month}-01`,
    end: `${year}-${month}-31`,
  };
}

export async function getDashboardSummary(walletId: number): Promise<DashboardSummary> {
  const db = await getDatabase();
  const { start, end } = getCurrentMonthRange();

  const totals = await db.getFirstAsync<{
    total_income: number;
    total_expense: number;
    month_income: number;
    month_expense: number;
  }>(
    `SELECT
      COALESCE(
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END),
        0
      ) AS total_income,

      COALESCE(
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END),
        0
      ) AS total_expense,

      COALESCE(
        SUM(
          CASE
            WHEN type = 'income' AND date >= ? AND date <= ?
            THEN amount ELSE 0
          END
        ),
        0
      ) AS month_income,

      COALESCE(
        SUM(
          CASE
            WHEN type = 'expense' AND date >= ? AND date <= ?
            THEN amount ELSE 0
          END
        ),
        0
      ) AS month_expense

    FROM transactions
    WHERE wallet_id = ?`,
    start,
    end,
    start,
    end,
    walletId,
  );

  const recentTransactions = await db.getAllAsync<TransactionListItem>(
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
    WHERE t.wallet_id = ?
    ORDER BY t.date DESC, t.id DESC
    LIMIT 5`,
    walletId,
  );

  const totalIncome = Number(totals?.total_income ?? 0);
  const totalExpense = Number(totals?.total_expense ?? 0);

  return {
    balance: totalIncome - totalExpense,
    totalIncome,
    totalExpense,
    monthIncome: Number(totals?.month_income ?? 0),
    monthExpense: Number(totals?.month_expense ?? 0),
    recentTransactions,
  };
}
