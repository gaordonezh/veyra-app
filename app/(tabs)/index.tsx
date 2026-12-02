import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, TouchableOpacity } from "react-native";
import { useFocusEffect, router } from "expo-router";
import { useWallet } from "../../src/contexts/WalletContext";
import { getDashboardSummary, type DashboardSummary } from "../../src/services/dashboard.service";
import { formatMoney } from "@/src/utils/money";
import Card from "@/src/components/Card";
import CardList from "@/src/components/CardList";
import TransactionList from "@/src/components/TransactionList";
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
    // router.replace("/");
  }

  if (loading || !summary) {
    return <ActivityIndicator style={{ flex: 1 }} size="large" />;
  }

  return (
    <View style={[styles.container, styles.content]}>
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

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Movimientos recientes</Text>

        <TouchableOpacity onPress={() => router.push("/(tabs)/transactions")}>
          <Text style={styles.seeAll}>Ver todos</Text>
        </TouchableOpacity>
      </View>

      <TransactionList fullWidth withResume={false} withFilters={false} transactions={summary.recentTransactions} categories={[]} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor: "#FFFFFF",
  },
  content: {
    padding: 18,
    paddingBottom: 35,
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
    // color: "#757575",
    marginTop: 25,
    marginBottom: 13,
  },

  income: {
    color: "#059669",
  },
  expense: {
    color: "#DC2626",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  seeAll: {
    color: "#2563EB",
    fontWeight: "600",
    marginTop: 25,
  },
});
