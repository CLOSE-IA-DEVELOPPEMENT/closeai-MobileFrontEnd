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

// Lien de la visionneuse « Scene Viewer » de Google (réalité augmentée via ARCore).
// Android le confie à l'application Google. React Native ne sait pas ouvrir la forme « intent:// ».
// Sans ARCore, la visionneuse affiche simplement l'objet en 3D.
export function sceneViewerUrl(url: string, title: string): string {
  return `https://arvr.google.com/scene-viewer/1.0?file=${encodeURIComponent(url)}&mode=ar_preferred&title=${encodeURIComponent(title)}`;
}
