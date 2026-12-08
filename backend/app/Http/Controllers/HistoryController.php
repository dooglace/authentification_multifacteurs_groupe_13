<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HistoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = max(1, min(50, (int) $request->query('per_page', 10)));

        $page = $request->user()
            ->loginHistories()
            ->latest('id')
            ->paginate($perPage);

        return response()->json([
            'data' => collect($page->items())->map(fn ($h) => [
                'id'         => $h->id,
                'ip_address' => $h->ip_address,
                'user_agent' => $h->user_agent,
                'status'     => $h->status,
                'created_at' => $h->created_at->toIso8601String(),
            ])->values(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'per_page'     => $page->perPage(),
                'total'        => $page->total(),
            ],
        ]);
    }
}
