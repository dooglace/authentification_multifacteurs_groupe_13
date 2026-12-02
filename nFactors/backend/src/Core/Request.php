<?php
declare(strict_types=1);

namespace App\Core;

final class Request
{
    public static function method(): string
    {
        return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    }

    public static function path(): string
    {
        return parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    }

    /** Corps de la requête JSON décodé en tableau. */
    public static function json(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || trim($raw) === '') {
            return [];
        }
        $data = json_decode($raw, true);
        if (!is_array($data)) {
            throw new HttpException(400, 'Corps de requête JSON invalide.');
        }
        return $data;
    }

    /**
     * Adresse IP du client. On utilise REMOTE_ADDR (non falsifiable par le client),
     * et non X-Forwarded-For. En local, "::1" est affiché "127.0.0.1".
     */
    public static function ip(): string
    {
        $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
        return $ip === '::1' ? '127.0.0.1' : $ip;
    }

    public static function userAgent(): string
    {
        return mb_substr($_SERVER['HTTP_USER_AGENT'] ?? 'Inconnu', 0, 255);
    }
}
