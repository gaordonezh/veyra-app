import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import { getWallets } from "@/src/services/wallet.service";
import { useWallet } from "@/src/contexts/WalletContext";
import type { Wallet } from "@/src/types";
import Button from "@/src/components/Button";
import { Text, View } from "@/src/components/Themed";

export default function WalletSelectionScreen() {
  const router = useRouter();
  const { selectWallet } = useWallet();

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWallets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await getWallets();
      setWallets(result);
    } catch {
      setError("No se pudieron cargar las billeteras.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadWallets();
    }, [loadWallets]),
  );

  function handleSelect(wallet: Wallet) {
    selectWallet(wallet);
    router.replace("/(tabs)");
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>VEYRA</Text>
        <Text style={styles.title}>Selecciona una billetera</Text>
        <Text style={styles.subtitle}>Elige dónde quieres administrar tu dinero.</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : wallets.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Aún no tienes billeteras</Text>
          <Text style={styles.subtitle}>Crea tu primera billetera para comenzar.</Text>
        </View>
      ) : (
        <FlatList
          data={wallets}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable style={styles.wallet} onPress={() => handleSelect(item)}>
              <View style={styles.walletIcon}>
                <Text style={styles.walletIconText}>$</Text>
              </View>

              <View transparent style={styles.walletInfo}>
                <Text style={styles.walletName}>{item.name}</Text>
                {!!item.description && <Text style={styles.walletDescription}>{item.description}</Text>}
              </View>

              <Text style={styles.arrow}>›</Text>
            </Pressable>
          )}
        />
      )}

      <Button label="Administrar billeteras" size="large" color="success" onPress={() => router.push("/wallets/manage")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor: "#F5F7F8",
    padding: 24,
    justifyContent: "center",
  },
  header: {
    marginBottom: 32,
  },
  logo: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 4,
    color: "#159A78",
    marginBottom: 28,
  },
  title: {
    fontSize: 27,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 14,
    color: "#71817C",
    marginTop: 8,
    lineHeight: 21,
  },
  list: {
    gap: 12,
  },
  wallet: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    borderColor: "#E5EBE8",
  },
  walletIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: "#E3F3ED",
    justifyContent: "center",
    alignItems: "center",
  },
  walletIconText: {
    color: "#159A78",
    fontSize: 23,
    fontWeight: "700",
  },
  walletInfo: {
    flex: 1,
  },
  walletName: {
    color: "#172B27",
    fontSize: 16,
    fontWeight: "600",
  },
  walletDescription: {
    color: "#71817C",
    fontSize: 12,
    marginTop: 4,
  },
  arrow: {
    color: "#159A78",
    fontSize: 28,
  },
  empty: {
    paddingVertical: 32,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#172B27",
  },
  error: {
    color: "#C0392B",
    textAlign: "center",
  },
  manageButton: {
    backgroundColor: "#159A78",
    padding: 17,
    borderRadius: 13,
    alignItems: "center",
    marginTop: 24,
  },
  manageButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
