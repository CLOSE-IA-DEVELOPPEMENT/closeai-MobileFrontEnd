import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import { useState } from "react";
import { Alert } from "react-native";
import "../config/googleSignin";
import { useAuth } from "../context/AuthContext";

export function useLoginViewsModel() {
  const { signIn } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleLogin = async () => {
    if (isLoading) return;
    setIsLoading(true);

    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();

      // L'utilisateur a fermé la fenêtre Google : rien à faire.
      if (!isSuccessResponse(response)) return;

      const { user } = response.data;
      signIn({
        id: user.id,
        name: user.name,
        email: user.email,
        photo: user.photo,
      });

      Alert.alert(
        "Connexion réussie",
        `Bienvenue ${user.name ?? user.email} !`,
      );
    } catch (error) {
      if (isErrorWithCode(error)) {
        console.warn('Google sign-in error:', error);
        if (error.code === statusCodes.IN_PROGRESS) return;

        if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          Alert.alert(
            "Erreur",
            "Google Play Services est indisponible ou obsolète sur cet appareil.",
          );
          return;
        }
      }

      Alert.alert("Erreur", "La connexion avec Google a échoué. Réessayez.");
    } finally {
      setIsLoading(false);
    }
  };

  return { isLoading, handleGoogleLogin };
}
