import { useAuth } from '@/features/auth';
import { Link, Redirect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
export default function Home() {
  const { user, signOut } = useAuth();
  if (!user) return <Redirect href="/login" />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bonjour {user.name ?? user.email}</Text>
      <Pressable onPress={signOut} style={styles.button}>
        <Text style={styles.buttonText}>Se déconnecter</Text>
      </Pressable>
      <Link href="/dev-documents">Tester les documents</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  title: { fontSize: 20, fontWeight: '600' },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    backgroundColor: '#208AEF',
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '500' },
});