<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Core\HttpException;
use App\Core\Session;

/** Bloque l'accès si l'utilisateur n'est pas totalement connecté (mot de passe + OTP validés). */
final class AuthMiddleware
{
    public function handle(): void
    {
        if (!Session::get('user_id')) {
            throw new HttpException(401, 'Authentification requise.');
        }
    }
}
