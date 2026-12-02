import { useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import { createTransaction, CreateTransactionData } from "@/src/services/transaction.service";
import TransactionForm from "@/src/components/TransactionForm";

export default function NewTransactionScreen() {
  const [saving, setSaving] = useState(false);

  async function handleSave(wallet: number, data: CreateTransactionData) {
    try {
      setSaving(true);

      await createTransaction(wallet, data);

      Alert.alert("Movimiento registrado", "El movimiento se guardó correctamente.", [
        {
          text: "Aceptar",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "No se pudo registrar el movimiento.");
    } finally {
      setSaving(false);
    }
  }

  return <TransactionForm loading={saving} onSave={handleSave} data={null} />;
}
