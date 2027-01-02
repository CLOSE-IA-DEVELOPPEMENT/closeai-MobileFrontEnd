import type { Ionicons } from '@expo/vector-icons';
import type { Href } from 'expo-router';

export type MenuItem = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  href: Href;
  active: boolean;
  
  badge?: string;
 
  disabledLabel?: string;
};