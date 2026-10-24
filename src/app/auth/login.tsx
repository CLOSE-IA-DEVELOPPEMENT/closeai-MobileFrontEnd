import { Redirect } from "expo-router";
import { LoginScreen, useAuth } from "../../features/auth";

export default function LoginRoute() {
  const { user } = useAuth();
  if (user) return <Redirect href="/home" />;
  return <LoginScreen />;
}
