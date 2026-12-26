// expo-clipboard est un module natif : absent d'un APK construit avant son ajout.
// Chargement différé et protégé, pour que l'application ne plante pas à l'ouverture.
type ClipboardModule = { setStringAsync: (text: string) => Promise<boolean | void> };

function load(): ClipboardModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-clipboard') as ClipboardModule;
  } catch {
    return null;
  }
}

// Renvoie false si la copie est impossible (module natif absent de cette version de l'application).
export async function copyToClipboard(text: string): Promise<boolean> {
  const module = load();
  if (!module) return false;
  try {
    await module.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}
