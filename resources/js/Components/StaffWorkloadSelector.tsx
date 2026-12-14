import React, { useState } from 'react';
import { UserCheck } from 'lucide-react';

export interface OnDutyStaffMember {
    id: number;
    name: string;
    role: string;
    staff_department?: string;
    assigned_floor?: number | null;
    shift?: string;
    active_tasks_count: number;
}

interface Props {
    onDutyStaff: OnDutyStaffMember[];
    currentAssigneeId?: number | null;
    onAssign: (staffId: number) => void;
    compact?: boolean;
}

export function StaffWorkloadSelector({ onDutyStaff, currentAssigneeId, onAssign, compact }: Props) {
    const [selectedId, setSelectedId] = useState<string>(currentAssigneeId ? String(currentAssigneeId) : '');

    return (
        <div className={`flex items-center gap-1.5 ${compact ? '' : 'w-full'}`}>
            <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="flex-1 min-w-[160px] px-2 py-1 text-xs border border-slate-300 rounded bg-white"
            >
                <option value="">Select On-Duty Staff...</option>
                {onDutyStaff.map((s) => {
                    const loadLabel = s.active_tasks_count === 0 ? 'Available (0 active)' : `Busy (${s.active_tasks_count} active)`;
                    const floorLabel = s.assigned_floor !== null && s.assigned_floor !== undefined ? ` · F${s.assigned_floor}` : '';
                    return (
                        <option key={s.id} value={s.id}>
                            {s.name} ({s.role.replace('_', ' ')}{floorLabel}) — {loadLabel}
                        </option>
                    );
                })}
            </select>
            <button
                type="button"
                disabled={!selectedId}
                onClick={() => selectedId && onAssign(Number(selectedId))}
                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded inline-flex items-center gap-1 shrink-0"
            >
                <UserCheck className="w-3.5 h-3.5" />
                {currentAssigneeId ? 'Reassign' : 'Assign'}
            </button>
        </div>
    );
}
