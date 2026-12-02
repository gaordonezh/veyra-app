import Button from "@/src/components/Button";
import { Text, View } from "@/src/components/Themed";
import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";

const ProtectedMovement = () => {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Movimiento protegido</Text>

      <Text style={styles.protectedText}>
        Este movimiento pertenece a un pago u obligación. Para mantener correctamente los saldos, debes gestionarlo desde su módulo correspondiente.
      </Text>

      <Button label="Volver" size="large" onPress={() => router.back()} />
    </View>
  );
};

export default ProtectedMovement;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#172554",
    marginBottom: 24,
  },
  protectedText: {
    fontSize: 15,
    lineHeight: 23,
    color: "#64748B",
    marginBottom: 24,
  },
});
