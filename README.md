# Reminder App - Web Version

Application web complète de gestion de rappels avec authentification Google OAuth, construite avec Vue 3 (frontend) et Node.js/Express (backend).

## 📋 Table des matières

- [Aperçu](#aperçu)
- [Structure du projet](#structure-du-projet)
- [Installation](#installation)
- [Démarrage](#démarrage)
- [Fonctionnalités](#fonctionnalités)
- [Technologies](#technologies)
- [Documentation](#documentation)

## 🎯 Aperçu

Reminder App est une application web moderne permettant de gérer :
- Documents administratifs
- Abonnements
- Cartes de crédit
- Rappels et notifications

L'application utilise l'authentification Google OAuth 2.0 pour sécuriser l'accès et intègre l'API Google Calendar pour la gestion des événements.

## 📁 Structure du projet

```
Reminder-App-Web-Version/
├── app/                    # Frontend (Vue 3 + Vite)
│   ├── src/
│   │   ├── components/    # Composants Vue
│   │   ├── App.vue
│   │   └── main.js
│   └── package.json
├── server/                 # Backend (Node.js + Express)
│   ├── config/            # Configuration Passport
│   ├── models/           # Modèles Mongoose
│   ├── index.js          # Point d'entrée serveur
│   └── package.json
└── README.md             # Ce fichier
```

## 🚀 Installation

### Prérequis

- Node.js (version 14 ou supérieure)
- MongoDB (local ou MongoDB Atlas)
- Compte Google Cloud Platform avec OAuth 2.0 configuré

### Étapes d'installation

1. **Cloner le repository** (si applicable) :
```bash
git clone <repository-url>
cd Reminder-App-Web-Version
```

2. **Installer les dépendances du serveur** :
```bash
cd server
npm install
```

3. **Installer les dépendances de l'application** :
```bash
cd ../app
npm install
```

4. **Configurer les variables d'environnement** :

Créez un fichier `.env` dans le dossier `server/` :
```env
PORT=5000
FRONTEND_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/reminder-app
SESSION_SECRET=votre_secret_session
GOOGLE_CLIENT_ID=votre_client_id
GOOGLE_CLIENT_SECRET=votre_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/auth/google/callback
```

## 🏃 Démarrage

### Démarrage en développement

1. **Démarrer le serveur backend** :
```bash
cd server
npm run dev
```

Le serveur démarre sur `http://localhost:5000`

2. **Démarrer l'application frontend** (dans un nouveau terminal) :
```bash
cd app
npm run dev
```

L'application sera accessible sur `http://localhost:5173`

### Démarrage en production

1. **Build de l'application** :
```bash
cd app
npm run build
```

2. **Démarrer le serveur** :
```bash
cd server
npm start
```

## ✨ Fonctionnalités

### Frontend
- ✅ Authentification Google OAuth 2.0
- ✅ Dashboard avec sidebar responsive
- ✅ Navigation entre différentes sections
- ✅ Gestion des documents administratifs
- ✅ Gestion des abonnements
- ✅ Gestion des cartes de crédit
- ✅ Interface responsive (mobile, tablette, desktop)
- ✅ Mode sombre automatique
- ✅ Design moderne avec PrimeVue

### Backend
- ✅ API REST avec Express.js
- ✅ Authentification sécurisée avec Passport.js
- ✅ Sessions utilisateur
- ✅ Intégration MongoDB
- ✅ Support Google Calendar API
- ✅ Gestion des tokens OAuth

## 🛠️ Technologies

### Frontend
- **Vue 3** - Framework JavaScript
- **Vite** - Build tool
- **PrimeVue** - Bibliothèque de composants UI
- **PrimeIcons** - Icônes

### Backend
- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web
- **MongoDB** - Base de données
- **Mongoose** - ODM MongoDB
- **Passport.js** - Authentification
- **Express Session** - Gestion des sessions

## 📚 Documentation

Pour plus de détails, consultez les README spécifiques :

- [Documentation du serveur](./server/README.md)
- [Documentation de l'application](./app/README.md)

## 🔒 Sécurité

- Authentification OAuth 2.0 sécurisée
- Sessions avec cookies httpOnly
- Protection CSRF
- Validation des données côté serveur

## 📝 Notes

- Assurez-vous que MongoDB est en cours d'exécution avant de démarrer le serveur
- Configurez correctement les identifiants Google OAuth dans le fichier `.env`
- En production, utilisez HTTPS et configurez `cookie.secure: true`

## 🐛 Dépannage

### Le serveur ne démarre pas
- Vérifiez que MongoDB est démarré
- Vérifiez les variables d'environnement dans `.env`
- Vérifiez que le port 5000 n'est pas déjà utilisé

### L'application ne se connecte pas au serveur
- Vérifiez que le serveur backend est en cours d'exécution
- Vérifiez l'URL de l'API dans les composants
- Vérifiez les paramètres CORS

### Erreurs d'authentification Google
- Vérifiez les identifiants OAuth dans `.env`
- Vérifiez que l'URI de callback correspond à celui configuré dans Google Cloud Console
- Assurez-vous que l'API Google Calendar est activée

## 📄 Licence

ISC

## 👤 Auteur

304_frst