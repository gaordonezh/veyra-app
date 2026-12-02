import { Text, View } from "@/src/components/Themed";
import { StyleSheet } from "react-native";

interface HeaderTitleProps {
  helper: string;
  title: string;
}

const HeaderTitle = ({ helper, title }: HeaderTitleProps) => {
  return (
    <View transparent>
      <Text style={styles.helper}>{helper}</Text>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
};

export default HeaderTitle;

const styles = StyleSheet.create({
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  helper: {
    fontSize: 12,
    color: "#6B7280",
  },
});
