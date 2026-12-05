import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useWallet } from "../contexts/WalletContext";
import { CreateReceivableData, ReceivableRule } from "../services/receivable.service";
import Input from "@/src/components/Input";
import Button from "@/src/components/Button";
import { PayableRule } from "../services/payable.service";
import DatePickerInput from "./DatePickerInput";

interface RecurrentTransactionFormProps {
  onSave: (wallet: number, data: CreateReceivableData) => void;
  data?: ReceivableRule | PayableRule;
  loading: boolean;
}

function getToday(): string {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

const RecurrentTransactionForm = ({ onSave, loading, data }: RecurrentTransactionFormProps) => {
  const { activeWallet } = useWallet();

  const [name, setName] = useState(data?.name ?? "");
  const [amount, setAmount] = useState(String(data ? data.amount / 100 : ""));
  const [startDate, setStartDate] = useState(data?.start_date ?? getToday());
  const [dueDay, setDueDay] = useState(String(data?.due_day ?? new Date().getDate()));
  const [frequency, setFrequency] = useState<CreateReceivableData["frequency"]>(data?.frequency ?? "monthly");
  const [notes, setNotes] = useState(data?.notes ?? "");

  async function handleSubmit() {
    if (!activeWallet) return null;

    const numericAmount = Number(amount.replace(",", "."));
    const numericDueDay = Number(dueDay);

    if (!name.trim()) {
      Alert.alert("Falta información", "Ingresa el nombre de la cuenta");
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      Alert.alert("Monto inválido", "Ingresa un monto mayor que cero");
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      Alert.alert("Fecha inválida", "Utiliza el formato AAAA-MM-DD");
      return;
    }

    if (!Number.isInteger(numericDueDay) || numericDueDay < 1 || numericDueDay > 31) {
      Alert.alert("Día inválido", "El día debe estar entre 1 y 31");
      return;
    }

    onSave(activeWallet.id, {
      name,
      amount: numericAmount,
      startDate,
      dueDay: frequency === "once" ? Number(startDate.slice(8, 10)) : numericDueDay,
      frequency,
      notes,
    });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={0}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {data ? null : (
          <View style={styles.options}>
            <Button
              fullWidth
              color="primary"
              variant={frequency === "monthly" ? "contained" : "outlined"}
              label="Recurrente mensual"
              onPress={() => setFrequency("monthly")}
            />
            <Button
              fullWidth
              color="primary"
              variant={frequency === "once" ? "contained" : "outlined"}
              label="Cobro único"
              onPress={() => setFrequency("once")}
            />
          </View>
        )}

        <Input label="Nombre o persona" placeholder="Ej. Juan Pérez" value={name} onChangeText={setName} maxLength={100} />

        <Input label="Monto esperado (S/)" placeholder="0.00" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />

        {data ? null : (
          <DatePickerInput label={frequency === "once" ? "Fecha de cobro" : "Fecha de inicio"} value={startDate} onChange={setStartDate} />
        )}

        {frequency === "monthly" && (
          <>
            <Input
              label="Día de vencimiento mensual"
              placeholder="Ej. 15"
              value={dueDay}
              onChangeText={setDueDay}
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text style={styles.helper}>Si el mes no tiene ese día, se utilizará su último día.</Text>
          </>
        )}

        <Input
          label="Notas (opcional)"
          placeholder="Detalles adicionales..."
          value={notes}
          onChangeText={setNotes}
          multiline
          textAlignVertical="top"
        />

        <Button
          fullWidth
          size="large"
          variant="contained"
          label={loading ? "Guardando..." : data ? "Actualizar cuenta por cobrar" : "Crear cuenta por cobrar"}
          onPress={handleSubmit}
          disabled={loading}
          style={{ marginTop: 32 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default RecurrentTransactionForm;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  options: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  helper: {
    color: "#777777",
    fontSize: 12,
    marginTop: 7,
  },
});
