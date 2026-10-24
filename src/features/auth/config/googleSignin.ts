import { GoogleSignin } from "@react-native-google-signin/google-signin";

// Le webClientId vient de la console Google Cloud (client OAuth de type "Application Web").
// Il doit être défini dans le fichier .env à la racine du projet.
GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  offlineAccess: false,
});
