import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useWallet } from "../../../src/contexts/WalletContext";
import { getPayableRule, PayableRule, updatePayable } from "../../../src/services/payable.service";
import RecurrentTransactionForm from "@/src/components/RecurrentTransactionForm";
import { CreateReceivableData } from "@/src/services/receivable.service";
import PreviousLoading from "@/src/components/PreviousLoading";
import { Alert } from "react-native";

export default function EditPayableScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { activeWallet } = useWallet();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<null | PayableRule>(null);

  useEffect(() => {
    async function loadRule() {
      if (!activeWallet || !id) {
        return;
      }

      try {
        setLoading(true);

        const rule = await getPayableRule(activeWallet.id, Number(id));
        setSelectedRecord(rule);
      } catch (error) {
        Alert.alert("Error", error instanceof Error ? error.message : "No se pudo cargar la cuenta por pagar", [
          { text: "Aceptar", onPress: () => router.back() },
        ]);
      } finally {
        setLoading(false);
      }
    }

    loadRule();
  }, [activeWallet, id, router]);

  async function handleSubmit(wallet: number, record: CreateReceivableData) {
    try {
      setSaving(true);

      await updatePayable(wallet, Number(id), record);

      Alert.alert("Cuenta actualizada", "Los cambios se guardaron correctamente", [
        {
          text: "Aceptar",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert("No se pudo actualizar", error instanceof Error ? error.message : "Ocurrió un error");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !selectedRecord) {
    return <PreviousLoading />;
  }

  return <RecurrentTransactionForm onSave={handleSubmit} loading={saving} data={selectedRecord} />;
}
