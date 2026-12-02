import { useState } from "react";
import { Alert } from "react-native";
import { useRouter } from "expo-router";
import { createReceivable, type CreateReceivableData } from "../../src/services/receivable.service";
import RecurrentTransactionForm from "@/src/components/RecurrentTransactionForm";

export default function NewReceivableScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);

  async function handleSubmit(wallet: number, record: CreateReceivableData) {
    try {
      setLoading(true);

      await createReceivable(wallet, record);

      Alert.alert("Listo", "La cuenta por cobrar fue creada", [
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
