<?php
declare(strict_types=1);

use App\Controllers\AuthController;
use App\Controllers\HistoryController;
use App\Core\Router;
use App\Middleware\AuthMiddleware;

/** Liste de toutes les URL de l'API. [AuthMiddleware::class] = réservé aux utilisateurs connectés. */
return static function (Router $r): void {
    // Public
    $r->add('POST', '/api/auth/register',        [AuthController::class, 'register']);
    $r->add('POST', '/api/auth/login',           [AuthController::class, 'login']);
    $r->add('GET',  '/api/auth/pending',         [AuthController::class, 'pending']);
    $r->add('POST', '/api/auth/verify-otp',      [AuthController::class, 'verifyOtp']);
    $r->add('POST', '/api/auth/resend-otp',      [AuthController::class, 'resendOtp']);
    $r->add('POST', '/api/auth/forgot-password', [AuthController::class, 'forgotPassword']);
    $r->add('POST', '/api/auth/reset-password',  [AuthController::class, 'resetPassword']);
    $r->add('GET',  '/api/auth/me',              [AuthController::class, 'me']);
    $r->add('POST', '/api/auth/logout',          [AuthController::class, 'logout']);

    // Protégé (mot de passe + OTP validés)
    $r->add('GET',  '/api/history',              [HistoryController::class, 'index'], [AuthMiddleware::class]);
};
