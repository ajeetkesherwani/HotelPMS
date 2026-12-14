<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class AuthController extends Controller
{
    public function showLogin()
    {
        return Inertia::render('Auth/Login');
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! $user->is_login_enabled || ! Hash::check($credentials['password'], (string) $user->password)) {
            return back()->withErrors([
                'email' => 'Invalid credentials or login disabled for this account.',
            ]);
        }

        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();
        $request->session()->put('locale', $user->locale ?? 'en');
        if ($user->branch_id) {
            $request->session()->put('active_branch_id', $user->branch_id);
        }

        if ($user->is_super_admin) {
            return redirect()->route('superadmin.index');
        }

        if ($user->role === 'housekeeping') {
            return redirect()->route('housekeeping.index');
        }

        return redirect()->route('room-board.index');
    }

    public function showRegister()
    {
        return Inertia::render('Auth/Register');
    }

    public function register(Request $request)
    {
        $data = $request->validate([
            'owner_name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'unique:users,email'],
            'mobile' => ['required', 'string', 'max:20'],
            'password' => ['required', 'string', 'min:6'],
            'hotel_name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
            'hotel_email' => ['nullable', 'email'],
            'address' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'reception_phone' => ['required', 'string', 'max:20'],
            'gstin' => ['nullable', 'string', 'max:20'],
        ]);

        $user = DB::transaction(function () use ($data) {
            $org = Organization::create([
                'name' => $data['hotel_name'] . ' Hospitality',
                'owner_name' => $data['owner_name'],
                'email' => $data['email'],
                'phone' => $data['mobile'],
                'subscription_plan' => 'free_trial',
                'plan_valid_until' => now()->addDays(14),
                'max_rooms' => 25,
                'max_branches' => 2,
                'ota_sync_enabled' => true,
                'multi_branch_enabled' => true,
            ]);

            $branch = Branch::create([
                'organization_id' => $org->id,
                'name' => $data['hotel_name'],
                'code' => strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $data['city']), 0, 3) ?: 'HTL') . '-01',
                'description' => $data['description'] ?? null,
                'email' => $data['hotel_email'] ?? $data['email'],
                'phone' => $data['reception_phone'],
                'address' => $data['address'],
                'city' => $data['city'],
                'state' => $data['state'] ?? 'India',
                'gstin' => $data['gstin'] ?? null,
                'weekend_days' => ['Sat', 'Sun'],
            ]);

            return User::create([
                'organization_id' => $org->id,
                'branch_id' => $branch->id,
                'name' => $data['owner_name'],
                'email' => $data['email'],
                'mobile' => $data['mobile'],
                'password' => Hash::make($data['password']),
                'role' => 'owner',
                'can_apply_discount' => true,
                'max_discount_percent' => 100,
                'is_login_enabled' => true,
            ]);
        });

        Auth::login($user);
        $request->session()->regenerate();
        $request->session()->put('active_branch_id', $user->branch_id);

        return redirect()->route('room-board.index')->with('success', 'Welcome to AtithiPMS! Your 14-day Free Trial is active.');
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }

    public function switchBranch(Request $request)
    {
        $user = $request->user();
        if ($user->role !== 'owner') {
            return back()->with('error', 'Only owners can switch properties.');
        }

        $branchId = $request->input('branch_id');
        if ($branchId === 'all') {
            $request->session()->put('active_branch_id', 'all');
            return back()->with('success', 'Switched to All Properties consolidated view.');
        }

        $branch = Branch::where('organization_id', $user->organization_id)->findOrFail($branchId);
        $request->session()->put('active_branch_id', $branch->id);

        return back()->with('success', "Switched to {$branch->name}.");
    }

    public function switchLocale(Request $request)
    {
        $locale = in_array($request->input('locale'), ['en', 'hi'], true) ? $request->input('locale') : 'en';
        $request->session()->put('locale', $locale);

        if ($request->user()) {
            $request->user()->update(['locale' => $locale]);
        }

        return back();
    }
}
