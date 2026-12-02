<?php
declare(strict_types=1);

// Paramètres généraux de l'application.
return [
    'env'              => $_ENV['APP_ENV'] ?? 'production',
    'timezone'         => $_ENV['APP_TIMEZONE'] ?? 'Africa/Porto-Novo',
    'frontend_url'     => $_ENV['FRONTEND_URL'] ?? 'http://localhost:5173',
    'otp_ttl_minutes'  => (int) ($_ENV['OTP_TTL_MINUTES'] ?? 5),
    'otp_max_attempts' => (int) ($_ENV['OTP_MAX_ATTEMPTS'] ?? 5),
    'max_login_failures' => 5,    // échecs de mot de passe tolérés...
    'lockout_minutes'    => 15,   // ...pendant cette durée, avant blocage temporaire
];
