<?php

// Réglages propres à nFactors, lus depuis le fichier .env.
return [
    'otp' => [
        'ttl_minutes'    => (int) env('OTP_TTL_MINUTES', 5),
        'max_attempts'   => (int) env('OTP_MAX_ATTEMPTS', 5),
        'resend_seconds' => (int) env('OTP_RESEND_SECONDS', 30),
        // Durée pendant laquelle on peut encore demander un nouveau code pour une même connexion.
        'challenge_minutes' => 30,
    ],

    'lockout' => [
        'max_failures' => (int) env('LOGIN_MAX_FAILURES', 5),
        'minutes'      => (int) env('LOGIN_LOCKOUT_MINUTES', 15),
    ],

    'token_hours' => (int) env('TOKEN_HOURS', 12),

    'whatsapp' => [
        'mode'            => env('WHATSAPP_MODE', 'template'), // template | text
        'token'           => env('WHATSAPP_TOKEN', ''),
        'phone_number_id' => env('WHATSAPP_PHONE_NUMBER_ID', ''),
        'template'        => env('WHATSAPP_TEMPLATE', 'nfactors_otp'),
        'language'        => env('WHATSAPP_TEMPLATE_LANG', 'fr'),
        'api_version'     => env('WHATSAPP_API_VERSION', 'v21.0'),
    ],
];
