import { useState } from "react";
import { Alert } from "react-native";
import { useRouter } from "expo-router";
import { createPayable } from "../../src/services/payable.service";
import RecurrentTransactionForm from "@/src/components/RecurrentTransactionForm";
import { CreateReceivableData } from "@/src/services/receivable.service";

export default function NewPayableScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(wallet: number, record: CreateReceivableData) {
    try {
      setLoading(true);

      await createPayable(wallet, record);

      Alert.alert("Listo", "La cuenta por pagar fue creada", [
        {
          text: "Aceptar",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "No se pudo crear la cuenta");
    } finally {
      setLoading(false);
    }
  }

  return <RecurrentTransactionForm onSave={handleSubmit} loading={loading} />;
}
