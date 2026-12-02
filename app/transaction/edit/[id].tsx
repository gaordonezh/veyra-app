import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useWallet } from "../../../src/contexts/WalletContext";
import {
  getTransactionById,
  updateTransaction,
  deleteTransaction,
  TransactionListItem,
  CreateTransactionData,
} from "../../../src/services/transaction.service";

import TransactionForm from "@/src/components/TransactionForm";
import PreviousLoading from "@/src/components/PreviousLoading";
import ProtectedMovement from "@/src/components/ProtectedMovement";

export default function EditTransactionScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { activeWallet } = useWallet();

  const transactionId = Number(id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [transactionSelected, setTransactionSelected] = useState<null | TransactionListItem>(null);

  // Cargar el movimiento
  useEffect(() => {
    async function loadTransaction() {
      if (!activeWallet) throw new Error("El movimiento solicitado no es válido.");

      try {
        const transaction = await getTransactionById(activeWallet.id, transactionId);
        setTransactionSelected(transaction);
      } catch (error) {
        Alert.alert("Error", error instanceof Error ? error.message : "No se pudo cargar el movimiento.");
        router.back();
      } finally {
        setLoading(false);
      }
    }

    loadTransaction();
  }, [activeWallet?.id, transactionId]);

  async function handleSave(wallet: number, data: CreateTransactionData) {
    try {
      setSaving(true);

      await updateTransaction(wallet, transactionId, data);

      Alert.alert("Correcto", "El movimiento se actualizó correctamente.", [
        {
          text: "Aceptar",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "No se pudo actualizar el movimiento.");
    } finally {
      setSaving(false);
    }
  }

  function handleDelete() {
    if (!activeWallet) return;

    Alert.alert("Eliminar movimiento", "¿Estás seguro de que deseas eliminar este movimiento? Esta acción no se puede deshacer.", [
      {
        text: "Cancelar",
        style: "cancel",
      },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          try {
            setSaving(true);

            await deleteTransaction(activeWallet.id, Number(id));

            Alert.alert("Movimiento eliminado", "El movimiento se eliminó correctamente.", [
              {
                text: "Aceptar",
                onPress: () => router.back(),
              },
            ]);
          } catch (error) {
            Alert.alert("Error", error instanceof Error ? error.message : "No se pudo eliminar el movimiento.");
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }

  if (loading) {
    return <PreviousLoading />;
  }

  if (transactionSelected?.obligation_id) {
    return <ProtectedMovement />;
  }

  return <TransactionForm loading={saving} onSave={handleSave} onDelete={handleDelete} data={transactionSelected} />;
}
