<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Config;

/**
 * Envoi du code OTP via l'API officielle WhatsApp Cloud API (Meta).
 *
 * Deux modes (variable WHATSAPP_MODE dans .env) :
 *  - "text"     : message texte simple. Accepté par WhatsApp seulement si le destinataire a écrit
 *                 au numéro dans les dernières 24 h (cas du numéro de test Meta).
 *  - "template" : modèle d'authentification approuvé par Meta (production).
 */
final class WhatsAppService
{
    public function isConfigured(): bool
    {
        if (Config::get('whatsapp.token') === '' || Config::get('whatsapp.phone_number_id') === '') {
            return false;
        }
        return Config::get('whatsapp.mode') === 'text' || Config::get('whatsapp.template') !== '';
    }

    public function sendCode(string $toPhone, string $code): bool
    {
        if (!$this->isConfigured()) {
            error_log('[nFactors] WhatsApp non configuré (WHATSAPP_* dans .env) : envoi ignoré.');
            return false;
        }
        if (!function_exists('curl_init')) {
            error_log('[nFactors] Extension PHP cURL désactivée (activez extension=curl dans php.ini).');
            return false;
        }

        $toPhone = preg_replace('/\\D+/', '', $toPhone) ?? '';
        if (!preg_match('/^[1-9]\\d{7,14}$/', $toPhone)) {
            error_log('[nFactors] Numéro WhatsApp destinataire invalide (format E.164 attendu).');
            return false;
        }

        $url = sprintf(
            'https://graph.facebook.com/%s/%s/messages',
            Config::get('whatsapp.api_version'),
            Config::get('whatsapp.phone_number_id')
        );

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT        => 25,
            CURLOPT_HTTPHEADER     => [
                'Authorization: Bearer ' . Config::get('whatsapp.token'),
                'Content-Type: application/json',
            ],
            CURLOPT_POSTFIELDS     => json_encode($this->buildPayload('+' . $toPhone, $code), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]);
        $response = curl_exec($ch);
        $status   = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error    = curl_error($ch);
        curl_close($ch);

        if ($status >= 200 && $status < 300 && is_string($response) && str_contains($response, '"messages"')) {
            return true;
        }
        // Le corps de la réponse contient le code d'erreur Meta et son explication.
        error_log('[nFactors] Échec envoi WhatsApp (HTTP ' . $status . ') ' . $error . ' ' . substr((string) $response, 0, 400));
        return false;
    }

    private function buildPayload(string $toPhone, string $code): array
    {
        $base = [
            'messaging_product' => 'whatsapp',
            'recipient_type'    => 'individual',
            'to'                => ltrim($toPhone, '+'),
        ];

        if (Config::get('whatsapp.mode') === 'text') {
            $ttl = (int) Config::get('app.otp_ttl_minutes');
            return $base + [
                'type' => 'text',
                'text' => [
                    'preview_url' => false,
                    'body'        => "nFactors : votre code de vérification est {$code}. Il expire dans {$ttl} minutes. Ne le partagez avec personne.",
                ],
            ];
        }

        // Le code doit apparaître deux fois : dans le corps du message et dans le bouton "Copier le code".
        return $base + [
            'type'     => 'template',
            'template' => [
                'name'       => Config::get('whatsapp.template'),
                'language'   => ['code' => Config::get('whatsapp.language')],
                'components' => [
                    ['type' => 'body', 'parameters' => [['type' => 'text', 'text' => $code]]],
                    ['type' => 'button', 'sub_type' => 'url', 'index' => '0', 'parameters' => [['type' => 'text', 'text' => $code]]],
                ],
            ],
        ];
    }
}
