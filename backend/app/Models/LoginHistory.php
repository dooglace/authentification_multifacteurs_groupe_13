<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Http\Request;

class LoginHistory extends Model
{
    public const SUCCESS         = 'success';
    public const PASSWORD_FAILED = 'password_failed';
    public const OTP_FAILED      = 'otp_failed';
    public const PASSWORD_RESET  = 'password_reset';

    protected $fillable = ['user_id', 'ip_address', 'user_agent', 'status'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Enregistre une tentative avec l'adresse IP et l'appareil de la requête. */
    public static function record(User $user, Request $request, string $status): self
    {
        return self::create([
            'user_id'    => $user->id,
            'ip_address' => (string) $request->ip(),
            'user_agent' => mb_substr((string) $request->userAgent(), 0, 255),
            'status'     => $status,
        ]);
    }
}
