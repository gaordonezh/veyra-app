import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useColorScheme } from "@/src/components/useColorScheme";
import { WalletProvider } from "@/src/contexts/WalletContext";

import "react-native-reanimated";

export { ErrorBoundary } from "expo-router";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <SafeAreaView style={StyleSheet.absoluteFill} edges={["top"]}>
      <WalletProvider>
        <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
          <Stack>
            <Stack.Screen name="wallets/select" options={{ headerShown: false }} />
            <Stack.Screen name="wallets/manage" options={{ title: "Mis billeteras" }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="transaction/new" options={{ title: "Nuevo movimiento" }} />
            <Stack.Screen name="transaction/edit/[id]" options={{ title: "Editar movimiento" }} />
            <Stack.Screen name="receivable/new" options={{ title: "Nueva cuenta por cobrar" }} />
            <Stack.Screen name="receivable/[id]" options={{ title: "Detalle de cuenta por cobrar" }} />
            <Stack.Screen name="receivable/edit/[id]" options={{ title: "Editar cuenta por cobrar" }} />
            <Stack.Screen name="payable/new" options={{ title: "Nueva cuenta por pagar" }} />
            <Stack.Screen name="payable/[id]" options={{ title: "Detalle de cuenta por pagar" }} />
            <Stack.Screen name="payable/edit/[id]" options={{ title: "Editar pago fijo" }} />
          </Stack>
        </ThemeProvider>
      </WalletProvider>
    </SafeAreaView>
  );
}
