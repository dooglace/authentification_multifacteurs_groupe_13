<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OtpCode extends Model
{
    public const LOGIN = 'login';
    public const RESET = 'reset_password';

    protected $fillable = [
        'user_id', 'purpose', 'challenge', 'code_hash', 'attempts',
        'expires_at', 'last_sent_at', 'used_at',
    ];

    protected function casts(): array
    {
        return [
            'expires_at'   => 'datetime',
            'last_sent_at' => 'datetime',
            'used_at'      => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
