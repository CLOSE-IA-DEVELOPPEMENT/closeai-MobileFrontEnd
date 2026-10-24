import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GoogleSigninButton } from "@react-native-google-signin/google-signin";
import { useLoginViewsModel } from "../viewsModels/useLoginViewsModels";

export function LoginScreen() {
  const { isLoading, handleGoogleLogin } = useLoginViewsModel();

  return (
    <View style={styles.container}>
      <GoogleSigninButton
        size={GoogleSigninButton.Size.Wide}
        color={GoogleSigninButton.Color.Dark}
        onPress={handleGoogleLogin}
        disabled={isLoading}
      />
      {isLoading && <ActivityIndicator style={styles.loader} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  loader: {
    marginTop: 16,
  },
});
