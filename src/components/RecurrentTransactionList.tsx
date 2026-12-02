import { Fragment, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ReceivableItem } from "../services/receivable.service";
import { Text, View } from "@/src/components/Themed";
import { formatMoney } from "../utils/money";
import { PayableItem } from "../services/payable.service";
import Button from "@/src/components/Button";
import { useColorScheme } from "./useColorScheme";

interface RecurrentTransactionListProps {
  data: Array<ReceivableItem | PayableItem>;
  loading: boolean;
  path: "payable" | "receivable";
}

function formatDate(date: string): string {
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

const RecurrentTransactionList = ({ data, loading, path }: RecurrentTransactionListProps) => {
  const isDark = useColorScheme() === "dark";
  const router = useRouter();
  const [selected, setSelected] = useState<Array<ReceivableItem["status"]>>(["partial", "pending"]);

  const changeSelected = (status: ReceivableItem["status"]) => {
    const index = selected.findIndex((item) => item === status);
    if (index < 0) {
      selected.push(status);
    } else {
      selected.splice(index, 1);
    }
    setSelected([...selected]);
  };

  const filteredData = useMemo(() => data.filter((item) => selected.includes(item.status)), [data, selected]);

  return (
    <Fragment>
      <View transparent style={{ display: "flex", flexDirection: "row", gap: 8, alignItems: "center" }}>
        <Button
          fullWidth
          label="Pendiente"
          variant={selected.includes("pending") ? "contained" : "outlined"}
          onPress={() => changeSelected("pending")}
        />
        <Button
          fullWidth
          label="Parcial"
          variant={selected.includes("partial") ? "contained" : "outlined"}
          onPress={() => changeSelected("partial")}
        />
        <Button fullWidth label="Pagados" variant={selected.includes("paid") ? "contained" : "outlined"} onPress={() => changeSelected("paid")} />
      </View>

      <FlatList
        data={filteredData}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={loading ? <ActivityIndicator size="large" style={styles.loader} /> : undefined}
        ListEmptyComponent={<Text style={styles.empty}>No tienes cuentas por cobrar registradas.</Text>}
        renderItem={({ item }) => {
          const statusLabel = item.status === "paid" ? "Pagado" : item.status === "partial" ? "Pago parcial" : "Pendiente";

          return (
            <Pressable style={[styles.card, { backgroundColor: isDark ? "#1f1f1f" : "#e0e0e0" }]} onPress={() => router.push(`/${path}/${item.id}`)}>
              <View transparent style={styles.cardHeader}>
                <View transparent style={styles.cardTitleContainer}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.date}>Vence: {formatDate(item.due_date)}</Text>
                </View>

                <View style={[styles.status, item.status === "paid" && styles.paidStatus, item.status === "partial" && styles.partialStatus]}>
                  <Text style={styles.statusText}>{statusLabel}</Text>
                </View>
              </View>

              <View transparent style={styles.amountRow}>
                <View transparent>
                  <Text style={styles.amountLabel}>Importe</Text>
                  <Text style={styles.amount}>{formatMoney(item.amount_due)}</Text>
                </View>

                <View transparent>
                  <Text style={styles.amountLabel}>Pendiente</Text>
                  <Text style={styles.pending}>{formatMoney(item.amount_pending)}</Text>
                </View>
              </View>

              <Text style={styles.frequency}>{item.frequency === "monthly" ? `Recurrente · ${item.period}` : "Cobro único"}</Text>
            </Pressable>
          );
        }}
      />
    </Fragment>
  );
};

export default RecurrentTransactionList;

const styles = StyleSheet.create({
  loader: { marginTop: 35 },
  list: {
    paddingBottom: 30,
    flexGrow: 1,
    gap: 8,
  },
  card: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    position: "relative",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  cardTitleContainer: { flex: 1 },
  name: { fontSize: 15, fontWeight: "700" },
  date: { color: "#888888", fontSize: 12, marginTop: 5 },
  status: {
    backgroundColor: "#FCEBCB",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
  },
  paidStatus: { backgroundColor: "#D9F1E3" },
  partialStatus: { backgroundColor: "#DCEBFA" },
  statusText: { color: "#444444", fontSize: 11, fontWeight: "600" },
  amountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  amountLabel: { fontSize: 11 },
  amount: {
    fontSize: 15,
    fontWeight: "600",
    marginTop: 4,
  },
  pending: {
    color: "#16834A",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 4,
  },
  frequency: {
    color: "#888888",
    fontSize: 12,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    textAlign: "center",
  },
  empty: {
    color: "#777777",
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 10,
    textAlign: "center",
    marginTop: 10,
  },
});
