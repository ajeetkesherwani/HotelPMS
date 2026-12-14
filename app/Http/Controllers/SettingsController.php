<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\NotificationSoundSetting;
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
            'soundSettings' => NotificationSoundSetting::forBranch($user->organization_id, $activeBranch->id),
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
            'late_checkout_2h_fee' => ['nullable', 'numeric', 'min:0'],
            'late_checkout_4h_fee' => ['nullable', 'numeric', 'min:0'],
            'weekend_days' => ['required', 'array'],
            'fb_gst_rate' => ['required', 'numeric', 'min:0', 'max:28'],
            'fb_service_charge_rate' => ['required', 'numeric', 'min:0', 'max:20'],
            'laundry_gst_rate' => ['required', 'numeric', 'min:0', 'max:28'],
            'auto_assign_tasks' => ['boolean'],
            'sla_amenity_minutes' => ['nullable', 'integer', 'min:1', 'max:240'],
            'sla_food_minutes' => ['nullable', 'integer', 'min:1', 'max:240'],
            'sla_housekeeping_minutes' => ['nullable', 'integer', 'min:1', 'max:240'],
            'sla_maintenance_minutes' => ['nullable', 'integer', 'min:1', 'max:1440'],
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

    public function updateSounds(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'master_enabled' => ['required', 'boolean'],
            'quiet_hours_enabled' => ['required', 'boolean'],
            'quiet_hours_start' => ['required', 'string', 'max:10'],
            'quiet_hours_end' => ['required', 'string', 'max:10'],
            'event_configs' => ['required', 'array'],
        ]);

        NotificationSoundSetting::updateOrCreate(
            [
                'organization_id' => $user->organization_id,
                'branch_id' => $branch->id,
            ],
            $data
        );

        return back()->with('success', 'Notification sound & ringtone settings saved.');
    }

    public function uploadSound(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'event_type' => ['required', 'in:FOOD_ORDER,HOUSEKEEPING_REQUEST,NEW_BOOKING,CONCIERGE_APPROVAL,EMERGENCY_SOS'],
            'audio' => ['required', 'file', 'mimes:mp3,wav,mpeg', 'max:512'],
        ]);

        $path = $request->file('audio')->store('sounds', 'public');
        $url = '/storage/' . $path;

        $current = NotificationSoundSetting::forBranch($user->organization_id, $branch->id);
        $configs = $current['event_configs'];
        $configs[$data['event_type']]['custom_audio_url'] = $url;
        $configs[$data['event_type']]['sound'] = 'custom';

        NotificationSoundSetting::updateOrCreate(
            [
                'organization_id' => $user->organization_id,
                'branch_id' => $branch->id,
            ],
            [
                'master_enabled' => $current['master_enabled'],
                'quiet_hours_enabled' => $current['quiet_hours_enabled'],
                'quiet_hours_start' => $current['quiet_hours_start'],
                'quiet_hours_end' => $current['quiet_hours_end'],
                'event_configs' => $configs,
            ]
        );

        return response()->json(['url' => $url]);
    }
}
