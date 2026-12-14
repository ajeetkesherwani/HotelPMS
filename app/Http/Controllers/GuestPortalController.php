<?php

namespace App\Http\Controllers;

use App\Models\AmenityItem;
use App\Models\Booking;
use App\Models\BookingRoom;
use App\Models\Branch;
use App\Models\ConciergeRequest;
use App\Models\Guest;
use App\Models\GuestDevice;
use App\Models\GuestFeedback;
use App\Models\Invoice;
use App\Models\MarketingCampaign;
use App\Models\MenuItem;
use App\Models\Room;
use App\Models\RoomCategory;
use App\Models\ServiceRequest;
use App\Models\StaffNotification;
use App\Services\WebPushService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class GuestPortalController extends Controller
{
    public function roomPortal(Request $request, Room $room)
    {
        $room->load(['branch', 'category']);

        $activeBookingRoom = BookingRoom::with(['booking.guest', 'booking.folioCharges', 'booking.payments'])
            ->where('room_id', $room->id)
            ->whereHas('booking', fn ($q) => $q->where('status', 'checked_in'))
            ->latest('id')
            ->first();

        $booking = $activeBookingRoom?->booking;
        $sessionBookingId = $request->session()->get("verified_room_{$room->id}");
        $checkedOutBooking = (! $booking && $sessionBookingId)
            ? Booking::with(['guest', 'invoice'])->where('id', $sessionBookingId)->where('status', 'checked_out')->first()
            : null;
        $verified = $booking && $sessionBookingId === $booking->id;

        $offers = $checkedOutBooking
            ? MarketingCampaign::where('organization_id', $room->organization_id)
                ->where(fn ($q) => $q->whereNull('valid_till')->orWhereDate('valid_till', '>=', now()->toDateString()))
                ->latest('id')
                ->take(5)
                ->get()
            : collect();

        $promoOptIn = ($booking || $checkedOutBooking)
            ? (GuestDevice::where('booking_id', ($booking ?? $checkedOutBooking)->id)->value('promo_opt_in') ?? true)
            : true;

        $menuItems = MenuItem::where('branch_id', $room->branch_id)->where('is_available', true)->get();
        $amenities = AmenityItem::where('branch_id', $room->branch_id)->where('is_available', true)->get();
        $requests = $booking
            ? ServiceRequest::with('assignee:id,name')->where('booking_id', $booking->id)->where('room_id', $room->id)->latest('id')->get()
            : collect();
        $conciergeRequests = $booking
            ? ConciergeRequest::where('booking_id', $booking->id)->where('room_id', $room->id)->latest('id')->get()
            : collect();

        $folioTotal = $booking ? $booking->folioCharges->sum('total_amount') : 0;
        $paidTotal = $booking ? $booking->payments->sum('amount') : 0;

        $city = $room->branch?->city ?: 'City Center';
        $defaultEssentials = [
            ['category' => 'ATM', 'name' => "HDFC & SBI Bank ATM", 'distance' => '180 m · 2 min walk', 'note' => '24/7 Cash Withdrawal'],
            ['category' => 'Pharmacy', 'name' => 'Apollo Wellness Pharmacy', 'distance' => '350 m · 4 min walk', 'note' => 'Open till 11:30 PM'],
            ['category' => 'Sightseeing', 'name' => "{$city} Heritage Walk & Bazaar", 'distance' => '1.4 km · 6 min cab', 'note' => 'Ask Travel Desk for guided tour'],
            ['category' => 'Medical', 'name' => 'City Care Multispecialty Clinic', 'distance' => '1.1 km · 5 min drive', 'note' => '24/7 Emergency'],
        ];

        $facilities = \App\Models\HotelFacility::where('branch_id', $room->branch_id)
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        $galleryImages = \App\Models\HotelGalleryImage::where('branch_id', $room->branch_id)
            ->orderBy('sort_order')
            ->get();

        return Inertia::render('Guest/RoomPortal', [
            'room' => $room,
            'branch' => $room->branch,
            'verified' => $verified,
            'hasActiveGuest' => (bool) $booking,
            'checkedOutBooking' => $checkedOutBooking,
            'offers' => $offers,
            'promoOptIn' => (bool) $promoOptIn,
            'guestName' => $verified ? $booking->guest?->name : null,
            'bookingId' => $verified ? $booking->id : null,
            'mealPlan' => $verified ? ($booking->meal_plan ?? 'EP') : 'EP',
            'checkOutDate' => $verified ? $booking->check_out_date?->format('Y-m-d') : null,
            'menuItems' => $verified ? $menuItems : [],
            'amenities' => $verified ? $amenities : [],
            'facilities' => $facilities,
            'galleryImages' => $galleryImages,
            'requests' => $verified ? $requests : [],
            'conciergeRequests' => $verified ? $conciergeRequests : [],
            'localEssentials' => $room->branch?->local_essentials ?: $defaultEssentials,
            'liveBill' => $verified ? [
                'charges' => $booking->folioCharges,
                'total' => round($folioTotal, 2),
                'paid' => round($paidTotal, 2),
                'balance' => round(max(0, $folioTotal - $booking->discount_amount - $paidTotal), 2),
            ] : null,
        ]);
    }

    public function verifyRoomPin(Request $request, Room $room)
    {
        $pin = preg_replace('/\D/', '', (string) $request->input('pin', ''));

        $activeBookingRoom = BookingRoom::with('booking.guest')
            ->where('room_id', $room->id)
            ->whereHas('booking', fn ($q) => $q->where('status', 'checked_in'))
            ->latest('id')
            ->first();

        $booking = $activeBookingRoom?->booking;
        $mobile = preg_replace('/\D/', '', (string) ($booking?->guest?->mobile ?? ''));

        if (! $booking || strlen($pin) !== 4 || substr($mobile, -4) !== $pin) {
            return back()->withErrors(['pin' => 'Last 4 digits do not match the registered guest mobile number.']);
        }

        $request->session()->put("verified_room_{$room->id}", $booking->id);
        $room->loadMissing('branch');
        if ($room->branch) {
            $request->session()->put("guest_booking_{$room->branch->code}", $booking->id);
        }

        return back()->with('success', 'Welcome! Room access unlocked.');
    }

    public function submitRoomRequest(Request $request, Room $room)
    {
        $bookingId = $request->session()->get("verified_room_{$room->id}");
        abort_unless($bookingId, 403, 'Please verify your mobile PIN first.');

        $data = $request->validate([
            'type' => ['required', 'in:food,amenity,housekeeping,bell_desk'],
            'items' => ['nullable', 'array'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $total = collect($data['items'] ?? [])->sum(fn ($i) => ($i['price'] ?? 0) * ($i['qty'] ?? 1));

        $slaMinutes = \App\Services\StaffTaskService::slaTargetForType($room->branch, $data['type']);

        $sr = ServiceRequest::create([
            'organization_id' => $room->organization_id,
            'branch_id' => $room->branch_id,
            'booking_id' => $bookingId,
            'room_id' => $room->id,
            'type' => $data['type'],
            'items' => $data['items'] ?? [],
            'notes' => $data['notes'] ?? null,
            'total_amount' => $total,
            'status' => 'new',
            'kot_number' => $data['type'] === 'food' ? 'KOT-' . random_int(100, 999) : null,
            'requested_at' => now(),
            'sla_target_minutes' => $slaMinutes,
        ]);

        \App\Services\StaffTaskService::autoAssignServiceRequest($sr);

        $booking = Booking::with('guest')->find($bookingId);
        $summary = collect($data['items'] ?? [])->map(fn ($i) => "{$i['qty']}x {$i['name']}")->implode(', ') ?: 'Check Room Service queue';
        $targetRoles = ['housekeeping', 'front_desk', 'owner'];

        StaffNotification::emit([
            'organization_id' => $room->organization_id,
            'branch_id' => $room->branch_id,
            'target_roles' => $targetRoles,
            'event_type' => $data['type'] === 'food' ? 'FOOD_ORDER' : 'HOUSEKEEPING_REQUEST',
            'title' => $data['type'] === 'food' ? "Food Order · Room {$room->room_number}" : ucfirst($data['type']) . " · Room {$room->room_number}",
            'message' => $summary,
            'room_number' => $room->room_number,
            'guest_name' => $booking?->guest?->name,
            'entity_type' => 'service_request',
            'entity_id' => $sr->id,
            'redirect_url' => "/room-service?tab=active&highlight={$sr->id}",
        ]);

        app(WebPushService::class)->notifyStaffRoles($room->organization_id, $room->branch_id, $targetRoles, [
            'title' => $data['type'] === 'food' ? "New Food Order · Room {$room->room_number}" : "New {$data['type']} Request · Room {$room->room_number}",
            'body' => $summary,
            'url' => "/room-service?tab=active&highlight={$sr->id}",
            'tag' => "sr-room-{$room->id}",
            'vibrate' => [200, 100, 200],
        ]);

        return back()->with('success', 'Request sent to hotel team!');
    }

    public function updateHousekeepingPreference(Request $request, Room $room)
    {
        $bookingId = $request->session()->get("verified_room_{$room->id}");
        abort_unless($bookingId, 403, 'Please verify your mobile PIN first.');

        $data = $request->validate([
            'preference' => ['required', 'in:normal,dnd,clean_requested'],
        ]);

        $room->update(['housekeeping_preference' => $data['preference']]);

        if ($data['preference'] !== 'normal') {
            $booking = Booking::with('guest')->find($bookingId);
            StaffNotification::emit([
                'organization_id' => $room->organization_id,
                'branch_id' => $room->branch_id,
                'target_roles' => ['housekeeping', 'front_desk', 'owner'],
                'event_type' => $data['preference'] === 'dnd' ? 'DND_TOGGLE' : 'CLEANING_DUE',
                'title' => $data['preference'] === 'dnd' ? "Do Not Disturb · Room {$room->room_number}" : "Clean Room Requested · Room {$room->room_number}",
                'message' => $data['preference'] === 'dnd' ? 'Guest enabled Do Not Disturb' : 'Guest requested room cleaning',
                'room_number' => $room->room_number,
                'guest_name' => $booking?->guest?->name,
                'entity_type' => 'room',
                'entity_id' => $room->id,
                'redirect_url' => "/housekeeping?highlight={$room->id}",
            ]);

            app(WebPushService::class)->notifyStaffRoles($room->organization_id, $room->branch_id, ['housekeeping', 'front_desk', 'owner'], [
                'title' => "Room {$room->room_number} Housekeeping Update",
                'body' => $data['preference'] === 'dnd' ? 'Guest enabled Do Not Disturb' : 'Guest requested Room Cleaning',
                'url' => "/housekeeping?highlight={$room->id}",
                'tag' => "hk-room-{$room->id}",
            ]);
        } else {
            StaffNotification::acknowledgeEntity('room', $room->id);
        }

        $msg = match ($data['preference']) {
            'dnd' => 'Do Not Disturb enabled for your room.',
            'clean_requested' => 'Room cleaning request sent to Housekeeping.',
            default => 'Room preference reset to normal.',
        };

        return back()->with('success', $msg);
    }

    public function submitConciergeRequest(Request $request, Room $room)
    {
        $bookingId = $request->session()->get("verified_room_{$room->id}");
        abort_unless($bookingId, 403, 'Please verify your mobile PIN first.');

        $room->load('branch');
        $bookingRoom = BookingRoom::where('booking_id', $bookingId)->where('room_id', $room->id)->latest('id')->first();

        $data = $request->validate([
            'request_type' => ['required', 'in:late_checkout_2h,late_checkout_4h,extend_stay,cab,emergency'],
            'details' => ['nullable', 'array'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $fee = match ($data['request_type']) {
            'late_checkout_2h' => (float) ($room->branch?->late_checkout_2h_fee ?? 500),
            'late_checkout_4h' => (float) ($room->branch?->late_checkout_4h_fee ?? 1000),
            'extend_stay' => (float) ($bookingRoom?->tariff_per_night ?? 0),
            default => 0,
        };

        $isUrgent = $data['request_type'] === 'emergency';

        $cr = ConciergeRequest::create([
            'organization_id' => $room->organization_id,
            'branch_id' => $room->branch_id,
            'booking_id' => $bookingId,
            'room_id' => $room->id,
            'request_type' => $data['request_type'],
            'status' => 'pending',
            'is_urgent' => $isUrgent,
            'fee_amount' => $fee,
            'details' => $data['details'] ?? [],
            'notes' => $data['notes'] ?? null,
        ]);

        $booking = Booking::with('guest')->find($bookingId);
        $label = str_replace('_', ' ', ucfirst($data['request_type']));
        StaffNotification::emit([
            'organization_id' => $room->organization_id,
            'branch_id' => $room->branch_id,
            'target_roles' => ['front_desk', 'owner'],
            'event_type' => $isUrgent ? 'EMERGENCY_SOS' : 'CONCIERGE_APPROVAL',
            'title' => $isUrgent ? "URGENT SOS · Room {$room->room_number}" : "{$label} · Room {$room->room_number}",
            'message' => $data['notes'] ?? $label,
            'room_number' => $room->room_number,
            'guest_name' => $booking?->guest?->name,
            'entity_type' => 'concierge',
            'entity_id' => $cr->id,
            'redirect_url' => $isUrgent ? "/room-board?highlight={$room->id}&sos=true" : "/room-board?highlight=cr_{$cr->id}",
        ]);

        app(WebPushService::class)->notifyStaffRoles($room->organization_id, $room->branch_id, ['front_desk', 'owner'], [
            'title' => $isUrgent ? "🚨 URGENT SOS · Room {$room->room_number}" : "Concierge Request · Room {$room->room_number}",
            'body' => str_replace('_', ' ', ucfirst($data['request_type'])) . ($data['notes'] ? ": {$data['notes']}" : ''),
            'url' => $isUrgent ? "/room-board?highlight={$room->id}&sos=true" : "/room-board?highlight=cr_{$cr->id}",
            'tag' => "concierge-room-{$room->id}",
            'urgent' => $isUrgent,
            'vibrate' => $isUrgent ? [400, 150, 400, 150, 400] : [200, 100, 200],
        ]);

        $msg = $isUrgent
            ? 'URGENT alert sent! Front Desk & Duty Manager have been notified immediately.'
            : 'Request submitted to Front Desk. You will be notified once confirmed.';

        return back()->with('success', $msg);
    }

    public function receptionBooking(string $branchCode)
    {
        $branch = Branch::where('code', $branchCode)->firstOrFail();
        $categories = RoomCategory::where('branch_id', $branch->id)->get();

        return Inertia::render('Guest/ReceptionBooking', [
            'branch' => $branch,
            'categories' => $categories,
        ]);
    }

    public function submitReceptionBooking(Request $request, string $branchCode)
    {
        $branch = Branch::where('code', $branchCode)->firstOrFail();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'mobile' => ['required', 'string', 'max:20'],
            'room_category_id' => ['required', 'exists:room_categories,id'],
            'check_in_date' => ['required', 'date'],
            'check_out_date' => ['required', 'date', 'after:check_in_date'],
            'adults' => ['required', 'integer', 'min:1'],
            'id_type' => ['required', 'string'],
            'id_number' => ['required', 'string'],
        ]);

        $category = RoomCategory::findOrFail($data['room_category_id']);

        $guest = Guest::create([
            'organization_id' => $branch->organization_id,
            'branch_id' => $branch->id,
            'name' => $data['name'],
            'mobile' => $data['mobile'],
            'id_type' => $data['id_type'],
            'id_number' => $data['id_number'],
        ]);

        $booking = Booking::create([
            'organization_id' => $branch->organization_id,
            'branch_id' => $branch->id,
            'booking_number' => 'QR-' . date('Y') . '-' . random_int(1000, 9999),
            'guest_id' => $guest->id,
            'source' => 'qr_request',
            'meal_plan' => 'EP',
            'check_in_date' => $data['check_in_date'],
            'check_out_date' => $data['check_out_date'],
            'status' => 'pending_qr',
            'adults' => $data['adults'],
            'pre_checkin_token' => Str::random(32),
            'feedback_token' => Str::random(32),
        ]);

        BookingRoom::create([
            'organization_id' => $branch->organization_id,
            'branch_id' => $branch->id,
            'booking_id' => $booking->id,
            'room_category_id' => $category->id,
            'tariff_per_night' => $category->base_rate,
            'status' => 'reserved',
        ]);

        StaffNotification::emit([
            'organization_id' => $branch->organization_id,
            'branch_id' => $branch->id,
            'target_roles' => ['front_desk', 'owner'],
            'event_type' => 'NEW_BOOKING',
            'title' => "New QR Booking · {$booking->booking_number}",
            'message' => "{$guest->name} · {$category->name} ({$data['check_in_date']} → {$data['check_out_date']})",
            'guest_name' => $guest->name,
            'entity_type' => 'booking',
            'entity_id' => $booking->id,
            'redirect_url' => "/bookings?highlight={$booking->id}",
        ]);

        return back()->with('success', "Booking request {$booking->booking_number} submitted! Please show this at reception or pay advance via UPI.");
    }

    public function preCheckin(string $token)
    {
        $booking = Booking::with(['guest', 'branch', 'bookingRooms.category'])
            ->where('pre_checkin_token', $token)
            ->firstOrFail();

        return Inertia::render('Guest/PreCheckin', [
            'booking' => $booking,
            'branch' => $booking->branch,
        ]);
    }

    public function submitPreCheckin(Request $request, string $token)
    {
        $booking = Booking::with('guest')->where('pre_checkin_token', $token)->firstOrFail();

        $data = $request->validate([
            'id_type' => ['required', 'string'],
            'id_number' => ['required', 'string'],
            'city' => ['nullable', 'string'],
            'expected_arrival_time' => ['nullable', 'string', 'max:20'],
            'welcome_meal_request' => ['nullable', 'string', 'max:255'],
            'accompanying_guests' => ['nullable', 'array'],
            'id_photo' => ['nullable', 'image', 'max:4096'],
        ]);

        $photoPath = $booking->guest->id_photo_path;
        if ($request->hasFile('id_photo')) {
            $photoPath = '/storage/' . $request->file('id_photo')->store('guest-ids', 'public');
        }

        $booking->guest->update([
            'id_type' => $data['id_type'],
            'id_number' => $data['id_number'],
            'city' => $data['city'] ?? $booking->guest->city,
            'id_photo_path' => $photoPath,
        ]);

        $booking->update([
            'status' => $booking->status === 'confirmed' ? 'checked_in_online' : $booking->status,
            'expected_arrival_time' => $data['expected_arrival_time'] ?? $booking->expected_arrival_time,
            'welcome_meal_request' => $data['welcome_meal_request'] ?? $booking->welcome_meal_request,
            'accompanying_guests' => $data['accompanying_guests'] ?? [],
        ]);

        StaffNotification::emit([
            'organization_id' => $booking->organization_id,
            'branch_id' => $booking->branch_id,
            'target_roles' => ['front_desk', 'owner'],
            'event_type' => 'PRE_CHECKIN',
            'title' => "Online Pre-Check-in · {$booking->booking_number}",
            'message' => "{$booking->guest->name}" . ($booking->expected_arrival_time ? " · ETA {$booking->expected_arrival_time}" : ''),
            'guest_name' => $booking->guest->name,
            'entity_type' => 'booking',
            'entity_id' => $booking->id,
            'redirect_url' => "/bookings?highlight={$booking->id}",
        ]);

        return back()->with('success', 'Online Pre-Check-in completed! Reception has been notified.');
    }

    public function feedback(Request $request, string $token)
    {
        $booking = Booking::with(['guest', 'branch', 'bookingRooms.room'])->where('feedback_token', $token)->firstOrFail();

        return Inertia::render('Guest/Feedback', [
            'booking' => $booking,
            'branch' => $booking->branch,
            'existingFeedback' => GuestFeedback::where('booking_id', $booking->id)->latest('id')->first(),
        ]);
    }

    public function submitFeedback(Request $request, string $token)
    {
        $booking = Booking::with(['guest', 'branch', 'bookingRooms.room'])->where('feedback_token', $token)->firstOrFail();

        $data = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'issue_tags' => ['nullable', 'array'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        $redirectToGoogle = $data['rating'] >= 4 && ! empty($booking->branch?->google_review_url);
        $roomNumber = $booking->bookingRooms->first()?->room?->room_number;
        $isLow = $data['rating'] <= 3;

        GuestFeedback::create([
            'organization_id' => $booking->organization_id,
            'branch_id' => $booking->branch_id,
            'booking_id' => $booking->id,
            'guest_name' => $booking->guest?->name ?? 'Guest',
            'room_number' => $roomNumber,
            'rating' => $data['rating'],
            'issue_tags' => $data['issue_tags'] ?? [],
            'comment' => $data['comment'] ?? null,
            'redirected_to_google' => $redirectToGoogle,
            'resolution_status' => $isLow ? 'NEEDS_FOLLOWUP' : 'RESOLVED',
            'submitted_at' => now(),
        ]);

        if ($isLow) {
            StaffNotification::emit([
                'organization_id' => $booking->organization_id,
                'branch_id' => $booking->branch_id,
                'target_roles' => ['owner'],
                'event_type' => 'CONCIERGE_APPROVAL',
                'title' => "Private Recovery Alert: {$data['rating']}★ Rating · Room " . ($roomNumber ?? '—'),
                'message' => ($booking->guest?->name ?? 'Guest') . ': ' . ($data['comment'] ?: implode(', ', $data['issue_tags'] ?? ['Needs follow-up'])),
                'room_number' => $roomNumber,
                'entity_type' => 'feedback',
                'entity_id' => $booking->id,
                'redirect_url' => '/dashboard/reports/reviews',
            ]);
        }

        return back()->with('success', $redirectToGoogle
            ? 'Thank you for the wonderful rating!'
            : 'Thank you for your honest feedback! Our manager will review this privately.');
    }

    public function publicInvoice(string $token)
    {
        $invoice = Invoice::with(['booking.guest', 'booking.folioCharges', 'booking.payments', 'booking.bookingRooms.room', 'branch'])
            ->where('share_token', $token)
            ->firstOrFail();

        return Inertia::render('Print/Invoice', [
            'invoice' => $invoice,
            'isPublic' => true,
        ]);
    }
}
