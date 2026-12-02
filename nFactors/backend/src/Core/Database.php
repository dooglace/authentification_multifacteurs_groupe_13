<?php
declare(strict_types=1);

namespace App\Core;

use PDO;

/** Une seule connexion PDO partagée par toute l'application. */
final class Database
{
    private static ?PDO $pdo = null;

    public static function connection(): PDO
    {
        if (self::$pdo === null) {
            $dsn = sprintf(
                'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
                Config::get('database.host'),
                Config::get('database.port'),
                Config::get('database.name')
            );
            self::$pdo = new PDO($dsn, (string) Config::get('database.user'), (string) Config::get('database.pass'), [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);
        }
        return self::$pdo;
    }
}
