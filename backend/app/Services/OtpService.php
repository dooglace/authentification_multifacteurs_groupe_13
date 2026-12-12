<?php

namespace App\Services;

use App\Mail\OtpCodeMail;
use App\Models\OtpCode;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

class OtpService
{
    public function __construct(private readonly WhatsAppService $whatsapp)
    {
    }

    /**
     * Crée un code à 6 chiffres, l'envoie par e-mail ET WhatsApp.
     * @return array{0: OtpCode, 1: array{email: bool, whatsapp: bool}}
     * @throws OtpException si aucun canal n'a pu délivrer le code
     */
    public function issue(User $user, string $purpose): array
    {
        // Un seul code valable à la fois par utilisateur et par usage.
        OtpCode::where('user_id', $user->id)
            ->where('purpose', $purpose)
            ->whereNull('used_at')
            ->update(['used_at' => now()]);

        $code = $this->generate();
        $otp = OtpCode::create([
            'user_id'      => $user->id,
            'purpose'      => $purpose,
            'challenge'    => Str::random(48),
            'code_hash'    => $this->hash($code),
            'attempts'     => 0,
            'expires_at'   => now()->addMinutes($this->ttl()),
            'last_sent_at' => now(),
        ]);

        $channels = $this->deliver($user, $purpose, $code);
        if (! $channels['email'] && ! $channels['whatsapp']) {
            $otp->delete();
            throw new OtpException(
                "Le code n'a pas pu être envoyé (e-mail et WhatsApp indisponibles). Vérifiez la configuration du serveur.",
                503,
                'delivery_failed'
            );
        }

        return [$otp, $channels];
    }

    /**
     * Génère un nouveau code pour une demande existante.
     * @return array{0: OtpCode, 1: array{email: bool, whatsapp: bool}}
     */
    public function resend(string $challenge): array
    {
        $otp = OtpCode::with('user')
            ->where('challenge', $challenge)
            ->whereNull('used_at')
            ->first();

        if (! $otp || $otp->created_at->lt(now()->subMinutes((int) config('nfactors.otp.challenge_minutes')))) {
            throw new OtpException('Cette demande a expiré. Recommencez depuis le début.', 422, 'invalid');
        }

        $wait = (int) config('nfactors.otp.resend_seconds') - (now()->timestamp - $otp->last_sent_at->timestamp);
        if ($wait > 0) {
            throw new OtpException("Patientez {$wait} s avant de demander un nouveau code.", 429, 'too_soon');
        }

        $code = $this->generate();
        $otp->update([
            'code_hash'    => $this->hash($code),
            'attempts'     => 0,
            'expires_at'   => now()->addMinutes($this->ttl()),
            'last_sent_at' => now(),
        ]);

        $channels = $this->deliver($otp->user, $otp->purpose, $code);
        if (! $channels['email'] && ! $channels['whatsapp']) {
            throw new OtpException("Le code n'a pas pu être envoyé. Réessayez dans un instant.", 503, 'delivery_failed');
        }

        return [$otp, $channels];
    }

    /**
     * Vérifie le code. En cas de succès, il est consommé (usage unique).
     * @throws OtpException
     */
    public function verify(string $challenge, string $code, string $purpose): OtpCode
    {
        $otp = OtpCode::with('user')
            ->where('challenge', $challenge)
            ->where('purpose', $purpose)
            ->whereNull('used_at')
            ->first();

        if (! $otp) {
            throw new OtpException('Code invalide ou expiré. Recommencez depuis le début.', 422, 'invalid');
        }
        if ($otp->expires_at->isPast()) {
            throw new OtpException('Ce code a expiré. Demandez-en un nouveau.', 422, 'expired', $otp);
        }
        $max = (int) config('nfactors.otp.max_attempts');
        if ($otp->attempts >= $max) {
            throw new OtpException('Trop de tentatives. Demandez un nouveau code.', 429, 'too_many', $otp);
        }

        if (! hash_equals($otp->code_hash, $this->hash($code))) {
            $otp->increment('attempts');
            $left = max(0, $max - $otp->attempts);
            throw new OtpException(
                $left > 0 ? "Code incorrect. Il vous reste {$left} essai(s)." : 'Code incorrect. Demandez un nouveau code.',
                422,
                'wrong',
                $otp
            );
        }

        $otp->update(['used_at' => now()]);
        return $otp;
    }

    public function ttl(): int
    {
        return (int) config('nfactors.otp.ttl_minutes');
    }

    private function deliver(User $user, string $purpose, string $code): array
    {
        return [
            'email'    => $this->sendMail($user, $purpose, $code),
            'whatsapp' => $this->whatsapp->sendCode($user->whatsapp, $code, $this->ttl()),
        ];
    }

    private function sendMail(User $user, string $purpose, string $code): bool
    {
        // SMTP sans identifiant : on n'essaie même pas.
        if (config('mail.default') === 'smtp' && ! config('mail.mailers.smtp.username')) {
            Log::info('[nFactors] E-mail non configuré (MAIL_USERNAME vide) : envoi ignoré.');
            return false;
        }

        try {
            Mail::to($user->email)->send(
                new OtpCodeMail($user->prenom, $code, $this->ttl(), $purpose === OtpCode::RESET)
            );
            return true;
        } catch (Throwable $e) {
            Log::error('[nFactors] Échec envoi e-mail : ' . $e->getMessage());
            return false;
        }
    }

    private function generate(): string
    {
        return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    }

    private function hash(string $code): string
    {
        return hash_hmac('sha256', $code, (string) config('app.key'));
    }
}
