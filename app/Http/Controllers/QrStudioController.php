<?php

namespace App\Http\Controllers;

use App\Models\AmenityItem;
use App\Models\MenuItem;
use App\Models\Room;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;

class QrStudioController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);
        $branch = TenantContext::activeBranch($request);

        $menuItems = MenuItem::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->orderBy('category')
            ->get();

        $amenities = AmenityItem::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get();

        $rooms = Room::with('category')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->orderBy('room_number')
            ->get();

        return Inertia::render('QrStudio/Index', [
            'menuItems' => $menuItems,
            'amenities' => $amenities,
            'rooms' => $rooms,
            'branch' => $branch,
            'appUrl' => config('app.url'),
        ]);
    }

    public function storeMenuItem(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'category' => ['required', 'string', 'max:60'],
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:255'],
            'price' => ['required', 'numeric', 'min:0'],
            'is_veg' => ['boolean'],
            'item_type' => ['nullable', 'in:A_LA_CARTE,BUFFET,COMBO_THALI'],
            'child_price' => ['nullable', 'numeric', 'min:0'],
            'serving_start_time' => ['nullable', 'string', 'max:10'],
            'serving_end_time' => ['nullable', 'string', 'max:10'],
            'included_items' => ['nullable', 'array'],
            'meal_plan_tag' => ['nullable', 'in:BREAKFAST,LUNCH,DINNER,NONE'],
        ]);

        MenuItem::create([
            ...$data,
            'item_type' => $data['item_type'] ?? 'A_LA_CARTE',
            'meal_plan_tag' => $data['meal_plan_tag'] ?? 'NONE',
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'is_available' => true,
        ]);

        return back()->with('success', 'Menu item added.');
    }

    public function storeAmenity(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'is_free' => ['boolean'],
            'price' => ['numeric', 'min:0'],
        ]);

        AmenityItem::create([
            ...$data,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'is_available' => true,
        ]);

        return back()->with('success', 'Amenity item saved.');
    }

    public function updatePortalConfig(Request $request)
    {
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'upi_id' => ['nullable', 'string', 'max:120'],
            'upi_name' => ['nullable', 'string', 'max:120'],
            'wifi_ssid' => ['nullable', 'string', 'max:120'],
            'wifi_password' => ['nullable', 'string', 'max:120'],
            'google_review_url' => ['nullable', 'url', 'max:255'],
        ]);

        $branch->update($data);

        return back()->with('success', 'Guest Portal & UPI settings updated.');
    }
}
