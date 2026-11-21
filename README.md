# Close IA : application mobile

Application mobile (Expo / React Native) de chat IA fondé sur le RAG : espaces documentaires, import de PDF et d'images, suivi du statut de traitement.
Projet combiné Architecture Web avancée et Développement mobile, Institut Saint Jean Ingénieur.

## Démarrage

```bash
npm install
cp .env.example .env      # puis renseigner EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
npx expo start
```

Les modules natifs (Google Sign-In, sélecteur de documents, caméra, SecureStore) imposent un development build EAS : Expo Go ne suffit pas.
Sans `EXPO_PUBLIC_API_URL`, les services renvoient des données simulées.

## Architecture : MVVM par fonctionnalité

```
src/
├── app/                      Routes Expo Router (très fines : elles affichent un écran)
│   ├── (auth)/login.tsx
│   └── (main)/               Groupe protégé (vérification de session dans _layout.tsx)
│       ├── home.tsx
│       └── spaces/[id]/      index.tsx (détail) et import.tsx
├── features/
│   └── <auth | spaces | documents>/
│       ├── models/           Model : types et erreurs métier
│       ├── services/         Model : accès aux données (API, SecureStore, sélecteur de fichiers)
│       ├── viewmodels/       ViewModel : état et logique de l'écran (hooks useXxxViewModel)
│       ├── views/
│       │   ├── screens/      View : écrans
│       │   └── components/   View : composants propres à la fonctionnalité
│       ├── config/ utils/    Règles et fonctions utilitaires
│       └── index.ts          API publique de la fonctionnalité
├── shared/ui/                Composants visuels réutilisables
├── themes/                   Couleurs, espacements, typographie
└── i18n/                     Textes en français
```

Règles de dépendance :

- Une View appelle uniquement son ViewModel et ses composants. Elle ne touche jamais un service.
- Un ViewModel appelle les services et renvoie à la View un état prêt à afficher.
- Un service ne connaît ni les vues ni les ViewModels.
- Une fonctionnalité n'en utilise une autre que par son `index.ts` (exemple : `spaces` lit les compteurs de documents via `@/features/documents`).

## Fichiers à ne pas toucher à deux

`package.json`, `app.json`, `eas.json`, et les blocs de textes des autres dans `src/i18n/fr.ts`.
