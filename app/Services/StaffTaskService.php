<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\MaintenanceTicket;
use App\Models\ServiceRequest;
use App\Models\StaffAttendance;
use App\Models\StaffNotification;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class StaffTaskService
{
    public static function slaTargetForType(?Branch $branch, string $type): int
    {
        if (! $branch) {
            return match ($type) {
                'amenity' => 10,
                'food' => 30,
                'housekeeping', 'bell_desk' => 25,
                'maintenance' => 45,
                default => 20,
            };
        }

        return match ($type) {
            'amenity' => (int) ($branch->sla_amenity_minutes ?: 10),
            'food' => (int) ($branch->sla_food_minutes ?: 30),
            'housekeeping', 'bell_desk' => (int) ($branch->sla_housekeeping_minutes ?: 25),
            'maintenance' => (int) ($branch->sla_maintenance_minutes ?: 45),
            default => 20,
        };
    }

    public static function getOnDutyStaffWithWorkload(int $organizationId, array $branchIds): array
    {
        $today = Carbon::today()->toDateString();

        $presentAttendances = StaffAttendance::where('organization_id', $organizationId)
            ->whereIn('branch_id', $branchIds)
            ->whereDate('date', $today)
            ->whereIn('status', ['present', 'half_day'])
            ->get()
            ->keyBy('user_id');

        $staffQuery = User::where('organization_id', $organizationId)
            ->whereIn('branch_id', $branchIds)
            ->where('role', '!=', 'owner');

        if ($presentAttendances->isNotEmpty()) {
            $staffQuery->whereIn('id', $presentAttendances->keys());
        }

        $staff = $staffQuery->get();

        $activeServiceCounts = ServiceRequest::where('organization_id', $organizationId)
            ->whereIn('branch_id', $branchIds)
            ->whereNotIn('status', ['done'])
            ->whereNotNull('assigned_to')
            ->selectRaw('assigned_to, count(*) as cnt')
            ->groupBy('assigned_to')
            ->pluck('cnt', 'assigned_to');

        $activeTicketCounts = MaintenanceTicket::where('organization_id', $organizationId)
            ->whereIn('branch_id', $branchIds)
            ->whereNotIn('status', ['fixed'])
            ->whereNotNull('assigned_to')
            ->selectRaw('assigned_to, count(*) as cnt')
            ->groupBy('assigned_to')
            ->pluck('cnt', 'assigned_to');

        return $staff->map(function (User $member) use ($presentAttendances, $activeServiceCounts, $activeTicketCounts) {
            $att = $presentAttendances->get($member->id);
            $activeCount = (int) ($activeServiceCounts[$member->id] ?? 0) + (int) ($activeTicketCounts[$member->id] ?? 0);

            return [
                'id' => $member->id,
                'name' => $member->name,
                'role' => $member->role,
                'staff_department' => $member->staff_department ?? $member->role,
                'assigned_floor' => $att?->assigned_floor ?? $member->assigned_floor,
                'shift' => $att?->shift ?? $member->shift,
                'active_tasks_count' => $activeCount,
            ];
        })
        ->sortBy('active_tasks_count')
        ->values()
        ->all();
    }

    public static function autoAssignServiceRequest(ServiceRequest $sr): void
    {
        $branch = Branch::find($sr->branch_id);
        if (! $branch || ! $branch->auto_assign_tasks) {
            return;
        }

        $sr->loadMissing('room');
        $roomFloor = $sr->room?->floor;
        $onDuty = collect(self::getOnDutyStaffWithWorkload($sr->organization_id, [$sr->branch_id]));

        if ($onDuty->isEmpty()) {
            return;
        }

        // Prefer staff assigned to that floor, otherwise least-busy staff
        $candidate = $onDuty->firstWhere('assigned_floor', $roomFloor) ?? $onDuty->first();
        if (! $candidate) {
            return;
        }

        $sr->update([
            'assigned_to' => $candidate['id'],
            'assigned_by_user_id' => null,
            'assigned_at' => now(),
        ]);

        StaffNotification::emit([
            'organization_id' => $sr->organization_id,
            'branch_id' => $sr->branch_id,
            'target_roles' => [$candidate['role']],
            'event_type' => 'TASK_ASSIGNED',
            'title' => "Auto-Assigned: Room {$sr->room?->room_number}",
            'message' => ucfirst(str_replace('_', ' ', $sr->type)) . " task assigned to {$candidate['name']}.",
            'room_number' => $sr->room?->room_number,
            'entity_type' => 'service_request',
            'entity_id' => $sr->id,
            'redirect_url' => "/room-service?highlight={$sr->id}",
        ]);
    }

    public static function autoAssignMaintenanceTicket(MaintenanceTicket $ticket): void
    {
        $branch = Branch::find($ticket->branch_id);
        if (! $branch || ! $branch->auto_assign_tasks) {
            return;
        }

        $ticket->loadMissing('room');
        $roomFloor = $ticket->room?->floor;
        $onDuty = collect(self::getOnDutyStaffWithWorkload($ticket->organization_id, [$ticket->branch_id]));

        if ($onDuty->isEmpty()) {
            return;
        }

        $candidate = $onDuty->firstWhere('assigned_floor', $roomFloor) ?? $onDuty->first();
        if (! $candidate) {
            return;
        }

        $ticket->update([
            'assigned_to' => $candidate['id'],
            'assigned_by_user_id' => null,
            'assigned_at' => now(),
        ]);
    }

    public static function computeStaffAnalytics(int $organizationId, array $branchIds, string $range = 'this_month', ?string $category = null): array
    {
        $start = match ($range) {
            'today' => Carbon::today(),
            'last_7_days' => Carbon::today()->subDays(6),
            default => Carbon::today()->startOfMonth(),
        };

        $srQuery = ServiceRequest::with(['assignee'])
            ->where('organization_id', $organizationId)
            ->whereIn('branch_id', $branchIds)
            ->where('requested_at', '>=', $start);

        if ($category && $category !== 'all' && $category !== 'maintenance') {
            $srQuery->where('type', $category);
        }

        $serviceRequests = ($category === 'maintenance') ? collect() : $srQuery->get();

        $mtQuery = MaintenanceTicket::with(['assignee'])
            ->where('organization_id', $organizationId)
            ->whereIn('branch_id', $branchIds)
            ->where('reported_at', '>=', $start);

        $tickets = ($category && $category !== 'all' && $category !== 'maintenance') ? collect() : $mtQuery->get();

        $allTasks = collect();
        foreach ($serviceRequests as $sr) {
            $created = $sr->requested_at ?? $sr->created_at;
            $completed = $sr->completed_at;
            $sla = (int) ($sr->sla_target_minutes ?: 20);
            $isDone = $sr->status === 'done';
            $elapsed = $created ? $created->diffInMinutes($completed ?? now()) : 0;
            $breached = $sr->is_sla_breached || ($elapsed > $sla);

            $allTasks->push([
                'staff_id' => $sr->assigned_to,
                'staff_name' => $sr->assignee?->name ?? 'Unassigned',
                'staff_role' => $sr->assignee?->role ?? 'staff',
                'response_mins' => ($sr->assigned_at && $sr->started_at) ? $sr->assigned_at->diffInMinutes($sr->started_at) : null,
                'completion_mins' => ($isDone && $created && $completed) ? $created->diffInMinutes($completed) : null,
                'is_done' => $isDone,
                'is_overdue' => ! $isDone && $breached,
                'is_escalated' => (bool) $sr->is_escalated_to_reception,
                'on_time' => $isDone ? ! $breached : null,
            ]);
        }

        foreach ($tickets as $tk) {
            $created = $tk->reported_at ?? $tk->created_at;
            $completed = $tk->fixed_at;
            $sla = (int) ($tk->sla_target_minutes ?: 45);
            $isDone = $tk->status === 'fixed';
            $elapsed = $created ? $created->diffInMinutes($completed ?? now()) : 0;
            $breached = $tk->is_sla_breached || ($elapsed > $sla);

            $allTasks->push([
                'staff_id' => $tk->assigned_to,
                'staff_name' => $tk->assignee?->name ?? 'Unassigned',
                'staff_role' => $tk->assignee?->role ?? 'staff',
                'response_mins' => ($tk->assigned_at && $tk->started_at) ? $tk->assigned_at->diffInMinutes($tk->started_at) : null,
                'completion_mins' => ($isDone && $created && $completed) ? $created->diffInMinutes($completed) : null,
                'is_done' => $isDone,
                'is_overdue' => ! $isDone && $breached,
                'is_escalated' => (bool) $tk->is_escalated_to_reception,
                'on_time' => $isDone ? ! $breached : null,
            ]);
        }

        $responseTimes = $allTasks->pluck('response_mins')->filter(fn ($v) => $v !== null);
        $completionTimes = $allTasks->pluck('completion_mins')->filter(fn ($v) => $v !== null);
        $completedTasks = $allTasks->where('is_done', true);
        $onTimeCount = $completedTasks->where('on_time', true)->count();

        $leaderboard = $allTasks->whereNotNull('staff_id')
            ->groupBy('staff_id')
            ->map(function (Collection $group) {
                $first = $group->first();
                $done = $group->where('is_done', true);
                $compTimes = $done->pluck('completion_mins')->filter(fn ($v) => $v !== null);
                $onTime = $done->where('on_time', true)->count();

                return [
                    'staff_id' => $first['staff_id'],
                    'staff_name' => $first['staff_name'],
                    'staff_role' => $first['staff_role'],
                    'assigned_count' => $group->count(),
                    'completed_count' => $done->count(),
                    'avg_completion_mins' => $compTimes->isNotEmpty() ? round($compTimes->avg(), 1) : 0,
                    'fastest_mins' => $compTimes->isNotEmpty() ? $compTimes->min() : 0,
                    'slowest_mins' => $compTimes->isNotEmpty() ? $compTimes->max() : 0,
                    'escalated_count' => $group->where('is_escalated', true)->count(),
                    'on_time_pct' => $done->count() > 0 ? round(($onTime / $done->count()) * 100) : 100,
                ];
            })
            ->sortByDesc('completed_count')
            ->values()
            ->all();

        return [
            'kpis' => [
                'avg_response_mins' => $responseTimes->isNotEmpty() ? round($responseTimes->avg(), 1) : 0,
                'avg_completion_mins' => $completionTimes->isNotEmpty() ? round($completionTimes->avg(), 1) : 0,
                'on_time_sla_pct' => $completedTasks->count() > 0 ? round(($onTimeCount / $completedTasks->count()) * 100) : 100,
                'active_count' => $allTasks->where('is_done', false)->count(),
                'overdue_count' => $allTasks->where('is_overdue', true)->count(),
            ],
            'leaderboard' => $leaderboard,
        ];
    }
}
