<?php

namespace App\Http\Controllers;

use App\Models\ApprovalRequest;
use App\Models\Branch;
use App\Models\CashDrawerShift;
use App\Models\Invoice;
use App\Models\StaffNotification;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;

class BillingController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $invoices = Invoice::with(['booking.guest', 'booking.bookingRooms.room', 'branch'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        return Inertia::render('Billing/Index', [
            'invoices' => $invoices,
            'appUrl' => config('app.url'),
        ]);
    }

    public function showInvoice(Request $request, Invoice $invoice)
    {
        abort_unless($invoice->organization_id === $request->user()->organization_id, 403);
        $invoice->load(['booking.guest', 'booking.folioCharges', 'booking.payments', 'booking.bookingRooms.room', 'branch']);

        return Inertia::render('Print/Invoice', [
            'invoice' => $invoice,
        ]);
    }

    public function cashDrawer(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $shifts = CashDrawerShift::with('user')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        $activeShift = $shifts->firstWhere('status', 'open');

        return Inertia::render('CashDrawer/Index', [
            'shifts' => $shifts,
            'activeShift' => $activeShift,
        ]);
    }

    public function openShift(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'opening_cash' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
        ]);

        CashDrawerShift::create([
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'user_id' => $user->id,
            'opening_cash' => $data['opening_cash'],
            'expected_cash' => $data['opening_cash'],
            'status' => 'open',
            'opened_at' => now(),
            'notes' => $data['notes'] ?? null,
        ]);

        return back()->with('success', 'Cash drawer shift opened.');
    }

    public function closeShift(Request $request, CashDrawerShift $shift)
    {
        abort_unless($shift->organization_id === $request->user()->organization_id, 403);

        $data = $request->validate([
            'closing_cash' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
        ]);

        $variance = round($data['closing_cash'] - $shift->expected_cash, 2);

        $shift->update([
            'closing_cash' => $data['closing_cash'],
            'variance' => $variance,
            'status' => 'closed',
            'closed_at' => now(),
            'notes' => $data['notes'] ?? $shift->notes,
        ]);

        return back()->with('success', 'Shift closed. Variance recorded.');
    }

    public function approvals(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $approvals = ApprovalRequest::with(['booking.guest', 'requester', 'reviewer'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        return Inertia::render('Approvals/Index', [
            'approvals' => $approvals,
        ]);
    }

    public function reviewApproval(Request $request, ApprovalRequest $approval)
    {
        $user = $request->user();
        abort_unless($approval->organization_id === $user->organization_id && $user->role === 'owner', 403);

        $data = $request->validate([
            'decision' => ['required', 'in:approved,rejected'],
        ]);

        $approval->update([
            'status' => $data['decision'],
            'reviewed_by' => $user->id,
            'reviewed_at' => now(),
        ]);

        StaffNotification::acknowledgeEntity('approval', $approval->id, $user->id);

        if ($approval->booking) {
            $approval->booking->update([
                'discount_status' => $data['decision'],
                'discount_amount' => $data['decision'] === 'approved' ? $approval->requested_value : 0,
            ]);
        }

        return back()->with('success', "Request {$data['decision']}.");
    }
}
