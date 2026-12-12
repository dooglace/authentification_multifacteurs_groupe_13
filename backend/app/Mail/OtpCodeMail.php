<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class OtpCodeMail extends Mailable
{
    public function __construct(
        public string $prenom,
        public string $code,
        public int $ttlMinutes,
        public bool $isReset = false,
    ) {
    }

    public function envelope(): Envelope
    {
        // Si MAIL_FROM_ADDRESS est vide, on expédie depuis le compte SMTP lui-même.
        $from = config('mail.from.address') ?: config('mail.mailers.smtp.username');

        return new Envelope(
            from: new Address((string) $from, (string) (config('mail.from.name') ?: 'nFactors')),
            subject: $this->isReset
                ? 'nFactors : code de réinitialisation du mot de passe'
                : 'nFactors : votre code de vérification',
        );
    }

    public function content(): Content
    {
        return new Content(view: 'emails.otp');
    }
}
