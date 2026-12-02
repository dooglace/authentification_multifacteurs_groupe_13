<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database;

final class User
{
    public function findByEmail(string $email): ?array
    {
        $st = Database::connection()->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
        $st->execute([$email]);
        return $st->fetch() ?: null;
    }

    public function findByWhatsapp(string $whatsapp): ?array
    {
        $st = Database::connection()->prepare('SELECT * FROM users WHERE whatsapp = ? ORDER BY id ASC LIMIT 1');
        $st->execute([$whatsapp]);
        return $st->fetch() ?: null;
    }

    /** Retrouve un compte à partir d'une saisie déjà analysée par AuthValidator::identify(). */
    public function findByIdentity(array $identity): ?array
    {
        return $identity['type'] === 'email'
            ? $this->findByEmail($identity['value'])
            : $this->findByWhatsapp($identity['value']);
    }

    public function findById(int $id): ?array
    {
        $st = Database::connection()->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $st->execute([$id]);
        return $st->fetch() ?: null;
    }

    public function create(string $nom, string $prenom, string $whatsapp, string $email, string $passwordHash): int
    {
        $now = date('Y-m-d H:i:s');
        $st = Database::connection()->prepare(
            'INSERT INTO users (nom, prenom, whatsapp, email, password_hash, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $st->execute([$nom, $prenom, $whatsapp, $email, $passwordHash, $now, $now]);
        return (int) Database::connection()->lastInsertId();
    }

    public function updatePassword(int $id, string $passwordHash): void
    {
        $st = Database::connection()->prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?');
        $st->execute([$passwordHash, date('Y-m-d H:i:s'), $id]);
    }

    /** Données sûres à envoyer au navigateur (jamais le hash du mot de passe). */
    public static function toPublic(array $u): array
    {
        return [
            'id'       => (int) $u['id'],
            'nom'      => $u['nom'],
            'prenom'   => $u['prenom'],
            'email'    => $u['email'],
            'whatsapp' => $u['whatsapp'],
        ];
    }
}
