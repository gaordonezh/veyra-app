import { Text, View } from "@/src/components/Themed";
import { StyleSheet } from "react-native";

type ListType = Array<{ label: string; value: string }>;

interface CardProps {
  helper?: string;
  title?: string;
  list: ListType;
}

const Card = ({ helper, title, list }: CardProps) => {
  const grouped = list.reduce((result, item, index) => {
    const groupIndex = Math.floor(index / 2);

    if (!result[groupIndex]) {
      result[groupIndex] = [];
    }

    result[groupIndex].push(item);

    return result;
  }, [] as Array<ListType>);

  return (
    <View style={styles.balanceCard}>
      {helper ? <Text style={styles.balanceLabel}>{helper}</Text> : null}
      {title ? <Text style={styles.balance}>{title}</Text> : null}

      {helper || title ? <View style={styles.balanceDivider} /> : null}

      {grouped.map((arr, iOne) => (
        <View key={iOne + 1} transparent style={[styles.balanceDetails, { marginTop: iOne === 0 ? 0 : 8 }]}>
          {arr.map((item, iTwo) => (
            <View transparent key={iTwo + 1}>
              <Text style={styles.balanceDetailLabel}>{item.label}</Text>
              <Text style={styles.balanceDetailValue}>{item.value}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
};

export default Card;

const styles = StyleSheet.create({
  balanceCard: {
    backgroundColor: "#1E293B",
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  balanceLabel: {
    color: "#CBD5E1",
    fontSize: 14,
  },
  balance: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "700",
  },
  balanceDivider: {
    height: 1,
    backgroundColor: "#475569",
    marginVertical: 12,
  },
  balanceDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  balanceDetailLabel: {
    color: "#CBD5E1",
    fontSize: 12,
  },
  balanceDetailValue: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});
