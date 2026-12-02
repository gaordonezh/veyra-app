import { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import { useWallet } from "../../src/contexts/WalletContext";
import { getReceivables, type ReceivableItem } from "../../src/services/receivable.service";
import { formatMoney } from "../../src/utils/money";
import HeaderTitle from "@/src/components/HeaderTitle";
import Button from "@/src/components/Button";
import Card from "@/src/components/Card";
import RecurrentTransactionList from "@/src/components/RecurrentTransactionList";

export default function ReceivablesScreen() {
  const router = useRouter();
  const { activeWallet } = useWallet();

  const [items, setItems] = useState<ReceivableItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    if (!activeWallet) return;

    try {
      setLoading(true);
      const result = await getReceivables(activeWallet.id);
      setItems(result);
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "No se pudieron cargar las cuentas por cobrar");
    } finally {
      setLoading(false);
    }
  }, [activeWallet]);

  useFocusEffect(
    useCallback(() => {
      loadItems();
    }, [loadItems]),
  );

  if (!activeWallet) return null;

  const pendingTotal = items.reduce((total, item) => total + item.amount_pending, 0);
  const paidTotal = items.reduce((total, item) => total + item.amount_paid, 0);
  const pendingCount = items.filter((item) => item.status !== "paid").length;

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <HeaderTitle helper={activeWallet.name} title="Por cobrar" />

        <Button label="+ Agregar" onPress={() => router.push("/receivable/new")} variant="outlined" />
      </View>

      <Card
        helper="Total pendientes por cobrar"
        title={formatMoney(pendingTotal)}
        list={[
          { label: "Pendientes", value: formatMoney(pendingCount) },
          { label: "Cobrado", value: formatMoney(paidTotal) },
        ]}
      />

      <RecurrentTransactionList data={items} loading={loading} path="receivable" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 20,
    gap: 16,
    flexDirection: "column",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
