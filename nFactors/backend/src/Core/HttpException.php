<?php
declare(strict_types=1);

namespace App\Core;

use RuntimeException;

/** Erreur "attendue" renvoyée au client avec un code HTTP (400, 401, 422...). */
class HttpException extends RuntimeException
{
    public function __construct(public int $status, string $message, public array $errors = [])
    {
        parent::__construct($message);
    }
}
