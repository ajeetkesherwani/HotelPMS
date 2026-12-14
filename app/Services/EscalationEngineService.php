<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\MaintenanceTicket;
use App\Models\ServiceRequest;
use App\Models\StaffNotification;
use App\Models\User;

class EscalationEngineService
{
    public static function evaluate(?int $organizationId = null, ?array $branchIds = null): array
    {
        $now = now();
        $reminders = 0;
        $escalations = 0;

        $srQuery = ServiceRequest::with(['room', 'assignee'])
            ->whereNull('started_at')
            ->where('status', 'new');

        if ($organizationId) {
            $srQuery->where('organization_id', $organizationId);
        }
        if ($branchIds) {
            $srQuery->whereIn('branch_id', $branchIds);
        }

        foreach ($srQuery->get() as $sr) {
            $branch = Branch::find($sr->branch_id);
            $reminderDelay = (int) ($branch?->staff_reminder_delay_minutes ?: 5);
            $escalationDelay = (int) ($branch?->reception_escalation_delay_minutes ?: 15);
            $createdAt = $sr->requested_at ?? $sr->created_at;
            $roomNo = $sr->room?->room_number ?? '?';

            // Stage 2: Reception Escalation (+15m from createdAt)
            if ($sr->escalation_level < 2 && $createdAt && $createdAt->diffInMinutes($now) >= $escalationDelay) {
                $sr->update([
                    'escalation_level' => 2,
                    'is_escalated_to_reception' => true,
                    'last_alerted_at' => $now,
                ]);

                if ($sr->assigned_to) {
                    User::where('id', $sr->assigned_to)->increment('escalation_count');
                }

                StaffNotification::emit([
                    'organization_id' => $sr->organization_id,
                    'branch_id' => $sr->branch_id,
                    'target_roles' => ['front_desk', 'owner'],
                    'event_type' => 'RECEPTION_ESCALATION',
                    'title' => "ESCALATION: Room {$roomNo} Unstarted ({$escalationDelay}m+)",
                    'message' => ucfirst(str_replace('_', ' ', $sr->type)) . ' request has no staff action. Immediate attention required!',
                    'room_number' => $roomNo,
                    'entity_type' => 'service_request',
                    'entity_id' => $sr->id,
                    'redirect_url' => "/room-service?highlight={$sr->id}",
                ]);

                try {
                    app(WebPushService::class)->notifyStaffRoles($sr->organization_id, $sr->branch_id, ['front_desk', 'owner'], [
                        'title' => "URGENT ESCALATION · Room {$roomNo}",
                        'body' => ucfirst(str_replace('_', ' ', $sr->type)) . " unstarted for {$escalationDelay}+ mins!",
                        'url' => "/room-service?highlight={$sr->id}",
                    ]);
                } catch (\Throwable $e) {
                }

                $escalations++;
                continue;
            }

            // Stage 1: Staff Reminder (+5m from assignedAt)
            if ($sr->escalation_level < 1 && $sr->assigned_to && $sr->assigned_at && $sr->assigned_at->diffInMinutes($now) >= $reminderDelay) {
                $sr->update([
                    'escalation_level' => 1,
                    'last_alerted_at' => $now,
                ]);

                $role = $sr->assignee?->role ?? 'housekeeping';
                StaffNotification::emit([
                    'organization_id' => $sr->organization_id,
                    'branch_id' => $sr->branch_id,
                    'target_roles' => [$role],
                    'event_type' => 'STAFF_REMINDER',
                    'title' => "Reminder: Room {$roomNo} Waiting",
                    'message' => "Reminder: Room {$roomNo} request still waiting for your action.",
                    'room_number' => $roomNo,
                    'entity_type' => 'service_request',
                    'entity_id' => $sr->id,
                    'redirect_url' => "/room-service?highlight={$sr->id}",
                ]);

                try {
                    app(WebPushService::class)->notifyStaffRoles($sr->organization_id, $sr->branch_id, [$role], [
                        'title' => "Reminder · Room {$roomNo}",
                        'body' => "Room {$roomNo} request still waiting for your action.",
                        'url' => "/room-service?highlight={$sr->id}",
                    ]);
                } catch (\Throwable $e) {
                }

                $reminders++;
            }
        }

        // Evaluate Maintenance Tickets too
        $mtQuery = MaintenanceTicket::with(['room', 'assignee'])
            ->whereNull('started_at')
            ->where('status', 'open');

        if ($organizationId) {
            $mtQuery->where('organization_id', $organizationId);
        }
        if ($branchIds) {
            $mtQuery->whereIn('branch_id', $branchIds);
        }

        foreach ($mtQuery->get() as $tk) {
            $branch = Branch::find($tk->branch_id);
            $reminderDelay = (int) ($branch?->staff_reminder_delay_minutes ?: 5);
            $escalationDelay = (int) ($branch?->reception_escalation_delay_minutes ?: 15);
            $createdAt = $tk->reported_at ?? $tk->created_at;
            $roomNo = $tk->room?->room_number ?? '?';

            if ($tk->escalation_level < 2 && $createdAt && $createdAt->diffInMinutes($now) >= $escalationDelay) {
                $tk->update([
                    'escalation_level' => 2,
                    'is_escalated_to_reception' => true,
                    'last_alerted_at' => $now,
                ]);
                if ($tk->assigned_to) {
                    User::where('id', $tk->assigned_to)->increment('escalation_count');
                }
                StaffNotification::emit([
                    'organization_id' => $tk->organization_id,
                    'branch_id' => $tk->branch_id,
                    'target_roles' => ['front_desk', 'owner'],
                    'event_type' => 'RECEPTION_ESCALATION',
                    'title' => "ESCALATION: Ticket Room {$roomNo} ({$escalationDelay}m+)",
                    'message' => "{$tk->title} has not been started.",
                    'room_number' => $roomNo,
                    'entity_type' => 'maintenance_ticket',
                    'entity_id' => $tk->id,
                    'redirect_url' => '/housekeeping',
                ]);
                $escalations++;
                continue;
            }

            if ($tk->escalation_level < 1 && $tk->assigned_to && $tk->assigned_at && $tk->assigned_at->diffInMinutes($now) >= $reminderDelay) {
                $tk->update([
                    'escalation_level' => 1,
                    'last_alerted_at' => $now,
                ]);
                $role = $tk->assignee?->role ?? 'housekeeping';
                StaffNotification::emit([
                    'organization_id' => $tk->organization_id,
                    'branch_id' => $tk->branch_id,
                    'target_roles' => [$role],
                    'event_type' => 'STAFF_REMINDER',
                    'title' => "Reminder: Room {$roomNo} Maintenance",
                    'message' => "Reminder: {$tk->title} still waiting for your action.",
                    'room_number' => $roomNo,
                    'entity_type' => 'maintenance_ticket',
                    'entity_id' => $tk->id,
                    'redirect_url' => '/housekeeping',
                ]);
                $reminders++;
            }
        }

        return ['reminders' => $reminders, 'escalations' => $escalations];
    }
}
