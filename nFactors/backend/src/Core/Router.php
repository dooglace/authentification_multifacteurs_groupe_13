<?php
declare(strict_types=1);

namespace App\Core;

/** Associe "méthode + URL" à "Contrôleur::méthode", avec des middlewares optionnels. */
final class Router
{
    /** @var array<int, array{0:string,1:string,2:array,3:array}> */
    private array $routes = [];

    public function add(string $method, string $path, array $handler, array $middleware = []): void
    {
        $this->routes[] = [$method, $path, $handler, $middleware];
    }

    public function dispatch(string $method, string $path): void
    {
        $path = rtrim($path, '/') ?: '/';
        $pathExists = false;

        foreach ($this->routes as [$routeMethod, $routePath, $handler, $middleware]) {
            if ($routePath !== $path) {
                continue;
            }
            $pathExists = true;
            if ($routeMethod !== $method) {
                continue;
            }
            foreach ($middleware as $class) {
                (new $class())->handle();
            }
            [$controller, $action] = $handler;
            (new $controller())->$action();
            return;
        }

        throw new HttpException($pathExists ? 405 : 404, $pathExists ? 'Méthode non autorisée.' : 'Route introuvable.');
    }
}
