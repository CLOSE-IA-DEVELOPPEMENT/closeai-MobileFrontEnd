// Objets 3D proposés en réalité augmentée (fichiers GLB publics de Khronos, hébergés sur GitHub).
const BASE = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models';

export type Model3D = {
  key: 'camera' | 'helmet' | 'robot' | 'avocado' | 'duck';
  url: string;
  icon: 'camera-outline' | 'shield-half-outline' | 'hardware-chip-outline' | 'nutrition-outline' | 'water-outline';
};

export const MODELS_3D: Model3D[] = [
  { key: 'camera', url: `${BASE}/AntiqueCamera/glTF-Binary/AntiqueCamera.glb`, icon: 'camera-outline' },
  { key: 'helmet', url: `${BASE}/DamagedHelmet/glTF-Binary/DamagedHelmet.glb`, icon: 'shield-half-outline' },
  { key: 'robot', url: `${BASE}/BrainStem/glTF-Binary/BrainStem.glb`, icon: 'hardware-chip-outline' },
  { key: 'avocado', url: `${BASE}/Avocado/glTF-Binary/Avocado.glb`, icon: 'nutrition-outline' },
  { key: 'duck', url: `${BASE}/Duck/glTF-Binary/Duck.glb`, icon: 'water-outline' },
];

// Lien qui ouvre la visionneuse « Scene Viewer » de Google (réalité augmentée via ARCore).
// Sans ARCore, la visionneuse affiche simplement l'objet en 3D.
export function sceneViewerIntent(url: string, title: string): string {
  const query = `file=${encodeURIComponent(url)}&mode=ar_preferred&title=${encodeURIComponent(title)}`;
  const fallback = encodeURIComponent(`https://arvr.google.com/scene-viewer/1.0?${query}`);
  return (
    `intent://arvr.google.com/scene-viewer/1.0?${query}#Intent;scheme=https;` +
    `package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;` +
    `S.browser_fallback_url=${fallback};end;`
  );
}
