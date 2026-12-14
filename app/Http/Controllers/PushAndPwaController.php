<?php

namespace App\Http\Controllers;

use App\Models\ApprovalRequest;
use App\Models\Booking;
use App\Models\BookingRoom;
use App\Models\Branch;
use App\Models\ConciergeRequest;
use App\Models\GuestDevice;
use App\Models\MarketingCampaign;
use App\Models\PushSubscription;
use App\Models\Room;
use App\Models\ServiceRequest;
use App\Models\StaffNotification;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PushAndPwaController extends Controller
{
    public function staffSubscribe(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'endpoint' => ['required', 'string'],
            'keys.p256dh' => ['required', 'string'],
            'keys.auth' => ['required', 'string'],
            'device_type' => ['nullable', 'string', 'max:30'],
        ]);

        PushSubscription::updateOrCreate(
            [
                'user_id' => $user->id,
                'endpoint' => $data['endpoint'],
            ],
            [
                'organization_id' => $user->organization_id,
                'branch_id' => $user->branch_id,
                'role' => $user->role,
                'p256dh' => $data['keys']['p256dh'],
                'auth' => $data['keys']['auth'],
                'device_type' => $data['device_type'] ?? 'Desktop',
                'last_active_at' => now(),
            ]
        );

        return response()->json(['ok' => true]);
    }

    public function cronCheckEscalations()
    {
        $result = \App\Services\EscalationEngineService::evaluate();
        return response()->json(['ok' => true, ...$result]);
    }

    public function staffRealtimeFeed(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);
        \App\Services\EscalationEngineService::evaluate($user->organization_id, $branchIds);
        $overdueCutoff = now()->subMinutes(5);

        $serviceRequests = ServiceRequest::with(['room', 'booking.guest'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->whereIn('status', ['new', 'in_progress', 'on_the_way'])
            ->latest('id')
            ->get()
            ->map(fn ($sr) => [
                'id' => $sr->id,
                'type' => $sr->type,
                'status' => $sr->status,
                'kot_number' => $sr->kot_number,
                'room_number' => $sr->room?->room_number,
                'guest_name' => $sr->booking?->guest?->name,
                'requested_at' => $sr->requested_at?->toIso8601String(),
                'is_overdue' => $sr->status === 'new' && $sr->requested_at && $sr->requested_at->lte($overdueCutoff),
            ]);

        $conciergeRequests = ConciergeRequest::with(['room', 'booking.guest'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->whereIn('status', ['pending', 'acknowledged'])
            ->orderByDesc('is_urgent')
            ->latest('id')
            ->get()
            ->map(fn ($cr) => [
                'id' => $cr->id,
                'request_type' => $cr->request_type,
                'status' => $cr->status,
                'is_urgent' => (bool) $cr->is_urgent,
                'room_number' => $cr->room?->room_number,
                'guest_name' => $cr->booking?->guest?->name,
                'notes' => $cr->notes,
                'created_at' => $cr->created_at?->toIso8601String(),
                'is_overdue' => $cr->status === 'pending' && $cr->created_at && $cr->created_at->lte($overdueCutoff),
            ]);

        $pendingApprovals = in_array($user->role, ['owner', 'front_desk'], true)
            ? ApprovalRequest::where('organization_id', $user->organization_id)
                ->whereIn('branch_id', $branchIds)
                ->where('status', 'pending')
                ->pluck('id')
            : collect();

        $pendingBookings = in_array($user->role, ['owner', 'front_desk'], true)
            ? Booking::where('organization_id', $user->organization_id)
                ->whereIn('branch_id', $branchIds)
                ->whereIn('status', ['pending_qr', 'checked_in_online'])
                ->pluck('id')
            : collect();

        $activeEvents = [];
        foreach ($serviceRequests->where('status', 'new') as $sr) {
            $activeEvents[] = [
                'key' => "sr_{$sr['id']}",
                'eventType' => $sr['type'] === 'food' ? 'FOOD_ORDER' : 'HOUSEKEEPING_REQUEST',
            ];
        }
        $escalatedNotifications = StaffNotification::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->where('is_acknowledged', false)
            ->whereIn('event_type', ['STAFF_REMINDER', 'RECEPTION_ESCALATION'])
            ->get();

        foreach ($escalatedNotifications as $en) {
            if (in_array($user->role, $en->target_roles ?? [], true)) {
                $activeEvents[] = [
                    'key' => "esc_{$en->id}",
                    'eventType' => $en->event_type,
                ];
            }
        }
        if (in_array($user->role, ['owner', 'front_desk'], true)) {
            foreach ($conciergeRequests->where('status', 'pending') as $cr) {
                $activeEvents[] = [
                    'key' => "cr_{$cr['id']}",
                    'eventType' => $cr['is_urgent'] ? 'EMERGENCY_SOS' : 'CONCIERGE_APPROVAL',
                ];
            }
            foreach ($pendingApprovals as $appId) {
                $activeEvents[] = ['key' => "ap_{$appId}", 'eventType' => 'CONCIERGE_APPROVAL'];
            }
            foreach ($pendingBookings as $bkId) {
                $activeEvents[] = ['key' => "bk_{$bkId}", 'eventType' => 'NEW_BOOKING'];
            }
        }

        $notifications = StaffNotification::with('acknowledgedBy:id,name')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->where(function ($q) {
                $q->where('is_acknowledged', false)
                    ->orWhere('created_at', '>=', now()->subDay());
            })
            ->latest('id')
            ->take(60)
            ->get()
            ->filter(fn ($n) => in_array($user->role, $n->target_roles ?? [], true))
            ->values();

        return response()->json([
            'serviceRequests' => $serviceRequests,
            'conciergeRequests' => $conciergeRequests,
            'activeEvents' => $activeEvents,
            'notifications' => $notifications,
            'unreadCount' => $notifications->where('is_acknowledged', false)->count(),
            'newCount' => $serviceRequests->where('status', 'new')->count() + $conciergeRequests->where('status', 'pending')->count() + $pendingApprovals->count() + $pendingBookings->count(),
            'urgentCount' => $conciergeRequests->where('is_urgent', true)->count(),
            'overdueCount' => $serviceRequests->where('is_overdue', true)->count() + $conciergeRequests->where('is_overdue', true)->count(),
        ]);
    }

    public function acknowledgeNotification(Request $request, StaffNotification $notification)
    {
        $user = $request->user();
        abort_unless($notification->organization_id === $user->organization_id, 403);

        $notification->update([
            'is_acknowledged' => true,
            'is_ringing' => false,
            'acknowledged_by_id' => $user->id,
            'acknowledged_at' => now(),
        ]);

        if ($request->boolean('accept') && $notification->entity_type === 'service_request') {
            $sr = ServiceRequest::find($notification->entity_id);
            if ($sr && $sr->status === 'new') {
                $sr->update(['status' => 'in_progress', 'assigned_to' => $user->id]);
            }
        }

        return response()->json(['ok' => true]);
    }

    public function markAllNotificationsRead(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        StaffNotification::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->where('is_acknowledged', false)
            ->where('event_type', '!=', 'EMERGENCY_SOS')
            ->get()
            ->filter(fn ($n) => in_array($user->role, $n->target_roles ?? [], true))
            ->each(function ($n) use ($user) {
                $n->update([
                    'is_acknowledged' => true,
                    'is_ringing' => false,
                    'acknowledged_by_id' => $user->id,
                    'acknowledged_at' => now(),
                ]);
            });

        return response()->json(['ok' => true]);
    }

    public function guestSubscribe(Request $request, Room $room)
    {
        $bookingId = $request->session()->get("verified_room_{$room->id}");
        abort_unless($bookingId, 403, 'Please verify your room PIN first.');

        $booking = Booking::findOrFail($bookingId);
        $data = $request->validate([
            'endpoint' => ['required', 'string'],
            'keys.p256dh' => ['required', 'string'],
            'keys.auth' => ['required', 'string'],
            'device_type' => ['nullable', 'string', 'max:30'],
            'is_pwa_installed' => ['nullable', 'boolean'],
            'promo_opt_in' => ['nullable', 'boolean'],
        ]);

        GuestDevice::updateOrCreate(
            [
                'organization_id' => $room->organization_id,
                'endpoint' => $data['endpoint'],
            ],
            [
                'branch_id' => $room->branch_id,
                'guest_id' => $booking->guest_id,
                'booking_id' => $booking->id,
                'room_id' => $room->id,
                'p256dh' => $data['keys']['p256dh'],
                'auth' => $data['keys']['auth'],
                'push_subscription_json' => $data,
                'device_type' => $data['device_type'] ?? 'Android',
                'user_agent' => substr((string) $request->userAgent(), 0, 500),
                'is_pwa_installed' => $data['is_pwa_installed'] ?? false,
                'promo_opt_in' => $data['promo_opt_in'] ?? true,
                'last_active_at' => now(),
            ]
        );

        $request->session()->put("guest_booking_{$room->branch->code}", $booking->id);

        return response()->json(['ok' => true]);
    }

    public function guestTogglePromo(Request $request)
    {
        $data = $request->validate([
            'endpoint' => ['nullable', 'string'],
            'booking_id' => ['nullable', 'integer'],
            'promo_opt_in' => ['required', 'boolean'],
        ]);

        if (! empty($data['endpoint'])) {
            GuestDevice::where('endpoint', $data['endpoint'])->update(['promo_opt_in' => $data['promo_opt_in']]);
        } elseif (! empty($data['booking_id'])) {
            GuestDevice::where('booking_id', $data['booking_id'])->update(['promo_opt_in' => $data['promo_opt_in']]);
        }

        return response()->json(['ok' => true, 'promo_opt_in' => $data['promo_opt_in']]);
    }

    public function guestMarkInstalled(Request $request)
    {
        $endpoint = $request->input('endpoint');
        if ($endpoint) {
            GuestDevice::where('endpoint', $endpoint)->update(['is_pwa_installed' => true]);
        }

        return response()->json(['ok' => true]);
    }

    public function guestRealtimeStatus(Request $request, Room $room)
    {
        $bookingId = $request->session()->get("verified_room_{$room->id}");
        if (! $bookingId) {
            return response()->json(['verified' => false]);
        }

        $booking = Booking::with(['folioCharges', 'payments'])->find($bookingId);
        $requests = ServiceRequest::where('booking_id', $bookingId)->where('room_id', $room->id)->latest('id')->get();
        $concierge = ConciergeRequest::where('booking_id', $bookingId)->where('room_id', $room->id)->latest('id')->get();

        $folioTotal = $booking ? $booking->folioCharges->sum('total_amount') : 0;
        $paidTotal = $booking ? $booking->payments->sum('amount') : 0;

        return response()->json([
            'verified' => true,
            'bookingStatus' => $booking?->status,
            'housekeeping_preference' => $room->housekeeping_preference,
            'requests' => $requests,
            'conciergeRequests' => $concierge,
            'liveBill' => $booking ? [
                'charges' => $booking->folioCharges,
                'total' => round($folioTotal, 2),
                'paid' => round($paidTotal, 2),
                'balance' => round(max(0, $folioTotal - $booking->discount_amount - $paidTotal), 2),
            ] : null,
        ]);
    }

    public function manifest(string $branchCode)
    {
        $branch = Branch::where('code', $branchCode)->firstOrFail();
        $icon = $branch->logo_path ?: '/favicon.ico';
        $themeColor = $branch->brand_color ?: '#0f172a';

        return response()->json([
            'name' => "{$branch->name} — Guest App",
            'short_name' => $branch->name,
            'description' => $branch->description ?: "Digital Concierge & Loyalty App for {$branch->name}",
            'start_url' => "/g/hotel/{$branch->code}/home",
            'scope' => '/',
            'display' => 'standalone',
            'background_color' => '#ffffff',
            'theme_color' => $themeColor,
            'icons' => [
                [
                    'src' => $icon,
                    'sizes' => '192x192',
                    'type' => 'image/png',
                    'purpose' => 'any maskable',
                ],
                [
                    'src' => $icon,
                    'sizes' => '512x512',
                    'type' => 'image/png',
                    'purpose' => 'any maskable',
                ],
            ],
        ])->header('Content-Type', 'application/manifest+json');
    }

    public function hotelHome(Request $request, string $branchCode)
    {
        $branch = Branch::where('code', $branchCode)->firstOrFail();
        $sessionBookingId = $request->session()->get("guest_booking_{$branch->code}");
        $booking = $sessionBookingId
            ? Booking::with(['guest', 'bookingRooms.room', 'invoice'])->find($sessionBookingId)
            : null;

        if ($booking && $booking->status === 'checked_in') {
            $roomId = $booking->bookingRooms->first()?->room_id;
            if ($roomId) {
                return redirect()->route('guest.room', ['room' => $roomId]);
            }
        }

        $offers = MarketingCampaign::where('organization_id', $branch->organization_id)
            ->where(function ($q) {
                $q->whereNull('valid_till')->orWhereDate('valid_till', '>=', now()->toDateString());
            })
            ->latest('id')
            ->take(5)
            ->get();

        $promoOptIn = $booking
            ? (GuestDevice::where('booking_id', $booking->id)->value('promo_opt_in') ?? true)
            : true;

        $galleryImages = \App\Models\HotelGalleryImage::where('branch_id', $branch->id)
            ->orderBy('sort_order')
            ->get();

        return Inertia::render('Guest/HotelHome', [
            'branch' => $branch,
            'pastBooking' => $booking,
            'offers' => $offers,
            'promoOptIn' => (bool) $promoOptIn,
            'galleryImages' => $galleryImages,
        ]);
    }
}
