# Reminder App - Server

Backend API pour l'application Reminder App utilisant Node.js, Express, MongoDB et Passport.js pour l'authentification Google OAuth.

## 📋 Table des matières

- [Prérequis](#prérequis)
- [Installation](#installation)
- [Configuration](#configuration)
- [Démarrage](#démarrage)
- [Structure du projet](#structure-du-projet)
- [API Endpoints](#api-endpoints)
- [Technologies utilisées](#technologies-utilisées)

## 🔧 Prérequis

- Node.js (version 14 ou supérieure)
- MongoDB (local ou MongoDB Atlas)
- Compte Google Cloud Platform avec OAuth 2.0 configuré

## 📦 Installation

1. Naviguez vers le dossier server :
```bash
cd server
```

2. Installez les dépendances :
```bash
npm install
```

## ⚙️ Configuration

Créez un fichier `.env` à la racine du dossier `server` avec les variables suivantes :

```env
# Port du serveur
PORT=5000

# URL du frontend
FRONTEND_URL=http://localhost:5173

# MongoDB
MONGODB_URI=mongodb://localhost:27017/reminder-app
# Ou pour MongoDB Atlas :
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/reminder-app

# Session secret (générez une chaîne aléatoire sécurisée)
SESSION_SECRET=votre_secret_session_tres_securise

# Google OAuth 2.0
GOOGLE_CLIENT_ID=votre_google_client_id
GOOGLE_CLIENT_SECRET=votre_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/auth/google/callback
```

### Configuration Google OAuth 2.0

1. Allez sur [Google Cloud Console](https://console.cloud.google.com/)
2. Créez un nouveau projet ou sélectionnez un projet existant
3. Activez l'API Google Calendar
4. Créez des identifiants OAuth 2.0 :
   - Type : Application Web
   - URI de redirection autorisés : `http://localhost:5000/auth/google/callback`
   - Scopes : `profile`, `email`, `https://www.googleapis.com/auth/calendar`
5. Copiez le Client ID et le Client Secret dans votre fichier `.env`

## 🚀 Démarrage

### Mode développement (avec rechargement automatique)
```bash
npm run dev
```

### Mode production
```bash
npm start
```

Le serveur démarre sur `http://localhost:5000` par défaut.

## 📁 Structure du projet

```
server/
├── config/
│   └── passport.js          # Configuration Passport.js pour Google OAuth
├── models/
│   └── User.js              # Modèle Mongoose pour les utilisateurs
├── index.js                 # Point d'entrée principal du serveur
├── package.json             # Dépendances et scripts
└── .env                     # Variables d'environnement (à créer)
```

## 🔌 API Endpoints

### Authentification

#### `GET /auth/google`
Initie le processus d'authentification Google OAuth 2.0.

#### `GET /auth/google/callback`
Callback après l'authentification Google. Redirige vers le frontend avec `?login=success` ou `?error=auth_failed`.

#### `GET /auth/user`
Récupère les informations de l'utilisateur connecté.

**Réponse (200 OK)** :
```json
{
  "id": "user_id",
  "googleId": "google_user_id",
  "email": "user@example.com",
  "name": "Nom Utilisateur",
  "picture": "https://...",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "lastLogin": "2024-01-01T00:00:00.000Z"
}
```

**Réponse (401 Unauthorized)** :
```json
{
  "error": "Non authentifié"
}
```

#### `POST /auth/logout`
Déconnecte l'utilisateur et détruit la session.

**Réponse (200 OK)** :
```json
{
  "message": "Déconnecté avec succès"
}
```

### Routes publiques

#### `GET /`
Route de test pour vérifier que l'API fonctionne.

**Réponse** :
```json
{
  "message": "API Reminder App",
  "authenticated": false,
  "user": null
}
```

## 🛠️ Technologies utilisées

- **Express.js** : Framework web pour Node.js
- **MongoDB** : Base de données NoSQL
- **Mongoose** : ODM pour MongoDB
- **Passport.js** : Middleware d'authentification
- **Passport Google OAuth 2.0** : Stratégie d'authentification Google
- **Express Session** : Gestion des sessions
- **CORS** : Gestion des requêtes cross-origin
- **dotenv** : Gestion des variables d'environnement
- **Axios** : Client HTTP (pour futures intégrations)

## 🔒 Sécurité

- Les sessions utilisent des cookies `httpOnly` pour prévenir les attaques XSS
- Les tokens d'accès Google sont stockés de manière sécurisée dans la base de données
- Les routes protégées nécessitent une authentification via le middleware `requireAuth`
- En production, configurez `cookie.secure: true` pour HTTPS

## 📝 Notes

- Le serveur utilise des sessions Express pour maintenir l'état d'authentification
- Les tokens Google OAuth sont stockés pour permettre l'accès à l'API Google Calendar
- Le modèle User inclut des méthodes pour mettre à jour le dernier login

## 🐛 Dépannage

### Erreur de connexion MongoDB
- Vérifiez que MongoDB est démarré localement ou que l'URI MongoDB Atlas est correcte
- Vérifiez les credentials dans `.env`

### Erreur d'authentification Google
- Vérifiez que les identifiants OAuth sont corrects dans `.env`
- Vérifiez que l'URI de callback correspond à celui configuré dans Google Cloud Console
- Assurez-vous que l'API Google Calendar est activée

### Erreur CORS
- Vérifiez que `FRONTEND_URL` dans `.env` correspond à l'URL de votre frontend
- Assurez-vous que les credentials sont activés (`credentials: true`)

## 📄 Licence

ISC

## 👤 Auteur

304_frst

