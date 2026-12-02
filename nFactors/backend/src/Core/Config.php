<?php
declare(strict_types=1);

namespace App\Core;

/**
 * Charge tous les fichiers du dossier config/ et permet d'y accéder
 * avec une notation à points : Config::get('database.host').
 */
final class Config
{
    private static array $items = [];

    public static function load(string $dir): void
    {
        foreach (glob($dir . '/*.php') ?: [] as $file) {
            self::$items[basename($file, '.php')] = require $file;
        }
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        $value = self::$items;
        foreach (explode('.', $key) as $segment) {
            if (!is_array($value) || !array_key_exists($segment, $value)) {
                return $default;
            }
            $value = $value[$segment];
        }
        return $value;
    }

    public static function isLocal(): bool
    {
        return self::get('app.env') === 'local';
    }
}
