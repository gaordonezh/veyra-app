import { useCallback, useState } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { useWallet } from "@/src/contexts/WalletContext";
import {
  getReceivables,
  getReceivablePayments,
  registerReceivablePayment,
  deleteReceivable,
  deactivateReceivable,
  type ReceivableItem,
  type ReceivablePayment,
} from "@/src/services/receivable.service";

import PreviousLoading from "@/src/components/PreviousLoading";
import RecurrentTransactionDetails from "@/src/components/RecurrentTransactionDetails";
import { Alert } from "react-native";

export default function ReceivableDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { activeWallet } = useWallet();

  const [item, setItem] = useState<ReceivableItem | null>(null);
  const [payments, setPayments] = useState<ReceivablePayment[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!activeWallet?.id || !id) return;

    try {
      setLoading(true);

      const receivables = await getReceivables(activeWallet.id);

      const currentItem = receivables.find((receivable) => receivable.id === Number(id));

      setItem(currentItem ?? null);

      if (currentItem) {
        const paymentHistory = await getReceivablePayments(activeWallet.id, currentItem.id);
        setPayments(paymentHistory);
      } else {
        setPayments([]);
      }
    } catch (error) {
      console.error("Error al cargar el detalle por cobrar:", error);
      Alert.alert("Error", "No se pudo cargar la información.");
    } finally {
      setLoading(false);
    }
  }, [activeWallet?.id, id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  function handleEdit() {
    if (!item || item.active !== 1) return;

    router.push(`/receivable/edit/${item.recurring_rule_id}`);
  }

  if (loading || !item) {
    return <PreviousLoading />;
  }

  return (
    <RecurrentTransactionDetails
      item={item}
      payments={payments}
      onPayment={registerReceivablePayment}
      onDeactivate={deactivateReceivable}
      onDelete={deleteReceivable}
      onEdit={handleEdit}
      onReload={loadData}
    />
  );
}
