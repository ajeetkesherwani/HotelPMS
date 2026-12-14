<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\FolioCharge;
use App\Models\GuestFeedback;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Room;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ReportsController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $charges = FolioCharge::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get();

        $payments = Payment::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get();

        $bookings = Booking::with(['guest', 'bookingRooms.room'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        $rooms = Room::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get();

        $feedbacks = GuestFeedback::with('booking')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        $totalRooms = max(1, $rooms->count());
        $occupiedRooms = $rooms->where('status', 'occupied')->count();

        $revenueBreakdown = [
            'room' => round($charges->where('category', 'room')->sum('total_amount'), 2),
            'fb' => round($charges->where('category', 'fb')->sum('total_amount'), 2),
            'extra' => round($charges->whereNotIn('category', ['room', 'fb'])->sum('total_amount'), 2),
            'total_gst' => round($charges->sum('gst_amount'), 2),
        ];

        $paymentModes = [
            'upi' => round($payments->where('mode', 'upi')->sum('amount'), 2),
            'cash' => round($payments->where('mode', 'cash')->sum('amount'), 2),
            'card' => round($payments->where('mode', 'card')->sum('amount'), 2),
            'bank_transfer' => round($payments->where('mode', 'bank_transfer')->sum('amount'), 2),
        ];

        $sourceSplit = $bookings->groupBy('source')->map->count();

        $range = $request->query('range', 'this_month');
        $category = $request->query('category', 'all');
        $staffSlaAnalytics = \App\Services\StaffTaskService::computeStaffAnalytics(
            $user->organization_id,
            $branchIds,
            $range,
            $category
        );

        return Inertia::render('Reports/Index', [
            'occupancyPct' => round(($occupiedRooms / $totalRooms) * 100),
            'totalRooms' => $rooms->count(),
            'occupiedRooms' => $occupiedRooms,
            'revenueBreakdown' => $revenueBreakdown,
            'paymentModes' => $paymentModes,
            'sourceSplit' => $sourceSplit,
            'bookings' => $bookings,
            'feedbacks' => $feedbacks,
            'staffSlaAnalytics' => $staffSlaAnalytics,
            'slaFilters' => ['range' => $range, 'category' => $category],
        ]);
    }

    public function exportGstr1(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $invoices = Invoice::with(['booking.guest', 'branch'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get();

        $rows = ["Invoice Number,Date,Guest/Company,Company GSTIN,Branch GSTIN,Taxable Value,CGST,SGST,Service Charge,Grand Total,Status"];
        foreach ($invoices as $inv) {
            $taxable = $inv->room_subtotal + $inv->fb_subtotal + $inv->other_subtotal - $inv->discount_amount;
            $party = $inv->booking?->company_name ?: ($inv->booking?->guest?->name ?? 'Guest');
            $gstin = $inv->booking?->company_gstin ?? 'URP';
            $rows[] = implode(',', [
                $inv->invoice_number,
                $inv->issued_at->format('Y-m-d'),
                '"' . str_replace('"', '""', $party) . '"',
                $gstin,
                $inv->branch?->gstin ?? '',
                $taxable,
                $inv->cgst_amount,
                $inv->sgst_amount,
                $inv->service_charge_amount,
                $inv->grand_total,
                $inv->status,
            ]);
        }

        return response(implode("\n", $rows), 200, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="GSTR1-Hotel-Invoices.csv"',
        ]);
    }

    public function exportFormC(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $foreignBookings = Booking::with(['guest', 'bookingRooms.room', 'branch'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->whereHas('guest', fn ($q) => $q->where('is_foreigner', true))
            ->get();

        $rows = ["Booking No,Guest Name,Nationality,Passport No,Visa No,Arrival in India,Hotel Check-In,Room No,Mobile,Email"];
        foreach ($foreignBookings as $b) {
            $g = $b->guest;
            $roomNo = $b->bookingRooms->pluck('room.room_number')->filter()->implode('/');
            $rows[] = implode(',', [
                $b->booking_number,
                '"' . ($g->name ?? '') . '"',
                $g->nationality ?? '',
                $g->passport_number ?? '',
                $g->visa_number ?? '',
                $g->arrival_in_india_date?->format('Y-m-d') ?? '',
                $b->check_in_date->format('Y-m-d'),
                $roomNo,
                $g->mobile ?? '',
                $g->email ?? '',
            ]);
        }

        return response(implode("\n", $rows), 200, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="Form-C-Foreign-Guests.csv"',
        ]);
    }

    public function reviews(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $totalCheckouts = Booking::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->where('status', 'checked_out')
            ->count();

        $feedbacks = GuestFeedback::with(['booking.guest'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        $totalReviews = $feedbacks->count();
        $avgRating = $totalReviews > 0 ? round($feedbacks->avg('rating'), 2) : 0;
        $googleRoutedCount = $feedbacks->where('redirected_to_google', true)->count();

        return Inertia::render('Reports/Reviews', [
            'totalCheckouts' => $totalCheckouts,
            'totalReviews' => $totalReviews,
            'avgRating' => $avgRating,
            'googleRoutedCount' => $googleRoutedCount,
            'feedbacks' => $feedbacks,
        ]);
    }

    public function resolveFeedback(Request $request, GuestFeedback $feedback)
    {
        abort_unless($feedback->organization_id === $request->user()->organization_id, 403);

        $data = $request->validate([
            'manager_note' => ['nullable', 'string', 'max:1000'],
        ]);

        $feedback->update([
            'resolution_status' => 'RESOLVED',
            'manager_note' => $data['manager_note'] ?? $feedback->manager_note,
        ]);

        return back()->with('success', 'Feedback marked as RESOLVED.');
    }
}
