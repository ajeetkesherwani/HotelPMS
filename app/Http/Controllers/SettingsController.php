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
            'staff_reminder_delay_minutes' => ['nullable', 'integer', 'min:1', 'max:120'],
            'reception_escalation_delay_minutes' => ['nullable', 'integer', 'min:1', 'max:240'],
            'google_review_url' => ['nullable', 'url', 'max:255'],
            'instagram_url' => ['nullable', 'url', 'max:255'],
            'facebook_url' => ['nullable', 'url', 'max:255'],
            'youtube_url' => ['nullable', 'url', 'max:255'],
            'website_url' => ['nullable', 'url', 'max:255'],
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

        if ($err = \App\Services\PlanEnforcementService::checkQuota($user->organization_id, 'branches', 1)) {
            return back()->with('error', $err);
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
        return redirect()->route('owner.subscription')
            ->with('error', 'Plan changes must be completed via Subscription & Billing checkout or by Platform Super Admin.');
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
            'event_type' => ['required', 'in:FOOD_ORDER,HOUSEKEEPING_REQUEST,NEW_BOOKING,CONCIERGE_APPROVAL,EMERGENCY_SOS,STAFF_REMINDER,RECEPTION_ESCALATION'],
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

    public function facilities(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $facilities = \App\Models\HotelFacility::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->orderBy('sort_order')
            ->latest('id')
            ->get();

        return Inertia::render('Settings/Facilities', [
            'facilities' => $facilities,
        ]);
    }

    public function storeFacility(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'category' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:500'],
            'access_type' => ['required', 'in:FREE_FOR_GUESTS,PAID,PAY_PER_ORDER'],
            'price_label' => ['nullable', 'string', 'max:80'],
            'open_time' => ['nullable', 'string', 'max:10'],
            'close_time' => ['nullable', 'string', 'max:10'],
            'rules' => ['nullable', 'string', 'max:300'],
            'action_type' => ['required', 'in:INFO_ONLY,REQUEST_SLOT_OR_TABLE,OPEN_BAR_MENU'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'image' => ['nullable', 'image', 'max:4096'],
        ]);

        $imageUrl = $data['image_url'] ?? null;
        if ($request->hasFile('image')) {
            $imageUrl = '/storage/' . $request->file('image')->store('facilities', 'public');
        }
        unset($data['image']);

        \App\Models\HotelFacility::create([
            ...$data,
            'image_url' => $imageUrl,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'is_active' => true,
            'sort_order' => \App\Models\HotelFacility::where('branch_id', $branch->id)->count() + 1,
        ]);

        return back()->with('success', 'Hotel facility added.');
    }

    public function toggleFacility(Request $request, \App\Models\HotelFacility $facility)
    {
        abort_unless($facility->organization_id === $request->user()->organization_id, 403);
        $facility->update(['is_active' => ! $facility->is_active]);

        return back()->with('success', 'Facility visibility updated.');
    }

    public function deleteFacility(Request $request, \App\Models\HotelFacility $facility)
    {
        abort_unless($facility->organization_id === $request->user()->organization_id, 403);
        $facility->delete();

        return back()->with('success', 'Facility removed.');
    }

    public function gallery(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $images = \App\Models\HotelGalleryImage::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->orderBy('sort_order')
            ->latest('id')
            ->get();

        return Inertia::render('Settings/Gallery', [
            'images' => $images,
        ]);
    }

    public function storeGalleryImage(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'category' => ['required', 'string', 'max:80'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'image' => ['nullable', 'image', 'max:4096'],
            'caption' => ['nullable', 'string', 'max:200'],
            'cta_label' => ['nullable', 'string', 'max:60'],
            'cta_route' => ['nullable', 'string', 'max:200'],
        ]);

        $imageUrl = $data['image_url'] ?? '';
        if ($request->hasFile('image')) {
            $imageUrl = '/storage/' . $request->file('image')->store('gallery', 'public');
        }
        unset($data['image']);

        if (! $imageUrl) {
            return back()->with('error', 'Please upload a photo or provide an image URL.');
        }

        \App\Models\HotelGalleryImage::create([
            ...$data,
            'image_url' => $imageUrl,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'sort_order' => \App\Models\HotelGalleryImage::where('branch_id', $branch->id)->count() + 1,
        ]);

        return back()->with('success', 'Gallery photo added.');
    }

    public function reorderGalleryImage(Request $request, \App\Models\HotelGalleryImage $galleryImage)
    {
        abort_unless($galleryImage->organization_id === $request->user()->organization_id, 403);
        $direction = $request->input('direction', 'up');
        $galleryImage->update([
            'sort_order' => max(1, $galleryImage->sort_order + ($direction === 'up' ? -1 : 1)),
        ]);

        return back();
    }

    public function deleteGalleryImage(Request $request, \App\Models\HotelGalleryImage $galleryImage)
    {
        abort_unless($galleryImage->organization_id === $request->user()->organization_id, 403);
        $galleryImage->delete();

        return back()->with('success', 'Photo deleted.');
    }
}
