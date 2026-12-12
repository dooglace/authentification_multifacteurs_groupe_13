# nFactors : authentification multi-facteurs

Plateforme de connexion sécurisée en deux étapes : **mot de passe**, puis **code à 6 chiffres** envoyé par **e-mail et WhatsApp**. Elle garde aussi l'**historique des connexions** (date, heure, adresse IP, appareil, résultat).

| Partie | Technologie |
|---|---|
| Frontend | React 18 + Vite |
| Backend | PHP 8.2+ avec Laravel 12 (API REST) |
| Base de données | MySQL / MariaDB (via XAMPP) |
| Jetons de session | Laravel Sanctum |

---

## 1. Installer le projet (nouvel équipier, Windows)

### Prérequis, à installer une seule fois
- **XAMPP** (PHP 8.2 ou plus + MySQL) : https://www.apachefriends.org
- **Composer 2** : https://getcomposer.org/download
- **Node.js 18 ou plus** (version LTS) : https://nodejs.org
- Ajouter `C:\xampp\php` à la variable d'environnement **PATH**, puis ouvrir un nouveau terminal. Vérifier avec `php -v`.
- Dans `C:\xampp\php\php.ini`, retirer le `;` devant ces lignes : `extension=zip`, `pdo_mysql`, `curl`, `mbstring`, `openssl`, `fileinfo`.

> Des messages `Unable to load dynamic library 'pdo_firebird'` peuvent s'afficher : ils sont sans gravité. Pour les supprimer, mettre un `;` devant `extension=pdo_firebird` dans `php.ini`.

### Étapes
1. Démarrer **MySQL** dans le panneau XAMPP.
2. Cloner le dépôt :
   ```
   git clone https://github.com/COMPTE/nFactors.git
   cd nFactors
   ```
3. Double-cliquer sur **`setup.bat`**. Il installe les dépendances, crée `backend\.env`, crée la base `nfactors` et ses tables.
4. Configurer l'envoi des codes (section 2).
5. Double-cliquer sur **`start.bat`**, puis ouvrir **http://localhost:5173**.

Pour relancer le projet plus tard : seulement `start.bat`, avec MySQL démarré.

> Si l'adresse `localhost:5173` ouvre un autre projet, des serveurs d'un projet précédent tournent encore. Fermez leurs terminaux. Vous pouvez aussi lister les programmes qui utilisent les ports avec `netstat -ano | findstr :5173` et `:8000`.

---

## 2. Configurer l'envoi des codes

### E-mail (Gmail)
1. Activer la validation en 2 étapes sur le compte Google.
2. Créer un « mot de passe d'application » : https://myaccount.google.com/apppasswords
3. Dans `backend\.env`, renseigner **sans espaces ni guillemets** :
   ```
   MAIL_USERNAME=votreadresse@gmail.com
   MAIL_PASSWORD=abcdefghijklmnop
   MAIL_FROM_ADDRESS=votreadresse@gmail.com
   ```
   `MAIL_PASSWORD` est le code de 16 lettres, écrit **sans les espaces** que Google affiche.
4. Fermer et relancer `start.bat` : l'API ne relit le `.env` qu'au démarrage.

### WhatsApp (code)
Renseigner `WHATSAPP_TOKEN` et `WHATSAPP_PHONE_NUMBER_ID` (fournis par Meta for Developers, produit WhatsApp, page *API Setup*). Pour un premier test : `WHATSAPP_MODE=text`. Le numéro de test Meta n'écrit qu'aux numéros ajoutés dans *API Setup*, et le token de test expire après 24 h. Si WhatsApp n'est pas configuré, l'e-mail suffit : le code est envoyé sur les canaux disponibles. Le détail des erreurs se lit dans `backend\storage\logs\laravel.log`.

---

## 3. Comment ça fonctionne

```
Inscription ──► compte créé (mot de passe haché)

Connexion  ──► e-mail + mot de passe corrects ?
                    │ oui
                    ▼
        code à 6 chiffres créé (haché en base), envoyé par e-mail ET WhatsApp
                    │
                    ▼
   page « Vérification » ──► code correct ? ──► jeton de session ──► accueil
```

- Tant que le code n'est pas validé, **aucune page protégée n'est accessible** : le serveur vérifie le jeton à chaque requête.
- Le code dure **5 minutes**, ne sert **qu'une fois**, et permet **5 essais**. Le bouton « Renvoyer » attend 30 secondes.
- Après **5 mots de passe faux**, le compte est bloqué **15 minutes**.
- L'e-mail et le mot de passe oublié donnent la **même réponse** que le compte existe ou non.
- Chaque tentative (réussie ou ratée) est inscrite dans l'**historique** avec l'adresse IP et l'appareil. En local, l'IP vaut `127.0.0.1`.

### Fonctionnement technique
Le navigateur appelle `http://localhost:5173/api/...`. Vite transmet ces appels à Laravel sur `http://127.0.0.1:8000`, ce qui évite tout problème de CORS en développement.

---

## 4. Structure du projet

```
nFactors/
├── backend/                         API Laravel
│   ├── app/Http/Controllers/        AuthController, HistoryController
│   ├── app/Models/                  User, OtpCode, LoginHistory
│   ├── app/Services/                OtpService (codes), WhatsAppService
│   ├── app/Mail/OtpCodeMail.php     E-mail du code
│   ├── config/nfactors.php          Réglages : durée du code, essais, blocage
│   ├── database/migrations/         Création des tables
│   ├── resources/views/emails/      Modèle HTML de l'e-mail
│   ├── routes/api.php               Liste des URL de l'API
│   └── .env.example                 Modèle de configuration (versionné)
├── frontend/                        Application React
│   └── src/
│       ├── pages/                   Login, Register, VerifyOtp, ForgotPassword, ResetPassword, Home, History
│       ├── components/              AuthShell, Field, OtpInput, PhoneField, AppLayout, Guards
│       ├── api.js                   Tous les appels vers l'API
│       ├── auth.jsx                 Utilisateur connecté (contexte)
│       └── styles.css               Style de toute l'application
├── setup.bat                        Installation (à faire une fois)
├── start.bat                        Lancement (API + site)
└── package.json                     Script `npm run dev`
```

### API
| Méthode | URL | Rôle |
|---|---|---|
| POST | `/api/auth/register` | Créer un compte |
| POST | `/api/auth/login` | Mot de passe, puis envoi du code |
| POST | `/api/auth/verify-otp` | Valider le code, reçoit le jeton |
| POST | `/api/auth/resend-otp` | Renvoyer le code |
| POST | `/api/auth/forgot-password` | Demander un code de réinitialisation |
| POST | `/api/auth/reset-password` | Code + nouveau mot de passe |
| GET | `/api/auth/me` | Utilisateur connecté |
| POST | `/api/auth/logout` | Déconnexion |
| GET | `/api/history` | Historique des connexions |

---



## 5. Problèmes fréquents

| Symptôme | Cause / solution |
|---|---|
| « Impossible de joindre le serveur » | L'API n'est pas lancée : `start.bat` |
| `localhost:5173` montre un autre projet | Un ancien serveur occupe le port. Le fermer (voir section 1) |
| Aucun code reçu | Vérifier `MAIL_*` dans `backend\.env`, relancer `start.bat`, lire `backend\storage\logs\laravel.log` |
| « Le code n'a pas pu être envoyé » | Ni l'e-mail ni WhatsApp n'est configuré correctement |
| `Failed to parse dotenv file` | Un espace dans une valeur de `.env`. Retirer les espaces ou mettre la valeur entre guillemets |
| `SQLSTATE[HY000] [2002]` | MySQL n'est pas démarré dans XAMPP, ou mauvais `DB_PORT` |
| `Unknown database 'nfactors'` | Relancer `setup.bat`, ou créer la base dans phpMyAdmin |
| `Table ... doesn't exist` | Dans `backend` : `php artisan migrate` |
| `Table ... already exists` | Dans `backend` : `php artisan migrate:fresh` (efface les données de test) |
| `could not find driver` | Activer `extension=pdo_mysql` dans `php.ini` |
| Erreur zip pendant `composer install` | Activer `extension=zip` dans `php.ini` |
