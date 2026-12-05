import { StyleSheet } from "react-native";
import { type CategorySummaryItem } from "../services/dashboard.service";
import { Text, View } from "./Themed";
import { formatMoney } from "../utils/money";

interface CategorySummaryProps {
  items: CategorySummaryItem[];
  emptyMessage: string;
  color: string;
}

const CategorySummary = ({ items, emptyMessage, color }: CategorySummaryProps) => {
  if (items.length === 0) {
    return <Text style={styles.emptyMessage}>{emptyMessage}</Text>;
  }

  return (
    <View style={styles.categoryList}>
      {items.map((item, index) => (
        <View key={item.categoryId ?? `uncategorized-${index}`} style={styles.categoryItem}>
          <View style={styles.categoryHeader}>
            <Text style={styles.categoryName}>{item.categoryName}</Text>

            <Text style={styles.categoryAmount}>{formatMoney(item.amount)}</Text>
          </View>

          <View style={styles.progressBackground}>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${Math.min(item.percentage, 100)}%`,
                  backgroundColor: color,
                },
              ]}
            />
          </View>

          <Text style={styles.percentage}>{item.percentage.toFixed(1)}%</Text>
        </View>
      ))}
    </View>
  );
};

export default CategorySummary;

const styles = StyleSheet.create({
  categoryList: {
    gap: 18,
  },
  categoryItem: {
    gap: 7,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  categoryName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
  },
  categoryAmount: {
    fontSize: 15,
    fontWeight: "600",
  },
  progressBackground: {
    height: 8,
    borderRadius: 10,
    backgroundColor: "#E5E7EB",
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 10,
  },
  percentage: {
    fontSize: 12,
    color: "#757575",
    textAlign: "right",
  },
  emptyMessage: {
    fontSize: 14,
    color: "#757575",
  },
});
