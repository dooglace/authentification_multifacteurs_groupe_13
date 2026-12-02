<?php
declare(strict_types=1);

// Envoi des codes par WhatsApp (WhatsApp Cloud API de Meta).
return [
    // "text" : message texte simple (mode test, valable 24 h après un message de l'utilisateur)
    // "template" : modèle d'authentification approuvé par Meta (production)
    'mode'            => $_ENV['WHATSAPP_MODE'] ?? 'template',
    'token'           => $_ENV['WHATSAPP_TOKEN'] ?? '',
    'phone_number_id' => $_ENV['WHATSAPP_PHONE_NUMBER_ID'] ?? '',
    'template'        => $_ENV['WHATSAPP_TEMPLATE'] ?? 'nfactors_otp',
    'language'        => $_ENV['WHATSAPP_TEMPLATE_LANG'] ?? 'fr',
    'api_version'     => $_ENV['WHATSAPP_API_VERSION'] ?? 'v27.0',
];
