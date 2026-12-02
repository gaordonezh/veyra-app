import { Fragment, useCallback, useState } from "react";
import { Alert, FlatList, StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";

import { useWallet } from "@/src/contexts/WalletContext";
import { CategoryData, createCategory, deleteCategory, getCategories, updateCategory } from "@/src/services/category.service";
import type { Category } from "@/src/types";
import HeaderTitle from "@/src/components/HeaderTitle";
import Button from "@/src/components/Button";
import Input from "@/src/components/Input";
import PreviousLoading from "@/src/components/PreviousLoading";
import { Text, View } from "@/src/components/Themed";

export default function CategoriesScreen() {
  const { activeWallet } = useWallet();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [formFields, setFormFields] = useState<null | (CategoryData & { id: number })>(null);

  const loadCategories = useCallback(async () => {
    if (!activeWallet) return;

    try {
      setLoading(true);
      const result = await getCategories(activeWallet.id);
      setCategories(result);
    } catch {
      Alert.alert("Error", "No se pudieron cargar las categorías.");
    } finally {
      setLoading(false);
    }
  }, [activeWallet]);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [loadCategories]),
  );

  async function handleSave() {
    if (!activeWallet || !formFields) return;

    const { id, name, type } = formFields;

    if (!name.trim()) {
      Alert.alert("Atención", "Escribe un nombre para la categoría.");
      return;
    }

    try {
      setSaving(true);

      const body = { name, type };

      if (id) await updateCategory(activeWallet.id, id, body);
      else await createCategory(activeWallet.id, body);

      setFormFields(null);
      await loadCategories();
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "No se pudo guardar la categoría.");
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(category: Category) {
    Alert.alert(
      "Eliminar categoría",
      `¿Deseas eliminar "${category.name}"? Los movimientos asociados conservarán sus datos, pero quedarán sin categoría.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            if (!activeWallet) return;
            try {
              setSaving(true);
              await deleteCategory(activeWallet.id, category.id);
              await loadCategories();
            } catch {
              Alert.alert("Error", "No se pudo eliminar la categoría.");
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  }

  const handleFormOpen = (record?: Category) => {
    setFormFields({
      id: record?.id ?? 0,
      name: record?.name ?? "",
      type: record?.type ?? "expense",
    });
  };

  if (!activeWallet || loading) return <PreviousLoading />;

  return (
    <Fragment>
      <View style={styles.container}>
        <View style={styles.header}>
          <HeaderTitle helper={activeWallet.name} title="Categorías" />

          {formFields ? (
            <Button variant="outlined" color="error" label="Cancelar" onPress={() => setFormFields(null)} />
          ) : (
            <Button label="+ Nuevo" onPress={() => handleFormOpen()} />
          )}
        </View>

        {formFields ? (
          <View style={styles.form}>
            <Text style={styles.formTitle}>{formFields.id ? "Editar" : "Nueva"} categoría</Text>
            <Input
              label="Nombre"
              placeholder="Ej.: Efectivo"
              value={formFields.name}
              onChangeText={(name) => setFormFields({ ...formFields, name })}
              maxLength={50}
            />

            <View style={styles.typeSelector}>
              <Button
                fullWidth
                label="Ingreso"
                color="success"
                variant={formFields.type === "income" ? "contained" : "outlined"}
                onPress={() => setFormFields({ ...formFields, type: "income" })}
              />
              <Button
                fullWidth
                label="Gasto"
                color="error"
                variant={formFields.type === "expense" ? "contained" : "outlined"}
                onPress={() => setFormFields({ ...formFields, type: "expense" })}
              />
            </View>

            <Button
              size="large"
              label={saving ? "Guardando..." : formFields.id ? "Guardar cambios" : "Crear categoría"}
              onPress={handleSave}
              disabled={saving}
            />
          </View>
        ) : null}

        <FlatList
          data={categories}
          renderItem={({ item }) => (
            <View key={item.id} style={[styles.category, item.type === "expense" ? styles.expenseSelected : styles.incomeSelected]}>
              <Text style={styles.categoryName}>{item.name}</Text>

              <Button label="Editar" size="small" variant="text" color="primary" onPress={() => handleFormOpen(item)} />
              <Button label="Eliminar" size="small" variant="text" color="error" onPress={() => handleDelete(item)} />
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No hay categorías registradas</Text>}
        />
      </View>
    </Fragment>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor: "#F5F7F8",
  },
  header: {
    padding: 20,
    paddingBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  form: {
    // backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#757575",
    margin: 16,
    padding: 16,
    borderRadius: 14,
    gap: 12,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#172B27",
  },

  typeSelector: {
    flexDirection: "row",
    gap: 10,
  },

  incomeSelected: {
    borderColor: "#159A78",
    backgroundColor: "#159A7820",
  },
  expenseSelected: {
    borderColor: "#D95D5D",
    backgroundColor: "#D95D5D20",
  },
  category: {
    borderWidth: 1,
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 10,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  categoryName: {
    flex: 1,
    fontSize: 15,
    // color: "#172B27",
    fontWeight: "500",
  },
  empty: {
    // color: "#71817C",
    marginHorizontal: 20,
    marginBottom: 10,
  },
});
