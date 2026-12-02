# Backend nFactors (PHP)

Voir le `README.md` à la racine pour l'installation complète.

```bash
composer install
copy .env.example .env      # puis adapter les valeurs
php -S 127.0.0.1:8000 -t public
```

Ajouter une route : déclarer l'URL dans `routes/api.php`, créer la méthode dans un contrôleur (`src/Controllers`),
mettre le SQL dans un modèle (`src/Models`) et la logique réutilisable dans un service (`src/Services`).
