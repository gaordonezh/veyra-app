import { Fragment, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet } from "react-native";
import { formatMoney } from "@/src/utils/money";
import HeaderTitle from "@/src/components/HeaderTitle";
import Card from "@/src/components/Card";
import Button from "@/src/components/Button";
import Input from "@/src/components/Input";
import { ReceivableItem, ReceivablePayment } from "../services/receivable.service";
import { useWallet } from "../contexts/WalletContext";
import { useRouter } from "expo-router";
import { PayableItem } from "../services/payable.service";
import DatePickerInput from "./DatePickerInput";
import { Text, View } from "./Themed";
import { useColorScheme } from "./useColorScheme";

interface RecurrentTransactionDetailsProps {
  item: ReceivableItem | PayableItem;
  payments: Array<ReceivablePayment>;
  onEdit: () => void;
  onDeactivate: (walletId: number, ruleId: number) => Promise<void>;
  onDelete: (walletId: number, ruleId: number) => Promise<void>;
  onReload: () => Promise<void>;
  onPayment: (walletId: number, obligationId: number, amount: number, date: string) => Promise<number>;
}

function getToday(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value: string): string {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

const RecurrentTransactionDetails = ({ item, payments, onDeactivate, onDelete, onEdit, onReload, onPayment }: RecurrentTransactionDetailsProps) => {
  const isDark = useColorScheme() === "dark";
  const { activeWallet } = useWallet();
  const router = useRouter();

  const [enablePayment, setEnablePayment] = useState(false);
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(getToday());
  const [loading, setLoading] = useState(false);

  async function handlePayment() {
    if (!item || !activeWallet?.id || item.active !== 1) return;

    const numericAmount = Number(amount.replace(",", "."));

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      Alert.alert("Monto inválido", "Ingresa un monto mayor que cero.");
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) {
      Alert.alert("Fecha inválida", "Utiliza el formato AAAA-MM-DD.");
      return;
    }

    try {
      setLoading(true);

      await onPayment(activeWallet.id, item.id, numericAmount, paymentDate);
      await onReload();

      setEnablePayment(false);
      setAmount("");
      setPaymentDate(getToday());

      Alert.alert("Cobro registrado", "El cobro se registró correctamente.");
    } catch (error) {
      Alert.alert("No se pudo registrar el cobro", error instanceof Error ? error.message : "Ocurrió un error.");
    } finally {
      setLoading(false);
    }
  }

  function handleDelete() {
    if (!item || !activeWallet?.id || item.active !== 1) return;

    Alert.alert("Eliminar cuenta", "¿Estás seguro de que deseas eliminar esta cuenta por cobrar? Esta acción no se puede deshacer.", [
      {
        text: "Cancelar",
        style: "cancel",
      },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          try {
            await onDelete(activeWallet.id, item.recurring_rule_id);

            Alert.alert("Cuenta eliminada", "La cuenta por cobrar se eliminó correctamente.", [
              {
                text: "Aceptar",
                onPress: () => router.back(),
              },
            ]);
          } catch (error) {
            Alert.alert("No se pudo eliminar", error instanceof Error ? error.message : "La cuenta no se pudo eliminar.", [
              {
                text: "Cancelar",
                style: "cancel",
              },
              {
                text: "Desactivar cuenta",
                onPress: handleDeactivate,
              },
            ]);
          }
        },
      },
    ]);
  }

  function handleDeactivate() {
    if (!item || !activeWallet?.id || item.active !== 1) return;

    Alert.alert(
      "Desactivar cuenta",
      "La cuenta dejará de generar nuevas obligaciones y no permitirá registrar nuevos cobros. El historial se conservará.",
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Desactivar",
          onPress: async () => {
            try {
              await onDeactivate(activeWallet.id, item.recurring_rule_id);
              await onReload();

              Alert.alert("Cuenta desactivada", "La cuenta se desactivó correctamente.");
            } catch (error) {
              Alert.alert("Error", error instanceof Error ? error.message : "No se pudo desactivar la cuenta.");
            }
          },
        },
      ],
    );
  }

  const received = item.amount_due - item.amount_pending;
  const isActive = item.active === 1;

  const statusLabel = item.status === "paid" ? "Pagado" : item.status === "partial" ? "Pago parcial" : "Pendiente";

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View transparent style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <HeaderTitle title={item.name} helper={item.frequency === "monthly" ? "Recurrente mensual" : "Una sola vez"} />

        {isActive ? (
          <View transparent style={{ flexDirection: "row", gap: 8 }}>
            <Button size="small" color="primary" variant="contained" label="✎" textStyle={{ fontSize: 16 }} onPress={onEdit} />
            <Button size="small" color="error" variant="outlined" label="⊘" textStyle={{ fontSize: 16 }} onPress={handleDeactivate} />
            <Button size="small" color="error" variant="contained" label="✖" textStyle={{ fontSize: 16 }} onPress={handleDelete} />
          </View>
        ) : null}
      </View>

      {!isActive && (
        <View style={styles.inactiveNotice}>
          <Text style={styles.inactiveText}>Esta cuenta está desactivada. Su historial se conserva, pero ya no permite registrar nuevos cobros.</Text>
        </View>
      )}

      <Card
        helper="Monto total"
        title={formatMoney(item.amount_due)}
        list={[
          { label: "Cobrado", value: formatMoney(received) },
          { label: "Pendiente", value: formatMoney(item.amount_pending) },
          { label: "Vencimiento", value: formatDate(item.due_date) },
          { label: "Estado", value: statusLabel },
          { label: "Cuenta", value: isActive ? "Activa" : "Desactivada" },
          { label: "", value: "" },
          { label: "Notas", value: item.notes ?? "-" },
        ]}
      />

      <Fragment>
        {loading ? <ActivityIndicator /> : null}

        {isActive && item.amount_pending > 0 ? (
          <Fragment>
            {enablePayment ? (
              <View style={{ borderWidth: 1, borderColor: "#dfdfdf", borderRadius: 10, paddingBottom: 16, paddingHorizontal: 16 }}>
                <Input label="Monto recibido" value={amount} onChangeText={setAmount} placeholder="0.00" keyboardType="decimal-pad" />
                <DatePickerInput label="Fecha del cobro" value={paymentDate} onChange={setPaymentDate} />
                <Button
                  label="Registrar cobro"
                  size="large"
                  disabled={loading}
                  style={{ marginTop: 20 }}
                  onPress={() => {
                    handlePayment();
                  }}
                />
                <Button
                  label="Cancelar"
                  color="error"
                  size="large"
                  variant="outlined"
                  disabled={loading}
                  style={{ marginTop: 20 }}
                  onPress={() => setEnablePayment(false)}
                />
              </View>
            ) : (
              <Button
                label="Registrar cobro"
                size="large"
                onPress={() => {
                  setEnablePayment(true);
                  setAmount(String(item.amount_pending / 100));
                }}
              />
            )}
          </Fragment>
        ) : null}
      </Fragment>

      <View transparent style={styles.section}>
        <Text style={styles.sectionTitle}>Historial de cobros</Text>

        {payments.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Todavía no hay cobros registrados.</Text>
          </View>
        ) : (
          payments.map((payment) => (
            <View key={payment.id} style={[styles.paymentCard, { backgroundColor: isDark ? "#1f1f1f" : "#e0e0e0" }]}>
              <View transparent style={styles.paymentInfo}>
                <Text style={styles.paymentTitle}>{payment.description}</Text>
                <Text style={styles.paymentDate}>{formatDate(payment.date)}</Text>
                {payment.notes ? <Text style={styles.paymentNotes}>{payment.notes}</Text> : null}
              </View>
              <Text style={styles.paymentAmount}>+{formatMoney(payment.amount)}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

export default RecurrentTransactionDetails;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 20,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  inactiveNotice: {
    backgroundColor: "#ffe5bc",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  inactiveText: {
    color: "#6b3e00",
    fontSize: 13,
    lineHeight: 19,
  },

  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
  },

  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 18,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    color: "#2f2f2f",
  },
  paymentCard: {
    // backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  paymentInfo: {
    flex: 1,
    gap: 4,
  },
  paymentTitle: {
    fontSize: 14,
    fontWeight: "600",
  },
  paymentDate: {
    fontSize: 12,
    color: "#777777",
  },
  paymentNotes: {
    fontSize: 12,
    color: "#777777",
  },
  paymentAmount: {
    fontSize: 15,
    fontWeight: "700",
    color: "#16834A",
  },
});
