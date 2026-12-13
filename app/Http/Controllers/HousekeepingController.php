<?php

namespace App\Http\Controllers;

use App\Models\LostFound;
use App\Models\MaintenanceTicket;
use App\Models\Room;
use App\Models\StaffNotification;
use App\Models\User;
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

        $tickets = MaintenanceTicket::with(['room', 'assignee'])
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

        return Inertia::render('Housekeeping/Index', [
            'rooms' => $rooms,
            'tickets' => $tickets,
            'lostFounds' => $lostFounds,
            'staff' => $staff,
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

        MaintenanceTicket::create([
            ...$data,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'status' => 'open',
            'repair_cost' => $data['repair_cost'] ?? 0,
            'reported_at' => now(),
        ]);

        if ($data['priority'] === 'high') {
            Room::where('id', $data['room_id'])->update(['status' => 'maintenance']);
        }

        return back()->with('success', 'Maintenance ticket created.');
    }

    public function updateTicket(Request $request, MaintenanceTicket $ticket)
    {
        abort_unless($ticket->organization_id === $request->user()->organization_id, 403);

        $data = $request->validate([
            'status' => ['required', 'in:open,in_progress,fixed'],
            'repair_cost' => ['nullable', 'numeric', 'min:0'],
        ]);

        $ticket->update([
            'status' => $data['status'],
            'repair_cost' => $data['repair_cost'] ?? $ticket->repair_cost,
            'fixed_at' => $data['status'] === 'fixed' ? now() : null,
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
