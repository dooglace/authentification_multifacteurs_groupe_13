<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Envoi du code via l'API officielle WhatsApp Cloud (Meta).
 *  - mode "template" : modèle AUTHENTICATION approuvé (production)
 *  - mode "text"     : message libre, accepté seulement dans la fenêtre de 24 h (numéro de test Meta)
 */
class WhatsAppService
{
    public function isConfigured(): bool
    {
        $c = config('nfactors.whatsapp');
        if ($c['token'] === '' || $c['phone_number_id'] === '') {
            return false;
        }
        return $c['mode'] === 'text' || $c['template'] !== '';
    }

    public function sendCode(string $phone, string $code, int $ttlMinutes): bool
    {
        if (! $this->isConfigured()) {
            Log::info('[nFactors] WhatsApp non configuré : envoi ignoré.');
            return false;
        }

        $to = preg_replace('/\D+/', '', $phone) ?? '';
        $c  = config('nfactors.whatsapp');
        $url = sprintf('https://graph.facebook.com/%s/%s/messages', $c['api_version'], $c['phone_number_id']);

        try {
            $response = Http::withToken($c['token'])
                ->acceptJson()
                ->timeout(20)
                ->post($url, $this->payload($to, $code, $ttlMinutes));
        } catch (Throwable $e) {
            Log::error('[nFactors] WhatsApp injoignable : ' . $e->getMessage());
            return false;
        }

        if ($response->successful() && isset($response->json()['messages'])) {
            return true;
        }

        Log::error('[nFactors] Échec WhatsApp (HTTP ' . $response->status() . ') : ' . mb_substr($response->body(), 0, 500));
        return false;
    }

    private function payload(string $to, string $code, int $ttl): array
    {
        $c = config('nfactors.whatsapp');
        $base = [
            'messaging_product' => 'whatsapp',
            'recipient_type'    => 'individual',
            'to'                => $to,
        ];

        if ($c['mode'] === 'text') {
            return $base + [
                'type' => 'text',
                'text' => [
                    'preview_url' => false,
                    'body' => "nFactors : votre code de vérification est {$code}. Il expire dans {$ttl} minutes. Ne le partagez avec personne.",
                ],
            ];
        }

        // Le code figure dans le corps du message et dans le bouton « Copier le code ».
        return $base + [
            'type'     => 'template',
            'template' => [
                'name'       => $c['template'],
                'language'   => ['code' => $c['language']],
                'components' => [
                    ['type' => 'body', 'parameters' => [['type' => 'text', 'text' => $code]]],
                    ['type' => 'button', 'sub_type' => 'url', 'index' => '0',
                        'parameters' => [['type' => 'text', 'text' => $code]]],
                ],
            ],
        ];
    }
}
