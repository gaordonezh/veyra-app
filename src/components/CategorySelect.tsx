import Button from "@/src/components/Button";
import { Text, View } from "@/src/components/Themed";
import { Category } from "../types";
import { StyleSheet } from "react-native";
import { inputStyles } from "@/src/components/Input";

interface CategorySelectProps {
  data: Array<Category>;
  value: number | null;
  setValue: (value: number) => void;
}

const CategorySelect = ({ data, setValue, value }: CategorySelectProps) => {
  return (
    <View transparent>
      <Text style={inputStyles.label}>Categoría</Text>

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
  helper: {
    color: "#6B7280",
    lineHeight: 20,
  },
  categoriesContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
  },
});
