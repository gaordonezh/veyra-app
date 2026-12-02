import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, FlatList, StyleSheet } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import { createWallet, deleteWallet, getWallets, updateWallet } from "@/src/services/wallet.service";
import type { Wallet } from "@/src/types";
import Button from "@/src/components/Button";
import Input from "@/src/components/Input";
import { Text, View } from "@/src/components/Themed";

export default function ManageWalletsScreen() {
  const router = useRouter();

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadWallets = useCallback(async () => {
    try {
      setLoading(true);
      setWallets(await getWallets());
    } catch {
      Alert.alert("Error", "No se pudieron cargar las billeteras.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadWallets();
    }, [loadWallets]),
  );

  function resetForm() {
    setName("");
    setDescription("");
    setEditingId(null);
  }

  function handleEdit(wallet: Wallet) {
    setEditingId(wallet.id);
    setName(wallet.name);
    setDescription(wallet.description ?? "");
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert("Atención", "Escribe el nombre de la billetera.");
      return;
    }

    try {
      setSaving(true);

      if (editingId !== null) {
        await updateWallet(editingId, { name, description });
      } else {
        await createWallet({ name, description });
      }

      resetForm();
      await loadWallets();
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(wallet: Wallet) {
    Alert.alert("Eliminar billetera", `¿Quieres eliminar "${wallet.name}"? Esta acción no se puede deshacer.`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteWallet(wallet.id);
            await loadWallets();

            if (editingId === wallet.id) {
              resetForm();
            }
          } catch {
            Alert.alert("No se puede eliminar", "Esta billetera tiene información asociada. Elimina o resuelve primero sus registros.");
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.formTitle}>{editingId !== null ? "Editar billetera" : "Nueva billetera"}</Text>

        <Input label="Nombre" placeholder="Nombre de la billetera" value={name} onChangeText={setName} maxLength={50} />

        <Input label="Descripción" placeholder="Descripción (opcional)" value={description} onChangeText={setDescription} maxLength={120} />

        <Button
          size="large"
          label={saving ? "Guardando..." : editingId !== null ? "Guardar cambios" : "Crear billetera"}
          onPress={handleSave}
          disabled={saving}
          style={{ marginTop: 24 }}
        />

        {editingId !== null && (
          <Button size="large" label="Cancelar edición" variant="outlined" color="error" onPress={resetForm} style={{ marginTop: 24 }} />
        )}
      </View>

      <Text style={styles.sectionTitle}>Mis billeteras</Text>

      {loading ? (
        <ActivityIndicator size="large" />
      ) : (
        <FlatList
          data={wallets}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>Todavía no tienes billeteras.</Text>}
          renderItem={({ item }) => (
            <View style={styles.wallet}>
              <View transparent style={styles.walletInfo}>
                <Text style={styles.walletName}>{item.name}</Text>
                {!!item.description && <Text style={styles.walletDescription}>{item.description}</Text>}
              </View>

              <Button label="Editar" size="small" variant="text" color="primary" onPress={() => handleEdit(item)} />
              <Button label="Eliminar" size="small" variant="text" color="error" onPress={() => handleDelete(item)} />
            </View>
          )}
        />
      )}

      <Button label="Volver" variant="text" color="success" onPress={() => router.back()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor: "#F5F7F8",
    padding: 20,
  },
  form: {
    // backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#757575",
    padding: 18,
    borderRadius: 15,
  },
  formTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#172B27",
    marginBottom: 4,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#172B27",
    marginTop: 25,
    marginBottom: 12,
  },
  list: {
    gap: 10,
    paddingBottom: 15,
  },
  wallet: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  walletInfo: {
    flex: 1,
  },
  walletName: {
    color: "#172B27",
    fontWeight: "600",
    fontSize: 15,
  },
  walletDescription: {
    color: "#71817C",
    fontSize: 12,
    marginTop: 4,
  },
  empty: {
    color: "#71817C",
    textAlign: "center",
    padding: 20,
  },
});
