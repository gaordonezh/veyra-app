import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import { useWallet } from "../../src/contexts/WalletContext";
import { getDashboardSummary, type DashboardSummary } from "../../src/services/dashboard.service";
import { formatMoney } from "@/src/utils/money";
import Card from "@/src/components/Card";
import CardList from "@/src/components/CardList";
import HeaderTitle from "@/src/components/HeaderTitle";
import Button from "@/src/components/Button";
import { Text, View } from "@/src/components/Themed";
import CategorySummary from "@/src/components/CategorySummary";

export default function DashboardScreen() {
  const { activeWallet, clearWallet } = useWallet();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
  });

  const monthBalance = summary ? summary.monthIncome - summary.monthExpense : 0;

  const changePeriod = (add: boolean) => {
    const newDate = new Date(period.year, period.month + (add ? 1 : -1), 15);
    setPeriod({ year: newDate.getFullYear(), month: newDate.getMonth() });
  };

  const loadDashboard = useCallback(async () => {
    if (!activeWallet) return;
    try {
      setLoading(true);
      const result = await getDashboardSummary(activeWallet.id, period.year, period.month);
      setSummary(result);
    } catch (error) {
      console.error("Error cargando dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, [activeWallet?.id, period]);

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

      <View style={styles.resumeHeader}>
        <Text style={styles.sectionTitle}>Resumen mensual</Text>
        <View style={styles.resumeActions}>
          <Button label="◀" size="large" variant="text" onPress={() => changePeriod(false)} />
          <Text style={styles.periodText}>
            {String(period.month + 1).padStart(2, "0")}/{period.year}
          </Text>
          <Button label="▶" size="large" variant="text" onPress={() => changePeriod(true)} />
        </View>
      </View>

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingBottom: 32,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  resumeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  resumeActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  periodText: {
    fontSize: 12,
    fontWeight: "300",
  },
});
