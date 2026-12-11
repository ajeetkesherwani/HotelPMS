<?php

namespace App\Http\Controllers;

use App\Models\AmenityItem;
use App\Models\Booking;
use App\Models\BookingRoom;
use App\Models\Branch;
use App\Models\Guest;
use App\Models\GuestFeedback;
use App\Models\Invoice;
use App\Models\MenuItem;
use App\Models\Room;
use App\Models\RoomCategory;
use App\Models\ServiceRequest;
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
        $verified = $booking && $request->session()->get("verified_room_{$room->id}") === $booking->id;

        $menuItems = MenuItem::where('branch_id', $room->branch_id)->where('is_available', true)->get();
        $amenities = AmenityItem::where('branch_id', $room->branch_id)->where('is_available', true)->get();
        $requests = $booking
            ? ServiceRequest::where('booking_id', $booking->id)->where('room_id', $room->id)->latest('id')->get()
            : collect();

        $folioTotal = $booking ? $booking->folioCharges->sum('total_amount') : 0;
        $paidTotal = $booking ? $booking->payments->sum('amount') : 0;

        return Inertia::render('Guest/RoomPortal', [
            'room' => $room,
            'branch' => $room->branch,
            'verified' => $verified,
            'hasActiveGuest' => (bool) $booking,
            'guestName' => $verified ? $booking->guest?->name : null,
            'bookingId' => $verified ? $booking->id : null,
            'menuItems' => $verified ? $menuItems : [],
            'amenities' => $verified ? $amenities : [],
            'requests' => $verified ? $requests : [],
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

        ServiceRequest::create([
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
        ]);

        return back()->with('success', 'Request sent to hotel team!');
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
            'accompanying_guests' => $data['accompanying_guests'] ?? [],
        ]);

        return back()->with('success', 'Online Pre-Check-in completed! Reception has been notified.');
    }

    public function feedback(string $token)
    {
        $booking = Booking::with(['guest', 'branch'])->where('feedback_token', $token)->firstOrFail();

        return Inertia::render('Guest/Feedback', [
            'booking' => $booking,
            'branch' => $booking->branch,
        ]);
    }

    public function submitFeedback(Request $request, string $token)
    {
        $booking = Booking::with(['guest', 'branch'])->where('feedback_token', $token)->firstOrFail();

        $data = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        $redirectToGoogle = $data['rating'] >= 4 && ! empty($booking->branch?->google_review_url);

        GuestFeedback::create([
            'organization_id' => $booking->organization_id,
            'branch_id' => $booking->branch_id,
            'booking_id' => $booking->id,
            'guest_name' => $booking->guest?->name ?? 'Guest',
            'rating' => $data['rating'],
            'comment' => $data['comment'] ?? null,
            'redirected_to_google' => $redirectToGoogle,
            'submitted_at' => now(),
        ]);

        if ($redirectToGoogle) {
            return Inertia::location($booking->branch->google_review_url);
        }

        return back()->with('success', 'Thank you for your feedback! Our management team will review it personally.');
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
