import { Fragment, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TouchableOpacity } from "react-native";
import { TransactionListItem } from "../repositories/transaction.repository";
import { Category } from "../types";
import { router } from "expo-router";
import { formatMoney } from "../utils/money";
import Button from "@/src/components/Button";
import CardList from "./CardList";
import DatePickerInput from "./DatePickerInput";
import Input, { inputStyles } from "./Input";
import { Text, View } from "./Themed";

interface TransactionListProps {
  transactions: Array<TransactionListItem>;
  categories: Array<Category>;
  loading: boolean;
  withFilters: boolean;
  withResume: boolean;
  fullWidth: boolean;
}

type FilterType = "all" | "income" | "expense";

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00`);

  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const TransactionList = ({ categories, loading, transactions, withFilters, withResume, fullWidth }: TransactionListProps) => {
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const availableCategories = useMemo(() => {
    return categories.filter((category) => filter === "all" || category.type === filter);
  }, [categories, filter]);

  const filteredTransactions = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return transactions.filter((item) => {
      if (filter !== "all" && item.type !== filter) {
        return false;
      }

      if (normalizedSearch && !item.description.toLowerCase().includes(normalizedSearch)) {
        return false;
      }

      if (selectedCategory !== null && item.category_name !== selectedCategory) {
        return false;
      }

      if (startDate && isValidDate(startDate) && item.date < startDate) {
        return false;
      }

      if (endDate && isValidDate(endDate) && item.date > endDate) {
        return false;
      }

      return true;
    });
  }, [transactions, filter, search, selectedCategory, startDate, endDate]);

  const totalIncome = filteredTransactions.filter((item) => item.type === "income").reduce((total, item) => total + item.amount, 0);

  const totalExpense = filteredTransactions.filter((item) => item.type === "expense").reduce((total, item) => total + item.amount, 0);

  function clearFilters() {
    setFilter("all");
    setSearch("");
    setStartDate("");
    setEndDate("");
    setSelectedCategory(null);
  }

  return (
    <FlatList
      data={filteredTransactions}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => {
        const isIncome = item.type === "income";

        return (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/transaction/edit/[id]",
                params: { id: String(item.id) },
              })
            }
          >
            <View style={styles.transaction}>
              <View style={styles.transactionInfo}>
                <Text style={styles.description}>{item.description}</Text>

                <Text style={styles.metadata}>
                  {item.date}
                  {item.category_name ? ` · ${item.category_name}` : ""}
                </Text>
              </View>

              <Text style={[styles.amount, isIncome ? styles.income : styles.expense]}>
                {isIncome ? "+" : "-"}
                {formatMoney(item.amount)}
              </Text>
            </View>
          </Pressable>
        );
      }}
      contentContainerStyle={[styles.list, !fullWidth ? styles.listFull : undefined]}
      ListHeaderComponent={
        <View>
          {withFilters ? (
            <Fragment>
              <View style={styles.resultsHeader}>
                <Text style={inputStyles.label}>Tipo de movimiento</Text>

                <Button variant="text" label="Limpiar filtros" onPress={clearFilters} />
              </View>

              <View style={styles.filterContainer}>
                {(
                  [
                    { label: "Todos", value: "all" },
                    { label: "Ingresos", value: "income" },
                    { label: "Gastos", value: "expense" },
                  ] as const
                ).map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => {
                      setFilter(option.value);
                      setSelectedCategory(null);
                    }}
                    style={[styles.filterButton, filter === option.value && styles.filterSelected]}
                  >
                    <Text style={[styles.filterText, filter === option.value && styles.filterSelectedText]}>{option.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Buscar movimientos"
                placeholder="Buscar por descripción..."
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
              />

              <View style={styles.dateContainer}>
                <DatePickerInput fullWidth label="Desde" value={startDate} onChange={setStartDate} />
                <DatePickerInput fullWidth label="Hasta" value={endDate} onChange={setEndDate} />
              </View>

              {(startDate && !isValidDate(startDate)) || (endDate && !isValidDate(endDate)) ? (
                <Text style={styles.validationText}>Introduce fechas válidas en formato AAAA-MM-DD.</Text>
              ) : null}

              {/* Categorías */}

              <Text style={inputStyles.label}>Categorías</Text>

              <View style={styles.categoriesContainer}>
                {availableCategories.map((category, index) => (
                  <Button
                    variant={selectedCategory === category.name ? "contained" : "outlined"}
                    size="small"
                    key={index + 1}
                    label={category.name}
                    onPress={() => setSelectedCategory(category.name)}
                  />
                ))}
              </View>
            </Fragment>
          ) : null}

          {withResume ? (
            <View style={{ marginTop: 16 }}>
              <CardList
                items={[
                  { label: "Ingresos", value: `+ ${formatMoney(totalIncome)}` },
                  { label: "Gastos", value: `- ${formatMoney(totalExpense)}` },
                  { label: "Balance", value: `${totalIncome - totalExpense >= 0 ? "+" : "-"} ${formatMoney(Math.abs(totalIncome - totalExpense))}` },
                ]}
              />
            </View>
          ) : null}
        </View>
      }
      ListEmptyComponent={loading ? undefined : <Text style={styles.empty}>Todavía no hay movimientos registrados.</Text>}
      ListFooterComponent={loading ? <ActivityIndicator style={styles.loader} size="large" /> : undefined}
    />
  );
};

export default TransactionList;

const styles = StyleSheet.create({
  list: {
    paddingBottom: 30,
  },
  listFull: {
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
    marginTop: 16,
    marginBottom: 9,
  },
  filterContainer: {
    flexDirection: "row",
    gap: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 9,
    backgroundColor: "#F2F3F5",
    alignItems: "center",
  },
  filterSelected: {
    backgroundColor: "#2563EB",
  },
  filterText: {
    color: "#374151",
    fontWeight: "600",
    fontSize: 13,
  },
  filterSelectedText: {
    color: "#FFFFFF",
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: "#111827",
    backgroundColor: "#FFFFFF",
  },
  dateContainer: {
    flexDirection: "row",
    gap: 10,
  },
  dateField: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 6,
  },
  validationText: {
    color: "#DC2626",
    fontSize: 12,
    marginTop: 6,
  },
  categoriesContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E9EEFF",
    alignItems: "center",
  },
  categoryButton: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  categorySelected: {
    backgroundColor: "#E9EEFF",
    borderColor: "#526DCE",
  },
  categoryText: {
    color: "#4B5563",
    fontSize: 12,
  },
  categorySelectedText: {
    color: "#304BA8",
    fontWeight: "700",
  },

  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
    // marginTop:20
  },
  clearButton: {
    color: "#2563EB",
    fontSize: 13,
    fontWeight: "600",
  },
  transaction: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  transactionInfo: {
    flex: 1,
    paddingRight: 12,
  },
  description: {
    fontWeight: "600",
    fontSize: 14,
  },
  metadata: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 5,
  },
  amount: {
    fontWeight: "700",
    fontSize: 14,
  },
  income: {
    color: "#059669",
  },
  expense: {
    color: "#DC2626",
  },
  empty: {
    textAlign: "center",
    color: "#6B7280",
    marginTop: 25,
    marginBottom: 25,
  },
  loader: {
    marginTop: 30,
  },
});
