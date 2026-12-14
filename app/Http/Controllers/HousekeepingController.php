<?php

namespace App\Http\Controllers;

use App\Models\LostFound;
use App\Models\MaintenanceTicket;
use App\Models\Room;
use App\Models\ServiceRequest;
use App\Models\StaffNotification;
use App\Models\User;
use App\Services\StaffTaskService;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;

class HousekeepingController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);

        $rooms = Room::with('category')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->orderBy('floor')
            ->orderBy('room_number')
            ->get();

        $tickets = MaintenanceTicket::with(['room', 'assignee', 'assignedBy'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        $lostFounds = LostFound::with('room')
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->latest('id')
            ->get();

        $staff = User::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get(['id', 'name', 'role']);

        $onDutyStaff = StaffTaskService::getOnDutyStaffWithWorkload($user->organization_id, $branchIds);

        $myServiceRequests = ServiceRequest::with(['room', 'booking.guest'])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->where('assigned_to', $user->id)
            ->whereNotIn('status', ['done'])
            ->latest('id')
            ->get();

        return Inertia::render('Housekeeping/Index', [
            'rooms' => $rooms,
            'tickets' => $tickets,
            'lostFounds' => $lostFounds,
            'staff' => $staff,
            'onDutyStaff' => $onDutyStaff,
            'myServiceRequests' => $myServiceRequests,
        ]);
    }

    public function markRoomClean(Request $request, Room $room)
    {
        abort_unless($room->organization_id === $request->user()->organization_id, 403);
        $room->update([
            'status' => $room->status === 'dirty' ? 'available' : $room->status,
            'housekeeping_preference' => 'normal',
        ]);
        StaffNotification::acknowledgeEntity('room', $room->id, $request->user()->id);

        return back()->with('success', "Room {$room->room_number} marked Clean & Ready.");
    }

    public function storeTicket(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'room_id' => ['required', 'exists:rooms,id'],
            'title' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string'],
            'priority' => ['required', 'in:low,medium,high'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'repair_cost' => ['nullable', 'numeric', 'min:0'],
        ]);

        $slaMinutes = StaffTaskService::slaTargetForType($branch, 'maintenance');

        $ticket = MaintenanceTicket::create([
            ...$data,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'status' => 'open',
            'repair_cost' => $data['repair_cost'] ?? 0,
            'reported_at' => now(),
            'assigned_by_user_id' => ! empty($data['assigned_to']) ? $user->id : null,
            'assigned_at' => ! empty($data['assigned_to']) ? now() : null,
            'sla_target_minutes' => $slaMinutes,
        ]);

        if (empty($data['assigned_to'])) {
            StaffTaskService::autoAssignMaintenanceTicket($ticket);
        }

        if ($data['priority'] === 'high') {
            Room::where('id', $data['room_id'])->update(['status' => 'maintenance']);
        }

        return back()->with('success', 'Maintenance ticket created.');
    }

    public function assignTicket(Request $request, MaintenanceTicket $ticket)
    {
        $user = $request->user();
        abort_unless($ticket->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'assigned_to' => ['required', 'exists:users,id'],
        ]);

        $staff = User::where('organization_id', $user->organization_id)->findOrFail($data['assigned_to']);

        $ticket->update([
            'assigned_to' => $staff->id,
            'assigned_by_user_id' => $user->id,
            'assigned_at' => now(),
            'escalation_level' => 0,
            'last_alerted_at' => now(),
            'is_escalated_to_reception' => false,
            'pass_reason' => null,
        ]);

        StaffNotification::acknowledgeEntity('maintenance_ticket', $ticket->id, $user->id);

        return back()->with('success', "Ticket assigned to {$staff->name}.");
    }

    public function claimTicket(Request $request, MaintenanceTicket $ticket)
    {
        $user = $request->user();
        abort_unless($ticket->organization_id === $user->organization_id, 403);

        $ticket->update([
            'assigned_to' => $user->id,
            'assigned_by_user_id' => $user->id,
            'assigned_at' => $ticket->assigned_at ?? now(),
            'started_at' => $ticket->started_at ?? now(),
            'status' => $ticket->status === 'open' ? 'in_progress' : $ticket->status,
        ]);

        StaffNotification::acknowledgeEntity('maintenance_ticket', $ticket->id, $user->id);

        return back()->with('success', 'Maintenance ticket claimed.');
    }

    public function passTicket(Request $request, MaintenanceTicket $ticket)
    {
        $user = $request->user();
        abort_unless($ticket->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'reason' => ['required', 'string', 'max:200'],
        ]);

        $ticket->update([
            'assigned_to' => null,
            'assigned_by_user_id' => null,
            'assigned_at' => null,
            'started_at' => null,
            'status' => 'open',
            'escalation_level' => 0,
            'pass_reason' => $data['reason'],
        ]);

        $ticket->loadMissing('room');
        $roomNo = $ticket->room?->room_number ?? '?';

        StaffNotification::emit([
            'organization_id' => $ticket->organization_id,
            'branch_id' => $ticket->branch_id,
            'target_roles' => ['front_desk', 'owner'],
            'event_type' => 'CONCIERGE_APPROVAL',
            'title' => "Ticket Passed by {$user->name} · Room {$roomNo}",
            'message' => "{$ticket->title} — Reason: {$data['reason']}",
            'room_number' => $roomNo,
            'entity_type' => 'maintenance_ticket',
            'entity_id' => $ticket->id,
            'redirect_url' => '/housekeeping',
        ]);

        return back()->with('success', 'Maintenance ticket returned to Front Desk.');
    }

    public function updateTicket(Request $request, MaintenanceTicket $ticket)
    {
        abort_unless($ticket->organization_id === $request->user()->organization_id, 403);

        $data = $request->validate([
            'status' => ['required', 'in:open,in_progress,fixed'],
            'repair_cost' => ['nullable', 'numeric', 'min:0'],
        ]);

        $now = now();
        $createdAt = $ticket->reported_at ?? $ticket->created_at;
        $slaMinutes = (int) ($ticket->sla_target_minutes ?: 45);
        $breached = $ticket->is_sla_breached || ($data['status'] === 'fixed' && $createdAt && $createdAt->diffInMinutes($now) > $slaMinutes);

        $ticket->update([
            'status' => $data['status'],
            'repair_cost' => $data['repair_cost'] ?? $ticket->repair_cost,
            'assigned_to' => $ticket->assigned_to ?? $request->user()->id,
            'assigned_at' => $ticket->assigned_at ?? $now,
            'started_at' => $ticket->started_at ?? ($data['status'] !== 'open' ? $now : null),
            'fixed_at' => $data['status'] === 'fixed' ? $now : null,
            'is_sla_breached' => $breached,
        ]);

        if ($data['status'] === 'fixed' && $ticket->room?->status === 'maintenance') {
            $ticket->room->update(['status' => 'dirty']);
        }

        return back()->with('success', 'Ticket updated.');
    }

    public function storeLostFound(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'room_id' => ['nullable', 'exists:rooms,id'],
            'item_name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'storage_location' => ['nullable', 'string', 'max:120'],
            'found_date' => ['required', 'date'],
        ]);

        LostFound::create([
            ...$data,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'status' => 'stored',
        ]);

        return back()->with('success', 'Lost & Found item logged.');
    }

    public function returnLostFound(Request $request, LostFound $lostFound)
    {
        abort_unless($lostFound->organization_id === $request->user()->organization_id, 403);

        $data = $request->validate([
            'claimant_name' => ['required', 'string', 'max:120'],
            'claimant_mobile' => ['required', 'string', 'max:20'],
        ]);

        $lostFound->update([
            ...$data,
            'status' => 'returned',
            'returned_at' => now(),
        ]);

        return back()->with('success', 'Item marked as Returned.');
    }
}
