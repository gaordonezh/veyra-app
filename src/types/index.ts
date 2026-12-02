export type TransactionType = "income" | "expense";

export type RecurringFrequency = "monthly" | "once";

export type ObligationStatus = "pending" | "partial" | "paid";

export interface Wallet {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
}

export interface Category {
  id: number;
  wallet_id: number;
  name: string;
  type: TransactionType;
  created_at: string;
}

export interface Transaction {
  id: number;
  wallet_id: number;
  type: TransactionType;
  description: string;
  amount: number;
  date: string;
  category_id: number | null;
  obligation_id: number | null;
  notes: string | null;
  created_at: string;
}

export interface RecurringRule {
  id: number;
  wallet_id: number;
  type: TransactionType;
  name: string;
  amount: number;
  start_date: string;
  due_day: number;
  frequency: RecurringFrequency;
  active: number;
  notes: string | null;
  created_at: string;
}

export interface Obligation {
  id: number;
  recurring_rule_id: number;
  period: string;
  amount_due: number;
  due_date: string;
  created_at: string;
}

export interface ObligationSummary extends Obligation {
  amount_paid: number;
  amount_pending: number;
  status: ObligationStatus;
}

export interface TransactionWithCategory extends Transaction {
  category_name: string | null;
}

export interface DashboardSummary {
  balance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  recentTransactions: TransactionWithCategory[];
}
