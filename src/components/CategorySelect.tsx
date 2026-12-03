import Button from "@/src/components/Button";
import { Text, View } from "@/src/components/Themed";
import { Category } from "../types";
import { StyleSheet } from "react-native";
import { inputStyles } from "@/src/components/Input";
import { useRouter } from "expo-router";

interface CategorySelectProps {
  data: Array<Category>;
  value: number | null;
  setValue: (value: number) => void;
}

const CategorySelect = ({ data, setValue, value }: CategorySelectProps) => {
  const router = useRouter();

  return (
    <View transparent style={styles.top}>
      <View style={styles.header}>
        <Text style={[inputStyles.label, styles.inputLabel]}>Categoría</Text>
        <Button label="+ Agregar" onPress={() => router.push("/categories/manage")} size="small" variant="text" />
      </View>

      {data.length === 0 ? (
        <Text style={styles.helper}>No tienes categorías de este tipo. Puedes crear una desde la pestaña Categorías.</Text>
      ) : (
        <View transparent style={styles.categoriesContainer}>
          {data.map((category) => (
            <Button
              key={category.id}
              variant={value === category.id ? "contained" : "outlined"}
              color="success"
              onPress={() => setValue(category.id)}
              label={category.name}
              size="small"
            />
          ))}
        </View>
      )}
    </View>
  );
};

export default CategorySelect;

const styles = StyleSheet.create({
  top: {
    marginTop: 20,
  },
  helper: {
    color: "#6B7280",
    lineHeight: 20,
  },
  inputLabel: {
    marginBottom: 0,
    marginTop: 0,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  categoriesContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
  },
});
