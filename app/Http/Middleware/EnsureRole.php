<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user || ! $user->is_login_enabled) {
            return redirect()->route('login');
        }

        if (! empty($roles) && ! in_array($user->role, $roles, true)) {
            if ($user->role === 'housekeeping') {
                return redirect()->route('housekeeping.index')->with('error', 'Restricted to Housekeeping & Room Service.');
            }
            return redirect()->route('room-board.index')->with('error', 'You do not have permission to access this module.');
        }

        return $next($request);
    }
}
