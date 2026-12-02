<?php
declare(strict_types=1);

/**
 * Point d'entrée UNIQUE de l'API : toutes les requêtes passent ici.
 */

use App\Core\Config;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Core\Router;
use App\Core\Session;

$root = dirname(__DIR__);

if (!is_file($root . '/vendor/autoload.php')) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Dépendances manquantes : lancez "composer install" dans le dossier backend.']);
    exit;
}
require $root . '/vendor/autoload.php';

Dotenv\Dotenv::createImmutable($root)->safeLoad();
Config::load($root . '/config');
date_default_timezone_set((string) Config::get('app.timezone'));

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Access-Control-Allow-Origin: ' . Config::get('app.frontend_url'));
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if (Request::method() === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    Session::start();
    $router = new Router();
    (require $root . '/routes/api.php')($router);
    $router->dispatch(Request::method(), Request::path());
} catch (HttpException $e) {
    $body = ['error' => $e->getMessage()];
    if ($e->errors) {
        $body['errors'] = $e->errors;
    }
    Response::json($body, $e->status);
} catch (Throwable $e) {
    error_log('[nFactors] ' . $e::class . ': ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    $msg = Config::isLocal() ? $e->getMessage() : 'Erreur interne du serveur.';
    Response::json(['error' => $msg], 500);
}
