<?php

namespace App\Http\Controllers;

use App\Models\BookingRoom;
use App\Models\PricingRule;
use App\Models\RateOverride;
use App\Models\Room;
use App\Models\RoomCategory;
use App\Support\TenantContext;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class RateInventoryController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);
        $branch = TenantContext::activeBranch($request);

        $categories = RoomCategory::withCount('rooms')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get();

        $rooms = Room::with('category')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->orderBy('floor')
            ->orderBy('room_number')
            ->get();

        $overrides = RateOverride::with('category')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        $rules = PricingRule::with('category')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get();

        // Build 14-day rate calendar preview
        $totalRooms = max(1, $rooms->count());
        $occupiedCount = $rooms->where('status', 'occupied')->count();
        $currentOccupancyPct = round(($occupiedCount / $totalRooms) * 100);
        $weekendDays = $branch?->weekend_days ?? ['Sat', 'Sun'];

        $calendarDays = [];
        for ($i = 0; $i < 14; $i++) {
            $date = Carbon::today()->addDays($i);
            $dayName = $date->format('D');
            $isWeekend = in_array($dayName, $weekendDays, true);

            $rates = [];
            foreach ($categories as $cat) {
                $override = $overrides->first(function ($o) use ($cat, $date) {
                    return $o->room_category_id === $cat->id
                        && $o->is_active
                        && $date->betweenIncluded($o->start_date, $o->end_date);
                });

                $rate = $override ? $override->rate : ($isWeekend ? $cat->weekend_rate : $cat->base_rate);
                $label = $override ? $override->name : ($isWeekend ? 'Weekend' : 'Base');

                // Apply yield rule if occupancy matches
                foreach ($rules->where('is_active', true) as $rule) {
                    if (($rule->room_category_id === null || $rule->room_category_id === $cat->id)
                        && $currentOccupancyPct >= $rule->min_occupancy_percent) {
                        $rate = round($rate * (1 + ($rule->adjustment_percent / 100)));
                        $label .= " +{$rule->adjustment_percent}%";
                    }
                }

                $rates[$cat->id] = ['rate' => $rate, 'label' => $label];
            }

            $calendarDays[] = [
                'date' => $date->format('Y-m-d'),
                'display' => $date->format('d M'),
                'day' => $dayName,
                'is_weekend' => $isWeekend,
                'rates' => $rates,
            ];
        }

        return Inertia::render('RatesInventory/Index', [
            'categories' => $categories,
            'rooms' => $rooms,
            'overrides' => $overrides,
            'rules' => $rules,
            'calendarDays' => $calendarDays,
            'currentOccupancyPct' => $currentOccupancyPct,
        ]);
    }

    public function storeCategory(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'code' => ['required', 'string', 'max:20'],
            'base_rate' => ['required', 'numeric', 'min:100'],
            'weekend_rate' => ['required', 'numeric', 'min:100'],
            'extra_bed_charge' => ['required', 'numeric', 'min:0'],
            'max_occupancy' => ['required', 'integer', 'min:1'],
            'amenities' => ['nullable', 'array'],
        ]);

        RoomCategory::create([
            ...$data,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'meal_plans' => ['EP' => 0, 'CP' => 350, 'MAP' => 850, 'AP' => 1400],
            'ical_export_token' => Str::random(24),
        ]);

        return back()->with('success', 'Room category created.');
    }

    public function bulkCreateRooms(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'room_category_id' => ['required', 'exists:room_categories,id'],
            'floor' => ['required', 'integer', 'min:0'],
            'start_number' => ['required', 'integer', 'min:1'],
            'end_number' => ['required', 'integer', 'gte:start_number'],
        ]);

        $countToCreate = ($data['end_number'] - $data['start_number']) + 1;
        if ($err = \App\Services\PlanEnforcementService::checkQuota($user->organization_id, 'rooms', $countToCreate)) {
            return back()->with('error', $err);
        }

        $created = 0;
        for ($n = $data['start_number']; $n <= $data['end_number']; $n++) {
            $exists = Room::where('branch_id', $branch->id)->where('room_number', (string) $n)->exists();
            if (! $exists) {
                Room::create([
                    'organization_id' => $user->organization_id,
                    'branch_id' => $branch->id,
                    'room_category_id' => $data['room_category_id'],
                    'room_number' => (string) $n,
                    'floor' => $data['floor'],
                    'status' => 'available',
                ]);
                $created++;
            }
        }

        return back()->with('success', "Created {$created} room(s) on Floor {$data['floor']}.");
    }

    public function bulkUpdateRates(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'room_category_id' => ['required', 'exists:room_categories,id'],
            'base_rate' => ['required', 'numeric', 'min:100'],
            'weekend_rate' => ['required', 'numeric', 'min:100'],
        ]);

        RoomCategory::where('organization_id', $user->organization_id)
            ->findOrFail($data['room_category_id'])
            ->update([
                'base_rate' => $data['base_rate'],
                'weekend_rate' => $data['weekend_rate'],
            ]);

        return back()->with('success', 'Category rates updated.');
    }

    public function storeOverride(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'room_category_id' => ['required', 'exists:room_categories,id'],
            'name' => ['required', 'string', 'max:100'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'rate' => ['required', 'numeric', 'min:100'],
        ]);

        RateOverride::create([
            ...$data,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'is_active' => true,
        ]);

        return back()->with('success', 'Seasonal / Festival rate override saved.');
    }

    public function storePricingRule(Request $request)
    {
        $user = $request->user();
        if (! \App\Services\PlanEnforcementService::hasFeature($user->organization_id, 'smartPricing')) {
            return back()->with('error', 'Smart Yield Pricing requires Boutique Pro or Enterprise plan. Please upgrade.');
        }
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'min_occupancy_percent' => ['required', 'integer', 'min:1', 'max:100'],
            'adjustment_percent' => ['required', 'numeric'],
        ]);

        PricingRule::create([
            ...$data,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'is_active' => true,
        ]);

        return back()->with('success', 'Smart yield pricing rule added.');
    }

    public function saveIcal(Request $request, RoomCategory $category)
    {
        abort_unless($category->organization_id === $request->user()->organization_id, 403);
        if (! \App\Services\PlanEnforcementService::hasFeature($request->user()->organization_id, 'otaSync')) {
            return back()->with('error', 'OTA iCal Sync requires Boutique Pro or Enterprise plan. Please upgrade.');
        }
        $category->update(['ical_import_url' => $request->input('ical_import_url')]);

        return back()->with('success', 'OTA iCal sync link saved.');
    }

    public function exportIcal(string $token)
    {
        $category = RoomCategory::where('ical_export_token', $token)->firstOrFail();
        $bookingRooms = BookingRoom::with('booking')
            ->where('room_category_id', $category->id)
            ->whereHas('booking', fn ($q) => $q->whereIn('status', ['confirmed', 'checked_in', 'checked_in_online']))
            ->get();

        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//AtithiPMS//OTA Sync//EN',
        ];
        foreach ($bookingRooms as $br) {
            $b = $br->booking;
            $lines[] = 'BEGIN:VEVENT';
            $lines[] = 'UID:' . $b->booking_number . '-' . $br->id . '@atithipms.in';
            $lines[] = 'DTSTART;VALUE=DATE:' . $b->check_in_date->format('Ymd');
            $lines[] = 'DTEND;VALUE=DATE:' . $b->check_out_date->format('Ymd');
            $lines[] = 'SUMMARY:Reserved - ' . $category->name;
            $lines[] = 'END:VEVENT';
        }
        $lines[] = 'END:VCALENDAR';

        return response(implode("\r\n", $lines), 200, [
            'Content-Type' => 'text/calendar; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="' . $category->code . '-calendar.ics"',
        ]);
    }
}
