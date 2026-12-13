<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\BookingRoom;
use App\Models\FolioCharge;
use App\Models\Guest;
use App\Models\Invoice;
use App\Models\Room;
use App\Models\RoomCategory;
use App\Models\StaffNotification;
use App\Support\TenantContext;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class BookingController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $bookings = Booking::with(['guest', 'bookingRooms.room', 'bookingRooms.category', 'invoice'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        $availableRooms = Room::with('category')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->where('status', 'available')
            ->orderBy('room_number')
            ->get();

        $categories = RoomCategory::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get();

        return Inertia::render('Bookings/Index', [
            'bookings' => $bookings,
            'availableRooms' => $availableRooms,
            'categories' => $categories,
        ]);
    }

    public function storeGroup(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'group_name' => ['required', 'string', 'max:150'],
            'contact_name' => ['required', 'string', 'max:120'],
            'mobile' => ['required', 'string', 'max:20'],
            'company_name' => ['nullable', 'string', 'max:150'],
            'company_gstin' => ['nullable', 'string', 'max:20'],
            'check_in_date' => ['required', 'date'],
            'check_out_date' => ['required', 'date', 'after:check_in_date'],
            'meal_plan' => ['required', 'in:EP,CP,MAP,AP'],
            'room_ids' => ['required', 'array', 'min:1'],
            'room_ids.*' => ['exists:rooms,id'],
        ]);

        $nights = max(1, Carbon::parse($data['check_in_date'])->diffInDays(Carbon::parse($data['check_out_date'])));

        DB::transaction(function () use ($user, $branch, $data, $nights) {
            $guest = Guest::updateOrCreate(
                ['organization_id' => $user->organization_id, 'branch_id' => $branch->id, 'mobile' => $data['mobile']],
                ['name' => $data['contact_name']]
            );

            $booking = Booking::create([
                'organization_id' => $user->organization_id,
                'branch_id' => $branch->id,
                'booking_number' => 'GRP-' . date('Y') . '-' . random_int(1000, 9999),
                'guest_id' => $guest->id,
                'group_name' => $data['group_name'],
                'company_name' => $data['company_name'] ?? null,
                'company_gstin' => $data['company_gstin'] ?? null,
                'is_group' => true,
                'source' => 'reservation',
                'meal_plan' => $data['meal_plan'],
                'check_in_date' => $data['check_in_date'],
                'check_out_date' => $data['check_out_date'],
                'status' => 'confirmed',
                'adults' => count($data['room_ids']) * 2,
                'pre_checkin_token' => Str::random(32),
                'feedback_token' => Str::random(32),
                'created_by' => $user->id,
            ]);

            $rooms = Room::with('category')->whereIn('id', $data['room_ids'])->get();
            foreach ($rooms as $room) {
                $mealAddon = (float) ($room->category->meal_plans[$data['meal_plan']] ?? 0);
                $tariff = (float) $room->category->base_rate + $mealAddon;

                BookingRoom::create([
                    'organization_id' => $user->organization_id,
                    'branch_id' => $room->branch_id,
                    'booking_id' => $booking->id,
                    'room_id' => $room->id,
                    'room_category_id' => $room->room_category_id,
                    'tariff_per_night' => $tariff,
                    'status' => 'reserved',
                ]);

                $room->update(['status' => 'reserved']);

                $amount = $tariff * $nights;
                $gstRate = TenantContext::roomGstRate($tariff);
                $gstAmount = round($amount * ($gstRate / 100), 2);

                FolioCharge::create([
                    'organization_id' => $user->organization_id,
                    'branch_id' => $room->branch_id,
                    'booking_id' => $booking->id,
                    'room_id' => $room->id,
                    'category' => 'room',
                    'description' => "Group Room {$room->room_number} ({$nights} Nights)",
                    'quantity' => $nights,
                    'unit_price' => $tariff,
                    'amount' => $amount,
                    'gst_rate' => $gstRate,
                    'gst_amount' => $gstAmount,
                    'service_charge_amount' => 0,
                    'total_amount' => $amount + $gstAmount,
                    'charged_at' => now(),
                    'created_by' => $user->id,
                ]);
            }
        });

        return back()->with('success', 'Group booking created and rooms reserved.');
    }

    public function confirmQrRequest(Request $request, Booking $booking)
    {
        $user = $request->user();
        abort_unless($booking->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'room_id' => ['required', 'exists:rooms,id'],
            'advance_paid' => ['nullable', 'numeric', 'min:0'],
        ]);

        $room = Room::with('category')->findOrFail($data['room_id']);
        $nights = max(1, $booking->check_in_date->diffInDays($booking->check_out_date));
        $tariff = (float) $room->category->base_rate;

        DB::transaction(function () use ($user, $booking, $room, $nights, $tariff, $data) {
            $booking->bookingRooms()->update([
                'room_id' => $room->id,
                'tariff_per_night' => $tariff,
            ]);
            $room->update(['status' => 'reserved']);

            $amount = $tariff * $nights;
            $gstRate = TenantContext::roomGstRate($tariff);
            $gstAmount = round($amount * ($gstRate / 100), 2);

            FolioCharge::create([
                'organization_id' => $user->organization_id,
                'branch_id' => $booking->branch_id,
                'booking_id' => $booking->id,
                'room_id' => $room->id,
                'category' => 'room',
                'description' => "Room {$room->room_number} Tariff ({$nights} Nights)",
                'quantity' => $nights,
                'unit_price' => $tariff,
                'amount' => $amount,
                'gst_rate' => $gstRate,
                'gst_amount' => $gstAmount,
                'service_charge_amount' => 0,
                'total_amount' => $amount + $gstAmount,
                'charged_at' => now(),
                'created_by' => $user->id,
            ]);

            $booking->update([
                'status' => 'confirmed',
                'advance_paid' => $data['advance_paid'] ?? 0,
            ]);
        });

        StaffNotification::acknowledgeEntity('booking', $booking->id, $user->id);

        return back()->with('success', "QR Request {$booking->booking_number} confirmed for Room {$room->room_number}.");
    }

    public function bulkCheckOutGroup(Request $request, Booking $booking)
    {
        $user = $request->user();
        abort_unless($booking->organization_id === $user->organization_id, 403);

        $invoice = DB::transaction(function () use ($booking) {
            $charges = $booking->folioCharges()->get();
            $roomSub = $charges->where('category', 'room')->sum('amount');
            $fbSub = $charges->where('category', 'fb')->sum('amount');
            $otherSub = $charges->whereNotIn('category', ['room', 'fb'])->sum('amount');
            $totalGst = $charges->sum('gst_amount');
            $serviceCharge = $charges->sum('service_charge_amount');
            $grandTotal = max(0, $charges->sum('total_amount') - $booking->discount_amount);
            $paid = (float) $booking->payments()->sum('amount');
            $due = max(0, round($grandTotal - $paid, 2));

            $invoice = Invoice::create([
                'organization_id' => $booking->organization_id,
                'branch_id' => $booking->branch_id,
                'booking_id' => $booking->id,
                'invoice_number' => 'GRP-INV-' . random_int(10000, 99999),
                'type' => 'tax_invoice',
                'room_subtotal' => $roomSub,
                'fb_subtotal' => $fbSub,
                'other_subtotal' => $otherSub,
                'discount_amount' => $booking->discount_amount,
                'cgst_amount' => round($totalGst / 2, 2),
                'sgst_amount' => round($totalGst / 2, 2),
                'service_charge_amount' => $serviceCharge,
                'grand_total' => round($grandTotal, 2),
                'paid_amount' => round($paid, 2),
                'balance_due' => $due,
                'status' => $due <= 0 ? 'paid' : 'pending_balance',
                'share_token' => Str::random(32),
                'issued_at' => now(),
            ]);

            $booking->update(['status' => 'checked_out', 'actual_check_out_at' => now()]);
            foreach ($booking->bookingRooms as $br) {
                $br->update(['status' => 'checked_out']);
                $br->room?->update(['status' => 'dirty']);
            }

            return $invoice;
        });

        return redirect()->route('invoices.show', $invoice->id)->with('success', 'Consolidated Corporate GST Invoice generated.');
    }
}
