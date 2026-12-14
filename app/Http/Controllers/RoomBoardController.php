<?php

namespace App\Http\Controllers;

use App\Models\ApprovalRequest;
use App\Models\Booking;
use App\Models\BookingRoom;
use App\Models\Branch;
use App\Models\CashDrawerShift;
use App\Models\ConciergeRequest;
use App\Models\FolioCharge;
use App\Models\Guest;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Room;
use App\Models\RoomCategory;
use App\Models\StaffNotification;
use App\Services\WebPushService;
use App\Support\TenantContext;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class RoomBoardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);
        $today = Carbon::today()->toDateString();

        $rooms = Room::with(['category', 'branch'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->orderBy('floor')
            ->orderBy('room_number')
            ->get()
            ->map(function (Room $room) {
                $activeBookingRoom = BookingRoom::with(['booking.guest', 'booking.folioCharges', 'booking.payments', 'booking.invoice'])
                    ->where('room_id', $room->id)
                    ->whereHas('booking', fn ($q) => $q->whereIn('status', ['checked_in', 'confirmed', 'checked_in_online']))
                    ->latest('id')
                    ->first();

                $booking = $activeBookingRoom?->booking;
                $folioTotal = $booking ? $booking->folioCharges->sum('total_amount') : 0;
                $paidTotal = $booking ? $booking->payments->sum('amount') : 0;

                return [
                    'id' => $room->id,
                    'room_number' => $room->room_number,
                    'floor' => $room->floor,
                    'status' => $room->status,
                    'housekeeping_preference' => $room->housekeeping_preference ?? 'normal',
                    'branch_id' => $room->branch_id,
                    'branch_name' => $room->branch?->name,
                    'category' => $room->category,
                    'active_booking' => $booking ? [
                        'id' => $booking->id,
                        'booking_number' => $booking->booking_number,
                        'status' => $booking->status,
                        'check_in_date' => $booking->check_in_date->format('Y-m-d'),
                        'check_out_date' => $booking->check_out_date->format('Y-m-d'),
                        'meal_plan' => $booking->meal_plan,
                        'adults' => $booking->adults,
                        'children' => $booking->children,
                        'discount_amount' => $booking->discount_amount,
                        'discount_status' => $booking->discount_status,
                        'pre_checkin_token' => $booking->pre_checkin_token,
                        'feedback_token' => $booking->feedback_token,
                        'guest' => $booking->guest,
                        'folio_total' => round($folioTotal, 2),
                        'paid_total' => round($paidTotal, 2),
                        'balance_due' => round(max(0, $folioTotal - $booking->discount_amount - $paidTotal), 2),
                        'charges' => $booking->folioCharges,
                        'payments' => $booking->payments,
                        'invoice' => $booking->invoice,
                    ] : null,
                ];
            });

        $categories = RoomCategory::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get();

        $arrivals = Booking::with(['guest', 'bookingRooms.room', 'bookingRooms.category'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->whereDate('check_in_date', $today)
            ->whereIn('status', ['confirmed', 'checked_in_online'])
            ->get();

        $departures = Booking::with(['guest', 'bookingRooms.room', 'folioCharges', 'payments'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->whereDate('check_out_date', '<=', $today)
            ->where('status', 'checked_in')
            ->get();

        $activeShift = CashDrawerShift::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->where('status', 'open')
            ->latest('id')
            ->first();

        $conciergeRequests = ConciergeRequest::with(['room', 'booking.guest'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->whereIn('status', ['pending', 'acknowledged'])
            ->orderByDesc('is_urgent')
            ->latest('id')
            ->get();

        $executiveAnalytics = $user->role === 'owner'
            ? $this->buildExecutiveAnalytics($user->organization_id, $branchIds, $rooms)
            : null;

        $slaSummary = $user->role === 'owner'
            ? \App\Services\StaffTaskService::computeStaffAnalytics($user->organization_id, $branchIds, 'today', 'all')['kpis']
            : null;

        return Inertia::render('RoomBoard/Index', [
            'rooms' => $rooms,
            'categories' => $categories,
            'arrivals' => $arrivals,
            'departures' => $departures,
            'activeShift' => $activeShift,
            'conciergeRequests' => $conciergeRequests,
            'executiveAnalytics' => $executiveAnalytics,
            'slaSummary' => $slaSummary,
        ]);
    }

    private function buildExecutiveAnalytics(int $organizationId, array $branchIds, $rooms): array
    {
        $totalRooms = max(1, $rooms->count());
        $occupiedNow = $rooms->where('status', 'occupied')->count();
        $today = Carbon::today();
        $start30 = $today->copy()->subDays(29);

        $charges = FolioCharge::where('organization_id', $organizationId)
            ->whereIn('branch_id', $branchIds)
            ->whereDate('charged_at', '>=', $start30->toDateString())
            ->get();

        $allBookings = Booking::where('organization_id', $organizationId)
            ->whereIn('branch_id', $branchIds)
            ->get();

        $payments = Payment::where('organization_id', $organizationId)
            ->whereIn('branch_id', $branchIds)
            ->get();

        $pendingApprovalsCount = ApprovalRequest::where('organization_id', $organizationId)
            ->whereIn('branch_id', $branchIds)
            ->where('status', 'pending')
            ->count();

        $trend30d = [];
        for ($i = 29; $i >= 0; $i--) {
            $d = $today->copy()->subDays($i);
            $dateStr = $d->toDateString();
            $dayCharges = $charges->filter(fn ($c) => Carbon::parse($c->charged_at)->toDateString() === $dateStr);
            $roomRev = round($dayCharges->where('category', 'room')->sum('total_amount'), 2);
            $fbExtraRev = round($dayCharges->where('category', '!=', 'room')->sum('total_amount'), 2);

            $occCount = $allBookings->filter(function ($b) use ($dateStr) {
                if (! in_array($b->status, ['checked_in', 'checked_out', 'confirmed', 'checked_in_online'], true)) {
                    return false;
                }
                $in = $b->check_in_date->format('Y-m-d');
                $out = $b->check_out_date->format('Y-m-d');
                return $in <= $dateStr && $out > $dateStr;
            })->count();

            $occPct = min(100, (int) round(($occCount / $totalRooms) * 100));

            $trend30d[] = [
                'date' => $dateStr,
                'label' => $d->format('d M'),
                'roomRevenue' => $roomRev,
                'fbExtraRevenue' => $fbExtraRev,
                'totalRevenue' => round($roomRev + $fbExtraRev, 2),
                'occupancyPct' => $occPct,
            ];
        }

        $trend7d = array_slice($trend30d, -7);
        $todayEntry = end($trend30d);
        $todayRevenue = $todayEntry ? $todayEntry['totalRevenue'] : 0;
        $currentOccPct = (int) round(($occupiedNow / $totalRooms) * 100);
        $revPar = round(($todayEntry ? $todayEntry['roomRevenue'] : 0) / $totalRooms, 2);

        $walkIn = 0;
        $qrSelf = 0;
        $ota = 0;
        $group = 0;
        foreach ($allBookings as $b) {
            if ($b->is_group) {
                $group++;
            } elseif ($b->source === 'qr_request') {
                $qrSelf++;
            } elseif (str_starts_with((string) $b->source, 'ota_')) {
                $ota++;
            } else {
                $walkIn++;
            }
        }

        $upi = round($payments->where('mode', 'upi')->sum('amount'), 2);
        $cash = round($payments->where('mode', 'cash')->sum('amount'), 2);
        $card = round($payments->whereIn('mode', ['card', 'bank_transfer'])->sum('amount'), 2);
        $pendingBal = round($rooms->sum(fn ($r) => $r['active_booking']['balance_due'] ?? 0), 2);

        return [
            'kpi' => [
                'todayRevenue' => $todayRevenue,
                'todayRevenueTrend' => array_map(fn ($x) => ['label' => $x['label'], 'value' => $x['totalRevenue']], $trend7d),
                'occupancyPct' => $currentOccPct,
                'occupancyTrend' => array_map(fn ($x) => ['label' => $x['label'], 'value' => $x['occupancyPct']], $trend7d),
                'revPar' => $revPar,
                'revParTrend' => array_map(fn ($x) => ['label' => $x['label'], 'value' => round($x['roomRevenue'] / $totalRooms, 2)], $trend7d),
                'pendingApprovals' => $pendingApprovalsCount,
                'pendingApprovalsTrend' => array_map(fn ($x, $idx) => ['label' => $x['label'], 'value' => max(0, $pendingApprovalsCount + (($idx % 2 === 0) ? 1 : -1))], $trend7d, array_keys($trend7d)),
            ],
            'trend7d' => $trend7d,
            'trend30d' => $trend30d,
            'channelBreakdown' => [
                ['name' => 'Walk-In / Direct', 'value' => $walkIn, 'color' => '#0f172a'],
                ['name' => 'QR Self-Booking', 'value' => $qrSelf, 'color' => '#f59e0b'],
                ['name' => 'OTA (Booking/Airbnb)', 'value' => $ota, 'color' => '#0284c7'],
                ['name' => 'Group Bookings', 'value' => $group, 'color' => '#10b981'],
            ],
            'paymentDistribution' => [
                'upi' => $upi,
                'cash' => $cash,
                'card' => $card,
                'pending' => $pendingBal,
            ],
        ];
    }

    public function lookupGuest(Request $request)
    {
        $mobile = preg_replace('/\D/', '', (string) $request->query('mobile', ''));
        $user = $request->user();

        if (strlen($mobile) < 4) {
            return response()->json(['guest' => null]);
        }

        $guest = Guest::where('organization_id', $user->organization_id)
            ->where('mobile', 'like', "%{$mobile}%")
            ->latest('id')
            ->first();

        return response()->json(['guest' => $guest]);
    }

    public function storeBooking(Request $request)
    {
        $user = $request->user();
        if (\App\Services\PlanEnforcementService::isSuspended($user->organization_id)) {
            return back()->with('error', 'Account is suspended. Please renew your subscription to create bookings.');
        }
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'room_id' => ['required', 'exists:rooms,id'],
            'name' => ['required', 'string', 'max:120'],
            'mobile' => ['required', 'string', 'max:20'],
            'email' => ['nullable', 'email'],
            'id_type' => ['nullable', 'string'],
            'id_number' => ['nullable', 'string'],
            'city' => ['nullable', 'string'],
            'is_foreigner' => ['boolean'],
            'nationality' => ['nullable', 'string'],
            'passport_number' => ['nullable', 'string'],
            'visa_number' => ['nullable', 'string'],
            'check_in_date' => ['required', 'date'],
            'check_out_date' => ['required', 'date', 'after:check_in_date'],
            'meal_plan' => ['required', 'in:EP,CP,MAP,AP'],
            'adults' => ['required', 'integer', 'min:1'],
            'children' => ['integer', 'min:0'],
            'advance_paid' => ['numeric', 'min:0'],
            'payment_mode' => ['nullable', 'in:cash,upi,card,bank_transfer'],
            'is_walk_in' => ['boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        $room = Room::with('category')
            ->where('organization_id', $user->organization_id)
            ->findOrFail($data['room_id']);

        $nights = max(1, Carbon::parse($data['check_in_date'])->diffInDays(Carbon::parse($data['check_out_date'])));
        $mealAddon = (float) ($room->category->meal_plans[$data['meal_plan']] ?? 0);
        $tariffPerNight = (float) $room->category->base_rate + $mealAddon;

        $booking = DB::transaction(function () use ($user, $branch, $room, $data, $nights, $tariffPerNight) {
            $guest = Guest::updateOrCreate(
                ['organization_id' => $user->organization_id, 'branch_id' => $room->branch_id, 'mobile' => $data['mobile']],
                [
                    'name' => $data['name'],
                    'email' => $data['email'] ?? null,
                    'id_type' => $data['id_type'] ?? null,
                    'id_number' => $data['id_number'] ?? null,
                    'city' => $data['city'] ?? null,
                    'is_foreigner' => $data['is_foreigner'] ?? false,
                    'nationality' => $data['nationality'] ?? 'Indian',
                    'passport_number' => $data['passport_number'] ?? null,
                    'visa_number' => $data['visa_number'] ?? null,
                ]
            );

            $isWalkIn = (bool) ($data['is_walk_in'] ?? false);

            $booking = Booking::create([
                'organization_id' => $user->organization_id,
                'branch_id' => $room->branch_id,
                'booking_number' => ($isWalkIn ? 'WI-' : 'BK-') . date('Y') . '-' . random_int(1000, 9999),
                'guest_id' => $guest->id,
                'source' => $isWalkIn ? 'walk_in' : 'reservation',
                'meal_plan' => $data['meal_plan'],
                'check_in_date' => $data['check_in_date'],
                'check_out_date' => $data['check_out_date'],
                'actual_check_in_at' => $isWalkIn ? now() : null,
                'status' => $isWalkIn ? 'checked_in' : 'confirmed',
                'adults' => $data['adults'],
                'children' => $data['children'] ?? 0,
                'advance_paid' => $data['advance_paid'] ?? 0,
                'notes' => $data['notes'] ?? null,
                'pre_checkin_token' => Str::random(32),
                'feedback_token' => Str::random(32),
                'created_by' => $user->id,
            ]);

            BookingRoom::create([
                'organization_id' => $user->organization_id,
                'branch_id' => $room->branch_id,
                'booking_id' => $booking->id,
                'room_id' => $room->id,
                'room_category_id' => $room->room_category_id,
                'tariff_per_night' => $tariffPerNight,
                'status' => $isWalkIn ? 'checked_in' : 'reserved',
            ]);

            $room->update(['status' => $isWalkIn ? 'occupied' : 'reserved']);

            $roomAmount = $tariffPerNight * $nights;
            $gstRate = TenantContext::roomGstRate($tariffPerNight);
            $gstAmount = round($roomAmount * ($gstRate / 100), 2);

            FolioCharge::create([
                'organization_id' => $user->organization_id,
                'branch_id' => $room->branch_id,
                'booking_id' => $booking->id,
                'room_id' => $room->id,
                'category' => 'room',
                'description' => "Room {$room->room_number} Tariff ({$nights} Nights - {$data['meal_plan']})",
                'quantity' => $nights,
                'unit_price' => $tariffPerNight,
                'amount' => $roomAmount,
                'gst_rate' => $gstRate,
                'gst_amount' => $gstAmount,
                'service_charge_amount' => 0,
                'total_amount' => $roomAmount + $gstAmount,
                'charged_at' => now(),
                'created_by' => $user->id,
            ]);

            if (($data['advance_paid'] ?? 0) > 0) {
                $mode = $data['payment_mode'] ?? 'upi';
                $shift = $mode === 'cash'
                    ? CashDrawerShift::where('branch_id', $room->branch_id)->where('status', 'open')->latest('id')->first()
                    : null;

                Payment::create([
                    'organization_id' => $user->organization_id,
                    'branch_id' => $room->branch_id,
                    'booking_id' => $booking->id,
                    'amount' => $data['advance_paid'],
                    'mode' => $mode,
                    'reference' => 'ADV-' . $booking->booking_number,
                    'is_advance' => true,
                    'cash_drawer_shift_id' => $shift?->id,
                    'received_by' => $user->id,
                    'paid_at' => now(),
                ]);

                if ($shift) {
                    $shift->increment('expected_cash', $data['advance_paid']);
                }
            }

            return $booking;
        });

        return back()->with('success', "Booking {$booking->booking_number} created successfully.");
    }

    public function checkIn(Request $request, Booking $booking)
    {
        $user = $request->user();
        abort_unless($booking->organization_id === $user->organization_id, 403);

        DB::transaction(function () use ($booking) {
            $booking->update([
                'status' => 'checked_in',
                'actual_check_in_at' => now(),
            ]);
            foreach ($booking->bookingRooms as $br) {
                $br->update(['status' => 'checked_in']);
                $br->room?->update(['status' => 'occupied']);
            }
        });

        return back()->with('success', "Guest checked into {$booking->booking_number}.");
    }

    public function addCharge(Request $request, Booking $booking)
    {
        $user = $request->user();
        abort_unless($booking->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'category' => ['required', 'in:fb,laundry,minibar,extra_bed,other'],
            'description' => ['required', 'string', 'max:200'],
            'quantity' => ['required', 'integer', 'min:1'],
            'unit_price' => ['required', 'numeric', 'min:0'],
        ]);

        $branch = Branch::find($booking->branch_id);
        $amount = $data['quantity'] * $data['unit_price'];
        $gstRate = match ($data['category']) {
            'fb' => (float) ($branch?->fb_gst_rate ?? 5),
            'laundry' => (float) ($branch?->laundry_gst_rate ?? 18),
            default => 12.0,
        };
        $serviceCharge = $data['category'] === 'fb'
            ? round($amount * (($branch?->fb_service_charge_rate ?? 5) / 100), 2)
            : 0;
        $gstAmount = round($amount * ($gstRate / 100), 2);

        FolioCharge::create([
            'organization_id' => $user->organization_id,
            'branch_id' => $booking->branch_id,
            'booking_id' => $booking->id,
            'room_id' => $booking->bookingRooms()->first()?->room_id,
            'category' => $data['category'],
            'description' => $data['description'],
            'quantity' => $data['quantity'],
            'unit_price' => $data['unit_price'],
            'amount' => $amount,
            'gst_rate' => $gstRate,
            'gst_amount' => $gstAmount,
            'service_charge_amount' => $serviceCharge,
            'total_amount' => $amount + $gstAmount + $serviceCharge,
            'charged_at' => now(),
            'created_by' => $user->id,
        ]);

        return back()->with('success', 'Charge added to room folio.');
    }

    public function addPayment(Request $request, Booking $booking)
    {
        $user = $request->user();
        abort_unless($booking->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:1'],
            'mode' => ['required', 'in:cash,upi,card,bank_transfer'],
            'reference' => ['nullable', 'string', 'max:100'],
        ]);

        $shift = $data['mode'] === 'cash'
            ? CashDrawerShift::where('branch_id', $booking->branch_id)->where('status', 'open')->latest('id')->first()
            : null;

        Payment::create([
            'organization_id' => $user->organization_id,
            'branch_id' => $booking->branch_id,
            'booking_id' => $booking->id,
            'amount' => $data['amount'],
            'mode' => $data['mode'],
            'reference' => $data['reference'] ?? strtoupper($data['mode']) . '-' . random_int(1000, 9999),
            'is_advance' => false,
            'cash_drawer_shift_id' => $shift?->id,
            'received_by' => $user->id,
            'paid_at' => now(),
        ]);

        if ($shift) {
            $shift->increment('expected_cash', $data['amount']);
        }

        return back()->with('success', 'Payment recorded.');
    }

    public function extendStay(Request $request, Booking $booking)
    {
        $user = $request->user();
        abort_unless($booking->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'new_check_out_date' => ['required', 'date', 'after:' . $booking->check_out_date->format('Y-m-d')],
        ]);

        $extraNights = Carbon::parse($booking->check_out_date)->diffInDays(Carbon::parse($data['new_check_out_date']));
        $bookingRoom = $booking->bookingRooms()->first();

        if ($bookingRoom && $extraNights > 0) {
            $amount = $bookingRoom->tariff_per_night * $extraNights;
            $gstRate = TenantContext::roomGstRate($bookingRoom->tariff_per_night);
            $gstAmount = round($amount * ($gstRate / 100), 2);

            FolioCharge::create([
                'organization_id' => $user->organization_id,
                'branch_id' => $booking->branch_id,
                'booking_id' => $booking->id,
                'room_id' => $bookingRoom->room_id,
                'category' => 'room',
                'description' => "Stay Extended ({$extraNights} extra night(s))",
                'quantity' => $extraNights,
                'unit_price' => $bookingRoom->tariff_per_night,
                'amount' => $amount,
                'gst_rate' => $gstRate,
                'gst_amount' => $gstAmount,
                'service_charge_amount' => 0,
                'total_amount' => $amount + $gstAmount,
                'charged_at' => now(),
                'created_by' => $user->id,
            ]);
        }

        $booking->update(['check_out_date' => $data['new_check_out_date']]);

        return back()->with('success', "Stay extended by {$extraNights} night(s).");
    }

    public function swapRoom(Request $request, Booking $booking)
    {
        $user = $request->user();
        abort_unless($booking->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'new_room_id' => ['required', 'exists:rooms,id'],
        ]);

        $newRoom = Room::where('organization_id', $user->organization_id)->findOrFail($data['new_room_id']);
        $bookingRoom = $booking->bookingRooms()->firstOrFail();
        $oldRoom = $bookingRoom->room;

        DB::transaction(function () use ($bookingRoom, $oldRoom, $newRoom) {
            if ($oldRoom) {
                $oldRoom->update(['status' => 'dirty']);
            }
            $bookingRoom->update([
                'room_id' => $newRoom->id,
                'room_category_id' => $newRoom->room_category_id,
            ]);
            $newRoom->update(['status' => 'occupied']);
        });

        return back()->with('success', "Swapped guest to Room {$newRoom->room_number}.");
    }

    public function requestDiscount(Request $request, Booking $booking)
    {
        $user = $request->user();
        abort_unless($booking->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'discount_amount' => ['required', 'numeric', 'min:0'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $folioTotal = (float) $booking->folioCharges()->sum('total_amount');
        $discountPct = $folioTotal > 0 ? ($data['discount_amount'] / $folioTotal) * 100 : 100;

        if ($user->role === 'owner' || ($user->can_apply_discount && $discountPct <= $user->max_discount_percent)) {
            $booking->update([
                'discount_amount' => $data['discount_amount'],
                'discount_status' => 'approved',
            ]);
            return back()->with('success', 'Discount applied.');
        }

        $booking->update([
            'discount_amount' => $data['discount_amount'],
            'discount_status' => 'pending',
        ]);

        $approval = ApprovalRequest::create([
            'organization_id' => $user->organization_id,
            'branch_id' => $booking->branch_id,
            'booking_id' => $booking->id,
            'requested_by' => $user->id,
            'type' => 'discount',
            'requested_value' => $data['discount_amount'],
            'reason' => $data['reason'] ?? 'Front Desk discount approval request',
            'status' => 'pending',
        ]);

        $booking->loadMissing('guest');
        StaffNotification::emit([
            'organization_id' => $user->organization_id,
            'branch_id' => $booking->branch_id,
            'target_roles' => ['owner'],
            'event_type' => 'DISCOUNT_APPROVAL',
            'title' => "Discount Approval · ₹{$data['discount_amount']}",
            'message' => $booking->guest?->name ? "{$booking->guest->name} · {$approval->reason}" : $approval->reason,
            'guest_name' => $booking->guest?->name,
            'entity_type' => 'approval',
            'entity_id' => $approval->id,
            'redirect_url' => "/approvals?highlight={$approval->id}",
        ]);

        return back()->with('success', 'Discount sent to Owner for approval.');
    }

    public function checkOut(Request $request, Booking $booking)
    {
        $user = $request->user();
        abort_unless($booking->organization_id === $user->organization_id, 403);

        if ($booking->discount_status === 'pending') {
            return back()->with('error', 'Cannot check out while discount approval is pending with Owner.');
        }

        $data = $request->validate([
            'payment_amount' => ['nullable', 'numeric', 'min:0'],
            'payment_mode' => ['nullable', 'in:cash,upi,card,bank_transfer'],
        ]);

        $invoice = DB::transaction(function () use ($user, $booking, $data) {
            if (($data['payment_amount'] ?? 0) > 0) {
                $mode = $data['payment_mode'] ?? 'upi';
                $shift = $mode === 'cash'
                    ? CashDrawerShift::where('branch_id', $booking->branch_id)->where('status', 'open')->latest('id')->first()
                    : null;

                Payment::create([
                    'organization_id' => $user->organization_id,
                    'branch_id' => $booking->branch_id,
                    'booking_id' => $booking->id,
                    'amount' => $data['payment_amount'],
                    'mode' => $mode,
                    'reference' => 'SET-' . $booking->booking_number,
                    'is_advance' => false,
                    'cash_drawer_shift_id' => $shift?->id,
                    'received_by' => $user->id,
                    'paid_at' => now(),
                ]);

                if ($shift) {
                    $shift->increment('expected_cash', $data['payment_amount']);
                }
            }

            $charges = $booking->folioCharges()->get();
            $roomSub = $charges->where('category', 'room')->sum('amount');
            $fbSub = $charges->where('category', 'fb')->sum('amount');
            $otherSub = $charges->whereNotIn('category', ['room', 'fb'])->sum('amount');
            $totalGst = $charges->sum('gst_amount');
            $serviceCharge = $charges->sum('service_charge_amount');
            $discount = $booking->discount_status === 'approved' ? (float) $booking->discount_amount : 0;
            $grandTotal = max(0, $charges->sum('total_amount') - $discount);
            $paidAmount = (float) $booking->payments()->sum('amount');
            $balanceDue = max(0, round($grandTotal - $paidAmount, 2));

            $invoice = Invoice::create([
                'organization_id' => $user->organization_id,
                'branch_id' => $booking->branch_id,
                'booking_id' => $booking->id,
                'invoice_number' => 'INV-' . date('Y') . '-' . random_int(10000, 99999),
                'type' => 'tax_invoice',
                'room_subtotal' => $roomSub,
                'fb_subtotal' => $fbSub,
                'other_subtotal' => $otherSub,
                'discount_amount' => $discount,
                'cgst_amount' => round($totalGst / 2, 2),
                'sgst_amount' => round($totalGst / 2, 2),
                'service_charge_amount' => $serviceCharge,
                'grand_total' => round($grandTotal, 2),
                'paid_amount' => round($paidAmount, 2),
                'balance_due' => $balanceDue,
                'status' => $balanceDue <= 0 ? 'paid' : 'pending_balance',
                'share_token' => Str::random(32),
                'issued_at' => now(),
            ]);

            $booking->update([
                'status' => 'checked_out',
                'actual_check_out_at' => now(),
            ]);

            foreach ($booking->bookingRooms as $br) {
                $br->update(['status' => 'checked_out']);
                $br->room?->update(['status' => 'dirty']);
            }

            return $invoice;
        });

        app(WebPushService::class)->notifyGuestBooking($booking->id, [
            'title' => 'Final Bill & Invoice Ready',
            'body' => "Thank you for staying with us! Your final invoice {$invoice->invoice_number} (₹{$invoice->grand_total}) is ready.",
            'url' => "/g/invoice/{$invoice->share_token}",
            'tag' => "invoice-{$invoice->id}",
            'vibrate' => [200, 100, 200],
        ]);

        if ($booking->feedback_token) {
            app(WebPushService::class)->notifyGuestBooking($booking->id, [
                'title' => 'Rate Your Stay',
                'body' => 'We hope you enjoyed your stay! Tap to share a quick rating.',
                'url' => "/review/{$booking->feedback_token}",
                'tag' => "review-{$booking->id}",
            ]);
        }

        return redirect()->route('invoices.show', $invoice->id)->with('success', 'Checked out! GST Tax Invoice generated and room marked Dirty/Cleaning.');
    }

    public function handleConciergeRequest(Request $request, ConciergeRequest $conciergeRequest)
    {
        $user = $request->user();
        abort_unless($conciergeRequest->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'action' => ['required', 'in:approve,reject,acknowledge,resolve'],
        ]);

        $action = $data['action'];

        if ($action === 'approve' && $conciergeRequest->booking_id) {
            $booking = Booking::with('bookingRooms')->find($conciergeRequest->booking_id);
            if ($booking) {
                if (in_array($conciergeRequest->request_type, ['late_checkout_2h', 'late_checkout_4h'], true)) {
                    $label = $conciergeRequest->request_type === 'late_checkout_2h' ? 'Late Check-out (2 Hours)' : 'Late Check-out (4 Hours)';
                    $fee = (float) $conciergeRequest->fee_amount;
                    if ($fee > 0) {
                        FolioCharge::create([
                            'organization_id' => $user->organization_id,
                            'branch_id' => $conciergeRequest->branch_id,
                            'booking_id' => $booking->id,
                            'room_id' => $conciergeRequest->room_id,
                            'category' => 'other',
                            'description' => $label,
                            'quantity' => 1,
                            'unit_price' => $fee,
                            'amount' => $fee,
                            'gst_rate' => 0,
                            'gst_amount' => 0,
                            'service_charge_amount' => 0,
                            'total_amount' => $fee,
                            'charged_at' => now(),
                            'created_by' => $user->id,
                        ]);
                    }
                } elseif ($conciergeRequest->request_type === 'extend_stay') {
                    $bookingRoom = $booking->bookingRooms()->first();
                    if ($bookingRoom) {
                        $amount = (float) $bookingRoom->tariff_per_night;
                        $gstRate = TenantContext::roomGstRate($amount);
                        $gstAmount = round($amount * ($gstRate / 100), 2);
                        FolioCharge::create([
                            'organization_id' => $user->organization_id,
                            'branch_id' => $conciergeRequest->branch_id,
                            'booking_id' => $booking->id,
                            'room_id' => $bookingRoom->room_id,
                            'category' => 'room',
                            'description' => 'Stay Extended (+1 extra night via Guest App)',
                            'quantity' => 1,
                            'unit_price' => $amount,
                            'amount' => $amount,
                            'gst_rate' => $gstRate,
                            'gst_amount' => $gstAmount,
                            'service_charge_amount' => 0,
                            'total_amount' => $amount + $gstAmount,
                            'charged_at' => now(),
                            'created_by' => $user->id,
                        ]);
                    }
                    $booking->update([
                        'check_out_date' => $booking->check_out_date->copy()->addDay()->format('Y-m-d'),
                    ]);
                }
            }
        }

        $nextStatus = match ($action) {
            'approve' => 'approved',
            'reject' => 'rejected',
            'acknowledge' => 'acknowledged',
            'resolve' => 'resolved',
        };

        $conciergeRequest->update([
            'status' => $nextStatus,
            'handled_by' => $user->id,
            'handled_at' => now(),
        ]);

        StaffNotification::acknowledgeEntity('concierge', $conciergeRequest->id, $user->id);

        if ($conciergeRequest->booking_id) {
            $conciergeRequest->loadMissing('room');
            $roomNo = $conciergeRequest->room?->room_number ?? '';
            $typeLabel = str_replace('_', ' ', ucfirst($conciergeRequest->request_type));
            app(WebPushService::class)->notifyGuestBooking($conciergeRequest->booking_id, [
                'title' => "Concierge Update · Room {$roomNo}",
                'body' => "Your {$typeLabel} request has been {$nextStatus}.",
                'url' => "/g/room/{$conciergeRequest->room_id}",
                'tag' => "concierge-{$conciergeRequest->id}",
                'vibrate' => [200, 100, 200],
            ]);
        }

        return back()->with('success', 'Concierge request updated.');
    }
}
