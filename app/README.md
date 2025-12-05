# Reminder App - Frontend

Application web frontend pour Reminder App construite avec Vue 3, Vite et PrimeVue.

## 📋 Table des matières

- [Prérequis](#prérequis)
- [Installation](#installation)
- [Démarrage](#démarrage)
- [Structure du projet](#structure-du-projet)
- [Fonctionnalités](#fonctionnalités)
- [Technologies utilisées](#technologies-utilisées)
- [Configuration](#configuration)

## 🔧 Prérequis

- Node.js (version 14 ou supérieure)
- npm ou yarn
- Serveur backend en cours d'exécution (voir [server/README.md](../server/README.md))

## 📦 Installation

1. Naviguez vers le dossier app :
```bash
cd app
```

2. Installez les dépendances :
```bash
npm install
```

## 🚀 Démarrage

### Mode développement
```bash
npm run dev
```

L'application sera accessible sur `http://localhost:5173` (ou un autre port si 5173 est occupé).

### Build pour production
```bash
npm run build
```

Les fichiers de production seront générés dans le dossier `dist/`.

### Prévisualisation du build de production
```bash
npm run preview
```

## 📁 Structure du projet

```
app/
├── public/
│   └── vite.svg              # Assets publics
├── src/
│   ├── assets/
│   │   └── vue.svg           # Assets Vue
│   ├── components/
│   │   ├── auth.vue          # Page de connexion
│   │   ├── dashboard.vue     # Dashboard principal avec sidebar
│   │   ├── Accueil.vue       # Page d'accueil
│   │   ├── Administratifs.vue # Gestion des documents administratifs
│   │   ├── Abonnements.vue   # Gestion des abonnements
│   │   ├── CarteDeCredits.vue # Gestion des cartes de crédit
│   │   ├── Settings.vue      # Paramètres
│   │   └── Pricing.vue       # Tarifs
│   ├── App.vue               # Composant racine
│   ├── main.js               # Point d'entrée de l'application
│   └── style.css             # Styles globaux
├── index.html                # Template HTML
├── vite.config.js            # Configuration Vite
└── package.json              # Dépendances et scripts
```

## ✨ Fonctionnalités

### Authentification
- Connexion avec Google OAuth 2.0
- Gestion des sessions utilisateur
- Déconnexion sécurisée

### Dashboard
- **Sidebar responsive** :
  - Navigation avec icônes
  - Mode replié/déplié
  - Menu utilisateur avec dropdown
  - Support du mode sombre
- **Sections principales** :
  - **Accueil** : Page d'accueil du tableau de bord
  - **Administratifs** : Gestion des documents administratifs avec bouton d'ajout
  - **Abonnements** : Gestion des abonnements avec bouton d'ajout
  - **Carte de crédits** : Gestion des cartes de crédit avec bouton d'ajout
  - **Paramètres** : Configuration de l'application
  - **Tarifs** : Informations sur les tarifs

### Design Responsive
- Interface adaptative pour mobile, tablette et desktop
- Sidebar collapsible sur mobile
- Barres d'en-tête adaptatives
- Boutons optimisés pour mobile (icônes uniquement en mode responsive)

## 🛠️ Technologies utilisées

- **Vue 3** : Framework JavaScript progressif
  - Composition API avec `<script setup>`
  - Réactivité avec `ref` et `computed`
- **Vite** : Build tool et serveur de développement rapide
- **PrimeVue** : Bibliothèque de composants UI
  - Thème Aura
  - Composants : Avatar, Button, Message
- **PrimeIcons** : Bibliothèque d'icônes

## ⚙️ Configuration

### URL de l'API

Par défaut, l'application se connecte à `http://localhost:5000`. Pour modifier l'URL de l'API, éditez la constante `API_URL` dans les composants :

```javascript
const API_URL = 'http://localhost:5000'
```

### Variables d'environnement

Pour la production, vous pouvez créer un fichier `.env` :

```env
VITE_API_URL=http://localhost:5000
```

Puis utilisez `import.meta.env.VITE_API_URL` dans votre code.

## 🎨 Thème et styles

- **Thème** : PrimeVue Aura (clair et sombre)
- **Mode sombre** : Détection automatique via `prefers-color-scheme`
- **Responsive breakpoint** : 768px

## 📱 Responsive Design

### Desktop (> 768px)
- Sidebar fixe de 280px de largeur
- Mode replié à 60px avec icônes uniquement
- Barres d'en-tête de 72px de hauteur

### Mobile (≤ 768px)
- Sidebar en overlay avec bouton hamburger
- Barres d'en-tête de 60px de hauteur
- Textes et boutons réduits
- Boutons d'action en icônes uniquement (carrés)

## 🔌 Intégration avec le backend

L'application communique avec le backend via les endpoints suivants :

- `GET /auth/user` : Récupération des informations utilisateur
- `POST /auth/logout` : Déconnexion
- `GET /auth/google` : Initiation de l'authentification Google

## 🚧 Développement

### Ajouter un nouveau composant

1. Créez un nouveau fichier `.vue` dans `src/components/`
2. Importez-le dans `dashboard.vue`
3. Ajoutez une entrée de navigation dans la sidebar
4. Ajoutez le rendu conditionnel dans la section de contenu

### Styles

- Utilisez `<style scoped>` pour les styles de composants
- Les styles globaux sont dans `src/style.css`
- Support du mode sombre via `@media (prefers-color-scheme: dark)`

## 📝 Scripts disponibles

- `npm run dev` : Démarre le serveur de développement
- `npm run build` : Compile l'application pour la production
- `npm run preview` : Prévisualise le build de production

## 🐛 Dépannage

### L'application ne se connecte pas au backend
- Vérifiez que le serveur backend est en cours d'exécution
- Vérifiez l'URL de l'API dans les composants
- Vérifiez les paramètres CORS du serveur

### Erreurs d'authentification
- Vérifiez que les cookies sont activés dans le navigateur
- Vérifiez que `credentials: 'include'` est présent dans les requêtes fetch
- Vérifiez la configuration CORS du serveur

### Problèmes de style
- Vérifiez que PrimeVue est correctement configuré dans `main.js`
- Vérifiez que les styles CSS sont bien importés
- Videz le cache du navigateur

## 📄 Licence

ISC

## 👤 Auteur

304_frst
