import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";

import { useWallet } from "../../src/contexts/WalletContext";
import { getPayables, type PayableItem } from "../../src/services/payable.service";
import { formatMoney } from "../../src/utils/money";
import HeaderTitle from "@/src/components/HeaderTitle";
import Button from "@/src/components/Button";
import Card from "@/src/components/Card";
import RecurrentTransactionList from "@/src/components/RecurrentTransactionList";
import { Alert, StyleSheet } from "react-native";
import { View } from "@/src/components/Themed";

export default function PayablesScreen() {
  const router = useRouter();
  const { activeWallet } = useWallet();

  const [items, setItems] = useState<PayableItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    if (!activeWallet) return;

    try {
      setLoading(true);
      const result = await getPayables(activeWallet.id);
      setItems(result);
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "No se pudieron cargar las cuentas por pagar.");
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
      <View transparent style={styles.header}>
        <HeaderTitle helper={activeWallet.name} title="Por pagar" />

        <Button label="+ Agregar" onPress={() => router.push("/payable/new")} variant="outlined" />
      </View>

      <Card
        helper="Total pendientes por pagar"
        title={formatMoney(pendingTotal)}
        list={[
          { label: "Pagado", value: formatMoney(paidTotal) },
          { label: "Obligaciones pendientes", value: formatMoney(pendingCount) },
        ]}
      />

      <RecurrentTransactionList data={items} loading={loading} path="payable" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 20,
    // backgroundColor: "#F5F6F8",
    gap: 16,
    flexDirection: "column",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
