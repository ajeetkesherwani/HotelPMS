<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\FolioCharge;
use App\Models\ServiceRequest;
use App\Models\StaffNotification;
use App\Services\WebPushService;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ServiceRequestController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $requests = ServiceRequest::with(['room', 'booking.guest', 'assignee'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        return Inertia::render('RoomService/Index', [
            'requests' => $requests,
        ]);
    }

    public function updateStatus(Request $request, ServiceRequest $serviceRequest)
    {
        $user = $request->user();
        abort_unless($serviceRequest->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'status' => ['required', 'in:new,in_progress,on_the_way,delivered,done'],
        ]);

        // When moving to delivered/done and it has a billable amount, post to folio if not already posted
        if (in_array($data['status'], ['delivered', 'done'], true)
            && ! in_array($serviceRequest->status, ['delivered', 'done'], true)
            && $serviceRequest->total_amount > 0
            && $serviceRequest->booking_id) {
            $branch = Branch::find($serviceRequest->branch_id);
            $amount = (float) $serviceRequest->total_amount;
            $gstRate = (float) ($branch?->fb_gst_rate ?? 5);
            $serviceCharge = round($amount * (($branch?->fb_service_charge_rate ?? 5) / 100), 2);
            $gstAmount = round($amount * ($gstRate / 100), 2);

            $summary = collect($serviceRequest->items ?? [])
                ->map(fn ($item) => "{$item['qty']}x {$item['name']}")
                ->implode(', ');

            FolioCharge::create([
                'organization_id' => $user->organization_id,
                'branch_id' => $serviceRequest->branch_id,
                'booking_id' => $serviceRequest->booking_id,
                'room_id' => $serviceRequest->room_id,
                'category' => $serviceRequest->type === 'food' ? 'fb' : 'other',
                'description' => ($serviceRequest->kot_number ? "[{$serviceRequest->kot_number}] " : '') . ($summary ?: 'Room Service'),
                'quantity' => 1,
                'unit_price' => $amount,
                'amount' => $amount,
                'gst_rate' => $gstRate,
                'gst_amount' => $gstAmount,
                'service_charge_amount' => $serviceCharge,
                'total_amount' => $amount + $gstAmount + $serviceCharge,
                'charged_at' => now(),
                'created_by' => $user->id,
            ]);
        }

        $serviceRequest->update([
            'status' => $data['status'],
            'assigned_to' => $serviceRequest->assigned_to ?? $user->id,
            'completed_at' => $data['status'] === 'done' ? now() : null,
        ]);

        if ($data['status'] !== 'new') {
            StaffNotification::acknowledgeEntity('service_request', $serviceRequest->id, $user->id);
        }

        if ($serviceRequest->booking_id) {
            $serviceRequest->loadMissing('room');
            $roomNo = $serviceRequest->room?->room_number ?? '';
            $statusMsg = match ($data['status']) {
                'in_progress' => "Room {$roomNo}: Your {$serviceRequest->type} request is now in progress / kitchen!",
                'on_the_way' => "Room {$roomNo}: Your {$serviceRequest->type} order is on the way!",
                'delivered' => "Room {$roomNo}: Your {$serviceRequest->type} order has been delivered.",
                'done' => "Room {$roomNo}: Your request is complete.",
                default => "Room {$roomNo}: Request status updated.",
            };
            app(WebPushService::class)->notifyGuestBooking($serviceRequest->booking_id, [
                'title' => 'AtithiPMS Live Update',
                'body' => $statusMsg,
                'url' => "/g/room/{$serviceRequest->room_id}",
                'tag' => "sr-{$serviceRequest->id}",
                'vibrate' => [200, 100, 200],
            ]);
        }

        return back()->with('success', 'Service request updated.');
    }

    public function printKot(Request $request, ServiceRequest $serviceRequest)
    {
        abort_unless($serviceRequest->organization_id === $request->user()->organization_id, 403);
        $serviceRequest->load(['room', 'booking.guest']);

        return Inertia::render('Print/Kot', [
            'serviceRequest' => $serviceRequest,
            'branch' => Branch::find($serviceRequest->branch_id),
        ]);
    }
}
