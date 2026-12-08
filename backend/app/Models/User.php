<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $fillable = ['nom', 'prenom', 'whatsapp', 'email', 'password'];

    protected $hidden = ['password', 'failed_attempts', 'locked_until'];

    protected function casts(): array
    {
        return [
            'password'     => 'hashed',
            'locked_until' => 'datetime',
        ];
    }

    public function otpCodes(): HasMany
    {
        return $this->hasMany(OtpCode::class);
    }

    public function loginHistories(): HasMany
    {
        return $this->hasMany(LoginHistory::class);
    }

    public function isLocked(): bool
    {
        return $this->locked_until !== null && $this->locked_until->isFuture();
    }

    /** ex : jo***@gmail.com */
    public function maskedEmail(): string
    {
        [$local, $domain] = array_pad(explode('@', $this->email, 2), 2, '');
        return mb_substr($local, 0, 2) . '***@' . $domain;
    }

    /** ex : +229 ••••••12 */
    public function maskedWhatsapp(): string
    {
        $n = $this->whatsapp;
        return mb_substr($n, 0, 4) . ' ••••••' . mb_substr($n, -2);
    }

    /** Données exposées au frontend (jamais de mot de passe). */
    public function toPublic(): array
    {
        return [
            'id'       => $this->id,
            'nom'      => $this->nom,
            'prenom'   => $this->prenom,
            'email'    => $this->email,
            'whatsapp' => $this->whatsapp,
        ];
    }
}
