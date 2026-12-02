<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database;

final class LoginHistory
{
    public const SUCCESS         = 'success';
    public const PASSWORD_FAILED = 'password_failed';
    public const OTP_FAILED      = 'otp_failed';
    public const PASSWORD_RESET  = 'password_reset';

    public function record(int $userId, string $ip, string $userAgent, string $status): void
    {
        $st = Database::connection()->prepare(
            'INSERT INTO login_history (user_id, ip_address, user_agent, status, created_at) VALUES (?, ?, ?, ?, ?)'
        );
        $st->execute([$userId, $ip, $userAgent, $status, date('Y-m-d H:i:s')]);
    }

    public function listForUser(int $userId, int $limit = 100): array
    {
        $st = Database::connection()->prepare(
            'SELECT id, ip_address, user_agent, status, created_at
             FROM login_history WHERE user_id = ? ORDER BY id DESC LIMIT ' . (int) $limit
        );
        $st->execute([$userId]);
        return $st->fetchAll();
    }

    /** Nombre d'échecs de mot de passe récents (anti force brute). */
    public function recentPasswordFailures(int $userId, int $minutes): int
    {
        $since = date('Y-m-d H:i:s', time() - $minutes * 60);
        $st = Database::connection()->prepare(
            'SELECT COUNT(*) FROM login_history WHERE user_id = ? AND status = ? AND created_at >= ?'
        );
        $st->execute([$userId, self::PASSWORD_FAILED, $since]);
        return (int) $st->fetchColumn();
    }
}
