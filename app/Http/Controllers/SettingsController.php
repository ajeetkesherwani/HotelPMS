<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\Organization;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $organization = Organization::with('branches')->findOrFail($user->organization_id);
        $activeBranch = TenantContext::activeBranch($request);

        return Inertia::render('Settings/Index', [
            'organization' => $organization,
            'activeBranch' => $activeBranch,
        ]);
    }

    public function updateBranch(Request $request)
    {
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
            'email' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:20'],
            'address' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'gstin' => ['nullable', 'string', 'max:20'],
            'checkin_time' => ['required', 'string', 'max:10'],
            'checkout_time' => ['required', 'string', 'max:10'],
            'weekend_days' => ['required', 'array'],
            'fb_gst_rate' => ['required', 'numeric', 'min:0', 'max:28'],
            'fb_service_charge_rate' => ['required', 'numeric', 'min:0', 'max:20'],
            'laundry_gst_rate' => ['required', 'numeric', 'min:0', 'max:28'],
            'logo' => ['nullable', 'image', 'max:2048'],
        ]);

        if ($request->hasFile('logo')) {
            $path = $request->file('logo')->store('logos', 'public');
            $data['logo_path'] = '/storage/' . $path;
        }
        unset($data['logo']);

        $branch->update($data);

        return back()->with('success', 'Hotel settings & tax rules updated.');
    }

    public function storeBranch(Request $request)
    {
        $user = $request->user();
        $org = Organization::findOrFail($user->organization_id);

        if ($org->branches()->count() >= $org->max_branches) {
            return back()->with('error', "Your {$org->subscription_plan} plan allows up to {$org->max_branches} branches. Upgrade to add more.");
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'city' => ['required', 'string', 'max:100'],
            'state' => ['required', 'string', 'max:100'],
            'address' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:20'],
            'gstin' => ['nullable', 'string', 'max:20'],
        ]);

        $branch = Branch::create([
            ...$data,
            'organization_id' => $org->id,
            'code' => strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $data['city']), 0, 3) ?: 'HTL') . '-' . random_int(10, 99),
            'weekend_days' => ['Sat', 'Sun'],
        ]);

        $request->session()->put('active_branch_id', $branch->id);

        return back()->with('success', "New property '{$branch->name}' created.");
    }

    public function updatePlan(Request $request)
    {
        $org = Organization::findOrFail($request->user()->organization_id);
        $plan = $request->validate([
            'subscription_plan' => ['required', 'in:free_trial,starter,pro,enterprise'],
        ])['subscription_plan'];

        $limits = match ($plan) {
            'free_trial' => ['max_rooms' => 15, 'max_branches' => 1, 'ota_sync_enabled' => false, 'multi_branch_enabled' => false],
            'starter' => ['max_rooms' => 25, 'max_branches' => 1, 'ota_sync_enabled' => false, 'multi_branch_enabled' => false],
            'pro' => ['max_rooms' => 75, 'max_branches' => 5, 'ota_sync_enabled' => true, 'multi_branch_enabled' => true],
            'enterprise' => ['max_rooms' => 500, 'max_branches' => 50, 'ota_sync_enabled' => true, 'multi_branch_enabled' => true],
        };

        $org->update([
            'subscription_plan' => $plan,
            'plan_valid_until' => now()->addYear(),
            ...$limits,
        ]);

        return back()->with('success', "Subscription updated to " . strtoupper($plan) . " plan.");
    }
}
