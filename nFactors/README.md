# nFactors : plateforme d'authentification multi-facteurs

Frontend **React 18** (Vite) + backend **PHP 8** (API JSON) + base **MySQL**.

**Fonctionnalités**
- Inscription (nom, prénom, WhatsApp, e-mail, mot de passe)
- Connexion en 2 étapes : mot de passe, puis **code OTP à 6 chiffres** envoyé par **e-mail ou WhatsApp**
- Mot de passe oublié (même code OTP)
- Page d'accueil (salutation, historique, déconnexion)
- **Historique des connexions** : date, heure, adresse IP, appareil, résultat

## 1. Prérequis

| Outil | Version | Vérification |
|---|---|---|
| Node.js | 18 ou plus | `node -v` |
| PHP | 8.1 ou plus (avec `pdo_mysql`, `curl`, `mbstring`, `openssl`) | `php -v` |
| Composer | 2.x | `composer -V` |
| MySQL / MariaDB | via **XAMPP** | démarrer MySQL dans le panneau XAMPP |
| Git | | `git --version` |

> Le projet n'a **pas** besoin d'être dans `htdocs`. XAMPP ne sert qu'à MySQL et phpMyAdmin.
> `php -v` ne marche pas ? Ajoutez `C:\xampp\php` à la variable d'environnement PATH.

## 2. Installation (une seule fois)

```bash
git clone <url-du-depot>
cd nFactors

# Dépendances du frontend et du backend
cd frontend/react && npm install && cd ../..
cd backend && composer install && cd ..

# Configuration du backend
cd backend
copy .env.example .env        # Linux / Mac : cp .env.example .env
cd ..
```

**Base de données** (MySQL démarré dans XAMPP) :
- La base dédiée à ce projet s’appelle `nfactorss` afin de ne pas toucher à une éventuelle base `nfactors` déjà utilisée par un autre projet.
- phpMyAdmin (`http://localhost/phpmyadmin`) > onglet **Importer** > choisir `backend/database/nfactorss.sql` > Exécuter.
- ou en ligne de commande : `mysql -u root < backend/database/nfactorss.sql`

Si votre MySQL a un mot de passe ou un autre port, modifiez `DB_*` dans `backend/.env`.

## 3. Lancer le projet

**Option simple (un seul terminal)**, à la racine :
```bash
npm run dev
```
Les dépendances sont incluses dans l'archive. Si vous les supprimez ou si npm signale un paquet manquant, lancez `npm install` à la racine puis `npm install` dans `frontend/react`.

**Option manuelle (deux terminaux)** :
```bash
# Terminal 1
cd backend
php -S 127.0.0.1:8000 -t public

# Terminal 2
cd frontend/react
npm run dev
```

Ouvrir **http://localhost:5173**.

## 4. Recevoir les codes OTP

### Mode développement
Avec `APP_ENV=local`, les erreurs détaillées du backend sont visibles dans le terminal PHP. Les codes OTP ne sont pas automatiquement simulés : configurez au moins un canal réel (e-mail SMTP ou WhatsApp Cloud API) pour recevoir le code.

### E-mail (Gmail)
1. Activer la validation en 2 étapes sur le compte Google.
2. Créer un « mot de passe d'application » : https://myaccount.google.com/apppasswords
3. Renseigner dans `backend/.env` : `MAIL_USER` (adresse Gmail) et `MAIL_PASS` (le mot de passe d'application de 16 caractères, pas le mot de passe Gmail).

### WhatsApp (Meta Cloud API)

Le projet utilise directement l'API officielle WhatsApp Cloud de Meta (pas Twilio).

1. Dans Meta for Developers, configurez une application WhatsApp et un numéro WhatsApp Business.
2. Récupérez un jeton d'accès disposant de la permission `whatsapp_business_messaging` et le `Phone Number ID`.
3. Créez et faites approuver un modèle de catégorie **AUTHENTICATION** avec un bouton OTP « Copy code ». Le nom et la langue doivent correspondre à `WHATSAPP_TEMPLATE` et `WHATSAPP_TEMPLATE_LANG`.
4. Dans `backend/.env`, renseignez `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE`, `WHATSAPP_TEMPLATE_LANG` et gardez `WHATSAPP_MODE=template`.
5. Les numéros sont transmis à Meta au format international E.164, sans le signe `+` dans la requête API.

Le mode `text` n'est pas utilisé par défaut : les messages texte libres sont soumis à la fenêtre de service client de 24 heures. Les modèles approuvés sont nécessaires pour initier une conversation. Un envoi ne peut fonctionner que si le numéro est valide, possède un compte WhatsApp actif et peut recevoir les messages de ce compte professionnel. Meta peut aussi refuser un destinataire, un modèle ou un compte en fonction de ses règles, de ses limites et de ses autorisations.
Pour la production, passer `APP_ENV=production` et utiliser un jeton Meta permanent (System User) plutôt qu'un jeton de test temporaire.

## 5. Structure du projet

```
nFactors/
├── backend/                    ← API PHP
│   ├── public/index.php        Point d'entrée UNIQUE (seul dossier exposé)
│   ├── routes/api.php          Liste des URL de l'API
│   ├── config/                 Réglages (app, database, mail, whatsapp), lus depuis .env
│   ├── src/
│   │   ├── Controllers/        Reçoivent la requête, orchestrent, répondent (AuthController, HistoryController)
│   │   ├── Models/             Requêtes SQL (User, Otp, LoginHistory)
│   │   ├── Services/           Logique métier : OtpService, MailService, WhatsAppService
│   │   ├── Middleware/         Code exécuté avant un contrôleur (AuthMiddleware)
│   │   ├── Validation/         Règles de validation des formulaires
│   │   └── Core/               Outils de base : Router, Request, Response, Session, Database, Config
│   ├── database/nfactorss.sql   Schéma de la base
│   ├── storage/logs/           Logs locaux (otp.log), ignorés par Git
│   ├── .env.example            Modèle de configuration (versionné)
│   └── .env                    Votre configuration (JAMAIS sur GitHub)
├── frontend/react/             ← Application React 18
│   └── src/
│       ├── pages/              Un fichier par écran (Login, Register, VerifyOtp, ForgotPassword, ResetPassword, Home, History)
│       ├── components/         Éléments réutilisables (AuthLayout, PanelLayout, Field, OtpInput, RouteGuards)
│       ├── context/            État global : utilisateur connecté (AuthContext)
│       ├── services/api.js     Tous les appels vers le backend
│       ├── utils/              Fonctions utilitaires (dates, appareil)
│       ├── assets/             Logos
│       └── styles.css          Styles de toute l'application
├── docs/                       Logo et maquette d'origine
└── package.json                Script `npm run dev` pour tout lancer
```

## 6. Comment fonctionne la connexion

```
Login (e-mail + mot de passe) ──► mot de passe correct ? ──► code OTP créé (haché en base),
                                                              envoyé par e-mail ET WhatsApp
Page de vérification (code)   ──► code correct ? ──► session ouverte ──► accueil
```
Tant que le code n'est pas validé, **aucune page protégée n'est accessible**, même en connaissant l'URL : le serveur vérifie la session à chaque requête.

### API

| Méthode | URL | Rôle |
|---|---|---|
| POST | `/api/auth/register` | Créer un compte |
| POST | `/api/auth/login` | Étape 1 : mot de passe, déclenche l'envoi du code |
| GET | `/api/auth/pending` | Infos (masquées) affichées sur la page de vérification |
| POST | `/api/auth/verify-otp` | Étape 2 : valider le code |
| POST | `/api/auth/resend-otp` | Renvoyer le code (30 s minimum entre deux) |
| POST | `/api/auth/forgot-password` | Demander un code de réinitialisation |
| POST | `/api/auth/reset-password` | Code + nouveau mot de passe |
| GET | `/api/auth/me` | Utilisateur connecté |
| POST | `/api/auth/logout` | Déconnexion |
| GET | `/api/history` | Historique (connecté uniquement) |

### Sécurité en place
- Mots de passe et codes OTP **hachés** (`password_hash`), jamais stockés en clair
- Requêtes SQL **préparées** (PDO) contre l'injection SQL
- Code OTP : 6 chiffres, 5 min, usage unique, 5 essais maximum
- Blocage temporaire du compte après 5 mots de passe faux (15 min)
- Message identique que l'e-mail existe ou non (connexion et mot de passe oublié)
- Session par cookie `HttpOnly`, identifiant régénéré à chaque étape
- L'adresse IP enregistrée est `REMOTE_ADDR` (non falsifiable). En local, elle vaut `127.0.0.1`.

## 7. Travailler à plusieurs avec GitHub

**Premier envoi (une seule personne) :**
```bash
git init
git add .
git commit -m "Initialisation du projet nFactors"
git branch -M main
git remote add origin https://github.com/COMPTE/nFactors.git
git push -u origin main
```
Avant de pousser, `git status` ne doit **jamais** afficher `node_modules`, `vendor` ni `.env`. Ensuite, ajouter les camarades dans *Settings > Collaborators*.

**Règles d'équipe :**
1. Ne pas travailler sur `main` : `git checkout -b feature/nom-de-la-fonctionnalite`
2. Commits petits et clairs, puis `git push -u origin feature/...`
3. Ouvrir une **Pull Request** sur GitHub, relue par un camarade avant fusion.
4. Avant de commencer : `git checkout main && git pull`
5. Nouvelle bibliothèque : `npm install nom` (ou `composer require nom`), puis commiter `package.json` + `package-lock.json` (ou `composer.json` + `composer.lock`). Les autres font `git pull` puis `npm install` / `composer install`.
6. Un collègue modifie la base ? Il ajoute un fichier SQL dans `backend/database/` et prévient l'équipe.
7. **Premier commit après `composer install`** : commitez le fichier `backend/composer.lock` généré.

## 8. Problèmes fréquents

| Symptôme | Cause / solution |
|---|---|
| « Impossible de joindre le serveur » | Le backend PHP n'est pas lancé (terminal 1). |
| `Access denied for user 'root'` | Mauvais `DB_USER` / `DB_PASS` dans `backend/.env`. |
| `Unknown database 'nfactorss'` | `nfactorss.sql` n'a pas été importé. |
| `could not find driver` | Activer `extension=pdo_mysql` dans `php.ini` (XAMPP : `C:\xampp\php\php.ini`). |
| « Dépendances manquantes » | Lancer `composer install` dans `backend/`. |
| Aucun e-mail / WhatsApp reçu | Vérifier les identifiants SMTP ou Meta dans `backend/.env`, l’approbation du modèle WhatsApp et le message d’erreur du terminal PHP. |
| Port 8000 ou 5173 déjà utilisé | Fermer l'autre programme, ou changer le port (et le proxy dans `frontend/react/vite.config.js`). |
| Erreur de session après changement de config | Vider les cookies du site, relancer PHP. |
