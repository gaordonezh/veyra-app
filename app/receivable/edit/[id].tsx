import { Alert } from "react-native";
import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useWallet } from "../../../src/contexts/WalletContext";
import { CreateReceivableData, getReceivableRule, ReceivableRule, updateReceivable } from "../../../src/services/receivable.service";
import RecurrentTransactionForm from "@/src/components/RecurrentTransactionForm";
import PreviousLoading from "@/src/components/PreviousLoading";

export default function EditReceivableScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { activeWallet } = useWallet();

  const [loading, setLoading] = useState(true);

  const [selectedRecord, setSelectedRecord] = useState<null | ReceivableRule>(null);

  useEffect(() => {
    async function loadRule() {
      if (!activeWallet || !id) {
        return;
      }

      try {
        setLoading(true);
        const rule = await getReceivableRule(activeWallet.id, Number(id));
        setSelectedRecord(rule);
      } catch (error) {
        Alert.alert("Error", error instanceof Error ? error.message : "No se pudo cargar la cuenta por cobrar", [
          {
            text: "Aceptar",
            onPress: () => router.back(),
          },
        ]);
      } finally {
        setLoading(false);
      }
    }

    loadRule();
  }, [activeWallet, id, router]);

  async function handleSave(wallet: number, record: CreateReceivableData) {
    try {
      setLoading(true);

      await updateReceivable(wallet, Number(id), {
        name: record.name,
        amount: record.amount,
        dueDay: record.dueDay,
        notes: record.notes,
      });

      Alert.alert("Cuenta actualizada", "Los cambios se guardaron correctamente", [
        {
          text: "Aceptar",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert("No se pudo actualizar", error instanceof Error ? error.message : "Ocurrió un error");
    } finally {
      setLoading(false);
    }
  }

  if (loading || !selectedRecord) {
    return <PreviousLoading />;
  }

  return <RecurrentTransactionForm onSave={handleSave} loading={loading} data={selectedRecord} />;
}
