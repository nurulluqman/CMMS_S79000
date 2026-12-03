<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/Login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        $request->user()->forceFill(['last_login_at' => now()])->save();

        activity()
            ->causedBy($request->user())
            ->withProperties(['ip' => $request->ip()])
            ->log('Logged in');

        return redirect()->intended($this->homeRoute($request));
    }

    /**
     * Send each role to the most useful landing page after login.
     */
    private function homeRoute(Request $request): string
    {
        $user = $request->user();

        return match (true) {
            $user->hasRole('Storekeeper') => route('inventory.index', absolute: false),
            $user->hasRole('Procurement Officer') => route('inventory.index', absolute: false),
            $user->hasRole('Auditor') => route('reports.index', absolute: false),
            $user->hasRole('Technician') => route('work-orders.index', absolute: false),
            default => route('dashboard', absolute: false),
        };
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        activity()
            ->causedBy($request->user())
            ->withProperties(['ip' => $request->ip()])
            ->log('Logged out');

        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return redirect('/');
    }
}
