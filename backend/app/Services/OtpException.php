<?php

namespace App\Services;

use App\Models\OtpCode;
use RuntimeException;

/** Erreur de vérification d'un code OTP, avec le statut HTTP à renvoyer. */
class OtpException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly int $status = 422,
        public readonly string $reason = 'invalid',
        public readonly ?OtpCode $otp = null,
    ) {
        parent::__construct($message);
    }
}
