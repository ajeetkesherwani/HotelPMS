<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\FolioCharge;
use App\Models\ServiceRequest;
use App\Models\StaffNotification;
use App\Models\User;
use App\Services\StaffTaskService;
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

        $requests = ServiceRequest::with(['room', 'booking.guest', 'assignee', 'assignedBy'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        $onDutyStaff = StaffTaskService::getOnDutyStaffWithWorkload($user->organization_id, $branchIds);

        return Inertia::render('RoomService/Index', [
            'requests' => $requests,
            'onDutyStaff' => $onDutyStaff,
        ]);
    }

    public function assign(Request $request, ServiceRequest $serviceRequest)
    {
        $user = $request->user();
        abort_unless($serviceRequest->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'assigned_to' => ['required', 'exists:users,id'],
        ]);

        $staff = User::where('organization_id', $user->organization_id)->findOrFail($data['assigned_to']);

        $serviceRequest->update([
            'assigned_to' => $staff->id,
            'assigned_by_user_id' => $user->id,
            'assigned_at' => now(),
            'escalation_level' => 0,
            'last_alerted_at' => now(),
            'is_escalated_to_reception' => false,
            'pass_reason' => null,
        ]);

        StaffNotification::acknowledgeEntity('service_request', $serviceRequest->id, $user->id);

        $serviceRequest->loadMissing('room');
        StaffNotification::emit([
            'organization_id' => $serviceRequest->organization_id,
            'branch_id' => $serviceRequest->branch_id,
            'target_roles' => [$staff->role],
            'event_type' => 'TASK_ASSIGNED',
            'title' => "Assigned to {$staff->name} · Room {$serviceRequest->room?->room_number}",
            'message' => ucfirst(str_replace('_', ' ', $serviceRequest->type)) . ' request assigned.',
            'room_number' => $serviceRequest->room?->room_number,
            'entity_type' => 'service_request',
            'entity_id' => $serviceRequest->id,
            'redirect_url' => "/room-service?highlight={$serviceRequest->id}",
        ]);

        return back()->with('success', "Task assigned to {$staff->name}.");
    }

    public function claim(Request $request, ServiceRequest $serviceRequest)
    {
        $user = $request->user();
        abort_unless($serviceRequest->organization_id === $user->organization_id, 403);

        $serviceRequest->update([
            'assigned_to' => $user->id,
            'assigned_by_user_id' => $user->id,
            'assigned_at' => $serviceRequest->assigned_at ?? now(),
            'started_at' => $serviceRequest->started_at ?? now(),
            'status' => $serviceRequest->status === 'new' ? 'on_the_way' : $serviceRequest->status,
        ]);

        StaffNotification::acknowledgeEntity('service_request', $serviceRequest->id, $user->id);

        return back()->with('success', 'Task claimed and started.');
    }

    public function passTask(Request $request, ServiceRequest $serviceRequest)
    {
        $user = $request->user();
        abort_unless($serviceRequest->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'reason' => ['required', 'string', 'max:200'],
        ]);

        $serviceRequest->update([
            'assigned_to' => null,
            'assigned_by_user_id' => null,
            'assigned_at' => null,
            'started_at' => null,
            'status' => 'new',
            'escalation_level' => 0,
            'pass_reason' => $data['reason'],
        ]);

        $serviceRequest->loadMissing('room');
        $roomNo = $serviceRequest->room?->room_number ?? '?';

        StaffNotification::emit([
            'organization_id' => $serviceRequest->organization_id,
            'branch_id' => $serviceRequest->branch_id,
            'target_roles' => ['front_desk', 'owner'],
            'event_type' => 'CONCIERGE_APPROVAL',
            'title' => "Task Passed by {$user->name} · Room {$roomNo}",
            'message' => "Reason: {$data['reason']}. Needs immediate reassignment.",
            'room_number' => $roomNo,
            'entity_type' => 'service_request',
            'entity_id' => $serviceRequest->id,
            'redirect_url' => "/room-service?highlight={$serviceRequest->id}",
        ]);

        return back()->with('success', 'Task returned to Front Desk.');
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

        $isStarting = in_array($data['status'], ['in_progress', 'on_the_way'], true);
        $isCompleting = in_array($data['status'], ['delivered', 'done'], true);
        $now = now();
        $createdAt = $serviceRequest->requested_at ?? $serviceRequest->created_at;
        $slaMinutes = (int) ($serviceRequest->sla_target_minutes ?: 20);
        $breached = $serviceRequest->is_sla_breached || ($isCompleting && $createdAt && $createdAt->diffInMinutes($now) > $slaMinutes);

        $serviceRequest->update([
            'status' => $data['status'],
            'assigned_to' => $serviceRequest->assigned_to ?? $user->id,
            'assigned_at' => $serviceRequest->assigned_at ?? $now,
            'started_at' => $serviceRequest->started_at ?? ($isStarting || $isCompleting ? $now : null),
            'completed_at' => $data['status'] === 'done' ? $now : ($data['status'] === 'delivered' ? ($serviceRequest->completed_at ?? $now) : null),
            'is_sla_breached' => $breached,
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
