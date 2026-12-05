import { getDatabase } from "../database/database";

export interface CategorySummaryItem {
  categoryId: number | null;
  categoryName: string;
  amount: number;
  percentage: number;
}

export interface DashboardSummary {
  balance: number;
  totalIncome: number;
  totalExpense: number;
  monthIncome: number;
  monthExpense: number;
  incomeByCategory: CategorySummaryItem[];
  expenseByCategory: CategorySummaryItem[];
}

function getCurrentMonthRange() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  const nextMonth = new Date(year, now.getMonth() + 1, 1);
  const endYear = nextMonth.getFullYear();
  const endMonth = String(nextMonth.getMonth() + 1).padStart(2, "0");

  return {
    start: `${year}-${month}-01`,
    end: `${endYear}-${endMonth}-01`,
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
            WHEN type = 'income' AND date >= ? AND date < ?
            THEN amount ELSE 0
          END
        ),
        0
      ) AS month_income,

      COALESCE(
        SUM(
          CASE
            WHEN type = 'expense' AND date >= ? AND date < ?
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

  const categoryRows = await db.getAllAsync<{
    category_id: number | null;
    category_name: string | null;
    type: "income" | "expense";
    total: number;
  }>(
    `SELECT
      t.category_id,
      c.name AS category_name,
      t.type,
      SUM(t.amount) AS total
    FROM transactions t
    LEFT JOIN categories c
      ON c.id = t.category_id
      AND c.wallet_id = t.wallet_id
    WHERE t.wallet_id = ?
      AND t.date >= ?
      AND t.date < ?
    GROUP BY t.type, t.category_id, c.name
    ORDER BY total DESC`,
    walletId,
    start,
    end,
  );

  const incomeByCategory: CategorySummaryItem[] = [];
  const expenseByCategory: CategorySummaryItem[] = [];

  const monthIncome = Number(totals?.month_income ?? 0);
  const monthExpense = Number(totals?.month_expense ?? 0);

  for (const row of categoryRows) {
    const amount = Number(row.total);

    const item: CategorySummaryItem = {
      categoryId: row.category_id,
      categoryName: row.category_name ?? `Por ${row.type === "expense" ? "pagar" : "cobrar"}`,
      amount,
      percentage: row.type === "income" ? (monthIncome > 0 ? (amount / monthIncome) * 100 : 0) : monthExpense > 0 ? (amount / monthExpense) * 100 : 0,
    };

    if (row.type === "income") {
      incomeByCategory.push(item);
    } else {
      expenseByCategory.push(item);
    }
  }

  const totalIncome = Number(totals?.total_income ?? 0);
  const totalExpense = Number(totals?.total_expense ?? 0);

  return {
    balance: totalIncome - totalExpense,
    totalIncome,
    totalExpense,
    monthIncome,
    monthExpense,
    incomeByCategory,
    expenseByCategory,
  };
}
