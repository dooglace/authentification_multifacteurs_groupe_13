<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Response;
use App\Core\Session;
use App\Models\LoginHistory;

final class HistoryController
{
    // GET /api/history  (protégé par AuthMiddleware)
    public function index(): void
    {
        $rows = (new LoginHistory())->listForUser((int) Session::get('user_id'));
        Response::json(['history' => $rows]);
    }
}
