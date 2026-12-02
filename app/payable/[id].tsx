import { useCallback, useState } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { useWallet } from "../../src/contexts/WalletContext";
import {
  deactivatePayable,
  deletePayable,
  getPayablePayments,
  getPayables,
  PayablePayment,
  registerPayablePayment,
  type PayableItem,
} from "../../src/services/payable.service";
import PreviousLoading from "@/src/components/PreviousLoading";
import RecurrentTransactionDetails from "@/src/components/RecurrentTransactionDetails";
import { Alert } from "react-native";

export default function PayableDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { activeWallet } = useWallet();

  const [item, setItem] = useState<PayableItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [historyPayments, setHistoryPayments] = useState<Array<PayablePayment>>([]);

  const loadItem = useCallback(async () => {
    if (!activeWallet || !id) return;

    try {
      setLoading(true);

      const result = await getPayables(activeWallet.id);
      const found = result.find((entry) => entry.id === Number(id));

      if (!found) {
        Alert.alert("No encontrada", "No se encontró esta cuenta por pagar");
        router.back();
        return;
      }

      setItem(found);

      const items = await getPayablePayments(activeWallet.id, found.id);
      setHistoryPayments([...items]);
    } catch {
      Alert.alert("Error", "No se pudo cargar la cuenta");
    } finally {
      setLoading(false);
    }
  }, [activeWallet, id]);

  useFocusEffect(
    useCallback(() => {
      loadItem();
    }, [loadItem]),
  );

  function handleEdit() {
    if (!item) return;

    router.push(`/payable/edit/${item.recurring_rule_id}`);
  }

  if (loading || !item) {
    return <PreviousLoading />;
  }

  return (
    <RecurrentTransactionDetails
      item={item}
      payments={historyPayments}
      onPayment={registerPayablePayment}
      onDeactivate={deactivatePayable}
      onDelete={deletePayable}
      onEdit={handleEdit}
      onReload={loadItem}
    />
  );
}
