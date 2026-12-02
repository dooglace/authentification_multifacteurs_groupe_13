<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Config;
use App\Core\HttpException;
use App\Models\Otp;

/**
 * Génération, envoi (e-mail + WhatsApp) et vérification des codes OTP.
 * Règles : code à 6 chiffres, stocké haché, valable OTP_TTL_MINUTES, usage unique,
 * OTP_MAX_ATTEMPTS essais maximum.
 */
final class OtpService
{
    public const LOGIN = 'login';
    public const RESET = 'reset_password';

    // Canaux d'envoi : le canal choisi dépend de ce que l'utilisateur a saisi (e-mail ou numéro WhatsApp).
    public const CHANNEL_EMAIL    = 'email';
    public const CHANNEL_WHATSAPP = 'whatsapp';
    public const CHANNEL_BOTH     = 'both';
    private const RESEND_DELAY_SECONDS = 30;

    private Otp $otps;
    private MailService $mail;
    private WhatsAppService $whatsapp;

    public function __construct()
    {
        $this->otps     = new Otp();
        $this->mail     = new MailService();
        $this->whatsapp = new WhatsAppService();
    }

    /** Crée un code et l'envoie par le canal demandé (e-mail, WhatsApp, ou les deux). Retourne l'état de chaque canal. */
    public function issue(array $user, string $purpose, bool $throttle = false, string $channel = self::CHANNEL_BOTH): array
    {
        $userId = (int) $user['id'];

        // $throttle = true pour les demandes de renvoi : on impose un délai entre deux envois.
        $last = $throttle ? $this->otps->lastCreatedAt($userId, $purpose) : null;
        if ($last !== null && time() - strtotime($last) < self::RESEND_DELAY_SECONDS) {
            $wait = self::RESEND_DELAY_SECONDS - (time() - strtotime($last));
            throw new HttpException(429, "Patientez {$wait} seconde(s) avant de demander un nouveau code.");
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $ttl  = (int) Config::get('app.otp_ttl_minutes');

        $this->otps->invalidateActive($userId, $purpose);
        $this->otps->create($userId, $purpose, password_hash($code, PASSWORD_DEFAULT), date('Y-m-d H:i:s', time() + $ttl * 60));

        $reason = $purpose === self::RESET ? 'réinitialiser votre mot de passe' : 'confirmer votre connexion';
        $name   = trim($user['prenom'] . ' ' . $user['nom']);

        $text = "nFactors : votre code de vérification est {$code}. Il vous permet de {$reason} et expire dans {$ttl} minutes. Ne le partagez avec personne.";
        $html = $this->emailHtml($user['prenom'], $code, $reason, $ttl);

        $emailSent = false;
        $waSent    = false;
        if ($channel !== self::CHANNEL_WHATSAPP) {
            $emailSent = $this->mail->send($user['email'], $name, 'Votre code de vérification nFactors', $html, $text);
        }
        if ($channel !== self::CHANNEL_EMAIL) {
            $waSent = $this->whatsapp->sendCode($user['whatsapp'], $code);
        }
        if (!$emailSent && !$waSent) {
            throw new HttpException(502, "Impossible d'envoyer le code de vérification. Réessayez plus tard.");
        }
        
        return ['email' => $emailSent, 'whatsapp' => $waSent];
    }

    /**
     * Vérifie un code. Retourne ['status' => 'ok'|'invalid'|'expired'|'locked', 'remaining' => int].
     */
    public function verify(int $userId, string $purpose, string $code): array
    {
        $row = $this->otps->latestActive($userId, $purpose);
        if ($row === null || strtotime($row['expires_at']) < time()) {
            return ['status' => 'expired', 'remaining' => 0];
        }

        $max = (int) Config::get('app.otp_max_attempts');
        if ((int) $row['attempts'] >= $max) {
            return ['status' => 'locked', 'remaining' => 0];
        }

        if (password_verify($code, $row['code_hash'])) {
            $this->otps->markUsed((int) $row['id']);
            return ['status' => 'ok', 'remaining' => $max];
        }

        $this->otps->incrementAttempts((int) $row['id']);
        $remaining = $max - ((int) $row['attempts'] + 1);
        if ($remaining <= 0) {
            $this->otps->markUsed((int) $row['id']);
            return ['status' => 'locked', 'remaining' => 0];
        }
        return ['status' => 'invalid', 'remaining' => $remaining];
    }

    private function emailHtml(string $prenom, string $code, string $reason, int $ttl): string
    {
        $prenom = htmlspecialchars($prenom, ENT_QUOTES, 'UTF-8');
        return <<<HTML
<div style="font-family:Arial,sans-serif;background:#f4f1f8;padding:24px">
  <div style="max-width:460px;margin:auto;background:#fff;border-radius:12px;overflow:hidden">
    <div style="background:linear-gradient(180deg,#9a05f0,#4b0a6b);color:#fff;padding:20px 24px;font-size:22px;font-weight:bold">nFactors</div>
    <div style="padding:24px;color:#333">
      <p>Bonjour {$prenom},</p>
      <p>Voici votre code pour {$reason} :</p>
      <p style="font-size:34px;letter-spacing:8px;font-weight:bold;color:#6a0dad;text-align:center;margin:24px 0">{$code}</p>
      <p style="font-size:13px;color:#666">Ce code expire dans {$ttl} minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message et ne communiquez ce code à personne.</p>
    </div>
  </div>
</div>
HTML;
    }
}
