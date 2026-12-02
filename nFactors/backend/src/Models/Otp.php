<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database;

final class Otp
{
    /** Invalide les codes encore actifs de cet utilisateur pour ce motif (un seul code valide à la fois). */
    public function invalidateActive(int $userId, string $purpose): void
    {
        $st = Database::connection()->prepare(
            'UPDATE otp_codes SET used_at = ? WHERE user_id = ? AND purpose = ? AND used_at IS NULL'
        );
        $st->execute([date('Y-m-d H:i:s'), $userId, $purpose]);
    }

    public function create(int $userId, string $purpose, string $codeHash, string $expiresAt): void
    {
        $st = Database::connection()->prepare(
            'INSERT INTO otp_codes (user_id, purpose, code_hash, attempts, expires_at, created_at)
             VALUES (?, ?, ?, 0, ?, ?)'
        );
        $st->execute([$userId, $purpose, $codeHash, $expiresAt, date('Y-m-d H:i:s')]);
    }

    /** Dernier code non utilisé. */
    public function latestActive(int $userId, string $purpose): ?array
    {
        $st = Database::connection()->prepare(
            'SELECT * FROM otp_codes WHERE user_id = ? AND purpose = ? AND used_at IS NULL
             ORDER BY id DESC LIMIT 1'
        );
        $st->execute([$userId, $purpose]);
        return $st->fetch() ?: null;
    }

    /** Date du dernier code créé (utilisée pour limiter les renvois). */
    public function lastCreatedAt(int $userId, string $purpose): ?string
    {
        $st = Database::connection()->prepare(
            'SELECT created_at FROM otp_codes WHERE user_id = ? AND purpose = ? ORDER BY id DESC LIMIT 1'
        );
        $st->execute([$userId, $purpose]);
        $v = $st->fetchColumn();
        return $v === false ? null : (string) $v;
    }

    public function incrementAttempts(int $id): void
    {
        Database::connection()->prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?')->execute([$id]);
    }

    public function markUsed(int $id): void
    {
        Database::connection()->prepare('UPDATE otp_codes SET used_at = ? WHERE id = ?')
            ->execute([date('Y-m-d H:i:s'), $id]);
    }
}
