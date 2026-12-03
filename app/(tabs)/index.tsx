import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import { useWallet } from "../../src/contexts/WalletContext";
import { getDashboardSummary, type DashboardSummary, type CategorySummaryItem } from "../../src/services/dashboard.service";
import { formatMoney } from "@/src/utils/money";
import Card from "@/src/components/Card";
import CardList from "@/src/components/CardList";
import HeaderTitle from "@/src/components/HeaderTitle";
import Button from "@/src/components/Button";
import { Text, View } from "@/src/components/Themed";

export default function DashboardScreen() {
  const { activeWallet, clearWallet } = useWallet();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const monthBalance = summary ? summary.monthIncome - summary.monthExpense : 0;

  const loadDashboard = useCallback(async () => {
    if (!activeWallet) return;

    try {
      setLoading(true);
      const result = await getDashboardSummary(activeWallet.id);
      setSummary(result);
    } catch (error) {
      console.error("Error cargando dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, [activeWallet]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard]),
  );

  function changeWallet() {
    clearWallet();
  }

  if (loading || !summary) {
    return <ActivityIndicator style={{ flex: 1 }} size="large" />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <HeaderTitle title="Mi Billetera" helper={activeWallet?.name ?? "Billetera"} />
        <Button label="Cambiar" onPress={changeWallet} variant="text" />
      </View>

      <Card
        helper="Balance disponible"
        title={formatMoney(summary.balance)}
        list={[
          { label: "Ingresos", value: formatMoney(summary.totalIncome) },
          { label: "Gastos", value: formatMoney(summary.totalExpense) },
        ]}
      />

      <Text style={styles.sectionTitle}>Resumen mensual</Text>

      <CardList
        items={[
          { label: "Ingresos", value: `+ ${formatMoney(summary.monthIncome)}` },
          { label: "Gastos", value: `- ${formatMoney(summary.monthExpense)}` },
          { label: "Balance", value: `${monthBalance >= 0 ? "+" : "-"} ${formatMoney(Math.abs(monthBalance))}` },
        ]}
      />

      <Text style={styles.sectionTitle}>Gastos por categoría</Text>

      <CategorySummary items={summary.expenseByCategory} emptyMessage="No hay gastos registrados este mes." color="#DC2626" />

      <Text style={styles.sectionTitle}>Ingresos por categoría</Text>

      <CategorySummary items={summary.incomeByCategory} emptyMessage="No hay ingresos registrados este mes." color="#059669" />
    </View>
  );
}

interface CategorySummaryProps {
  items: CategorySummaryItem[];
  emptyMessage: string;
  color: string;
}

function CategorySummary({ items, emptyMessage, color }: CategorySummaryProps) {
  if (items.length === 0) {
    return <Text style={styles.emptyMessage}>{emptyMessage}</Text>;
  }

  return (
    <View style={styles.categoryList}>
      {items.map((item, index) => (
        <View key={item.categoryId ?? `uncategorized-${index}`} style={styles.categoryItem}>
          <View style={styles.categoryHeader}>
            <Text style={styles.categoryName}>{item.categoryName}</Text>

            <Text style={styles.categoryAmount}>{formatMoney(item.amount)}</Text>
          </View>

          <View style={styles.progressBackground}>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${Math.min(item.percentage, 100)}%`,
                  backgroundColor: color,
                },
              ]}
            />
          </View>

          <Text style={styles.percentage}>{item.percentage.toFixed(1)}%</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 25,
    marginBottom: 13,
  },
  categoryList: {
    gap: 18,
  },
  categoryItem: {
    gap: 7,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  categoryName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
  },
  categoryAmount: {
    fontSize: 15,
    fontWeight: "600",
  },
  progressBackground: {
    height: 8,
    borderRadius: 10,
    backgroundColor: "#E5E7EB",
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 10,
  },
  percentage: {
    fontSize: 12,
    color: "#757575",
    textAlign: "right",
  },
  emptyMessage: {
    fontSize: 14,
    color: "#757575",
  },
});
