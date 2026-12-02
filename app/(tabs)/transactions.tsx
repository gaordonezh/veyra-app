import { useCallback, useState } from "react";
import { useFocusEffect, router } from "expo-router";

import { useWallet } from "../../src/contexts/WalletContext";
import { getTransactions, type TransactionListItem } from "../../src/services/transaction.service";
import { getCategories } from "../../src/services/category.service";
import type { Category } from "../../src/types";
import TransactionList from "@/src/components/TransactionList";
import { Alert, StyleSheet } from "react-native";
import { View } from "@/src/components/Themed";
import Button from "@/src/components/Button";
import HeaderTitle from "@/src/components/HeaderTitle";

export default function TransactionsScreen() {
  const { activeWallet } = useWallet();

  const [transactions, setTransactions] = useState<TransactionListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const loadTransactions = useCallback(async () => {
    if (!activeWallet) return;

    try {
      setLoading(true);

      const [transactionResult, categoryResult] = await Promise.all([
        getTransactions(activeWallet.id, { type: "all" }),
        getCategories(activeWallet.id),
      ]);

      setTransactions(transactionResult);
      setCategories(categoryResult);
    } catch (error) {
      console.error("Error cargando movimientos:", error);
      Alert.alert("Error", "No se pudieron cargar los movimientos.");
    } finally {
      setLoading(false);
    }
  }, [activeWallet?.id]);

  useFocusEffect(
    useCallback(() => {
      loadTransactions();
    }, [loadTransactions]),
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <HeaderTitle helper="Ingresos y gastos" title="Movimientos" />

        <View style={styles.actions}>
          <Button
            size="normal"
            label={showFilters ? "Ocultar filtros" : "Mostrar filtros"}
            variant="outlined"
            onPress={() => setShowFilters(!showFilters)}
          />
          <Button size="normal" label="+ Nuevo" onPress={() => router.push("/transaction/new")} />
        </View>
      </View>

      <TransactionList fullWidth={false} withResume withFilters={showFilters} transactions={transactions} categories={categories} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
  },
});
