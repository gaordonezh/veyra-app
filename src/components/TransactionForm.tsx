import { Alert, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from "react-native";
import Button from "@/src/components/Button";
import Input, { inputStyles } from "@/src/components/Input";
import CategorySelect from "@/src/components/CategorySelect";
import { Text, View } from "@/src/components/Themed";
import { useCallback, useState } from "react";
import { Category, TransactionType } from "../types";
import { getCategories } from "../services/category.service";
import { useWallet } from "../contexts/WalletContext";
import { CreateTransactionData, TransactionListItem } from "../services/transaction.service";
import DatePickerInput from "./DatePickerInput";
import { useFocusEffect } from "expo-router";

interface TransactionFormProps {
  loading: boolean;
  data: null | TransactionListItem;
  onSave: (wallet: number, data: CreateTransactionData) => void;
  onDelete?: VoidFunction;
}

function today(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const TransactionForm = ({ loading, data, onSave, onDelete }: TransactionFormProps) => {
  const { activeWallet } = useWallet();

  const [type, setType] = useState<TransactionType>(data?.type ?? "expense");
  const [description, setDescription] = useState(data?.description ?? "");
  const [amount, setAmount] = useState(String(data ? data.amount / 100 : ""));
  const [date, setDate] = useState(data?.date ?? today());
  const [notes, setNotes] = useState(data?.notes ?? "");
  const [categoryId, setCategoryId] = useState<number | null>(data?.category_id ?? null);
  const [categories, setCategories] = useState<Category[]>([]);

  const loadCategories = useCallback(async () => {
    if (!activeWallet) return;

    try {
      const result = await getCategories(activeWallet.id, type);
      setCategories([...result]);
    } catch {
      Alert.alert("Error", "No se pudieron cargar las categorías.");
    }
  }, [activeWallet?.id, type]);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [loadCategories]),
  );

  async function handleSave() {
    if (!activeWallet) return;

    if (!description.trim()) {
      Alert.alert("Falta la descripción", "Indica el concepto del movimiento.");
      return;
    }

    if (!amount.trim()) {
      Alert.alert("Falta el monto", "Ingresa el monto del movimiento.");
      return;
    }

    if (!isValidDate(date)) {
      Alert.alert("Fecha no válida", "Utiliza el formato AAAA-MM-DD.");
      return;
    }

    if (!categoryId) {
      Alert.alert("Categoría no válida", "Seleccione una categoría");
      return;
    }

    const numericAmount = Number(amount.replace(",", "."));

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      Alert.alert("Monto no válido", "Ingresa un monto mayor que cero.");
      return;
    }

    onSave(activeWallet.id, {
      type,
      description,
      amount: numericAmount,
      date,
      categoryId,
      notes,
    });
  }

  const isIncome = type === "income";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={0}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View transparent>
          <Text style={inputStyles.label}>Tipo de movimiento</Text>
          <View transparent style={styles.segment}>
            <Button
              fullWidth
              label="Ingreso"
              color="success"
              variant={isIncome ? "contained" : "outlined"}
              onPress={() => {
                setType("income");
                setCategoryId(null);
              }}
            />
            <Button
              fullWidth
              label="Gasto"
              color="error"
              variant={isIncome ? "outlined" : "contained"}
              onPress={() => {
                setType("expense");
                setCategoryId(null);
              }}
            />
          </View>
        </View>

        <Input label="Descripción" value={description} onChangeText={setDescription} placeholder="Ej. Compra de alimentos" />

        <Input label="Monto (S/)" value={amount} onChangeText={setAmount} placeholder="0.00" keyboardType="decimal-pad" />

        <DatePickerInput label="Fecha" value={date} onChange={setDate} />

        <CategorySelect data={categories} value={categoryId} setValue={setCategoryId} />

        <Input label="Notas (opcional)" value={notes} onChangeText={setNotes} placeholder="Detalles adicionales" multiline />

        <Button
          fullWidth
          size="large"
          label={loading ? "Guardando..." : data ? "Guardar cambios" : "Guardar movimiento"}
          disabled={loading}
          onPress={handleSave}
          style={{ marginTop: 32 }}
        />

        {data ? (
          <Button
            fullWidth
            color="error"
            variant="outlined"
            size="large"
            label="Eliminar movimiento"
            disabled={loading}
            onPress={onDelete}
            style={{ marginTop: 32 }}
          />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default TransactionForm;

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 48,
  },
  segment: {
    flexDirection: "row",
    gap: 10,
  },
});
