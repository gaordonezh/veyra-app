import { Text, View } from "@/src/components/Themed";
import { StyleSheet } from "react-native";

interface CardListProps {
  items: Array<{ label: string; value: string }>;
}

const CardList = ({ items }: CardListProps) => {
  return (
    <View transparent style={styles.monthCards}>
      {items.map((item, index) => {
        const isIncome = item.value.includes("+");
        return (
          <View key={index + 1} style={styles.monthCard}>
            <Text style={styles.cardLabel}>{item.label}</Text>
            <Text style={[styles.cardAmount, isIncome ? styles.income : styles.expense]}>{item.value}</Text>
          </View>
        );
      })}
    </View>
  );
};

export default CardList;

const styles = StyleSheet.create({
  monthCards: {
    flexDirection: "row",
    gap: 8,
  },
  monthCard: {
    flex: 1,
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 12,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: "300",
    color: "#ffffff",
  },
  cardAmount: {
    fontSize: 14,
    fontWeight: "700",
    marginTop: 8,
  },
  income: {
    color: "#059669",
  },
  expense: {
    color: "#DC2626",
  },
});
