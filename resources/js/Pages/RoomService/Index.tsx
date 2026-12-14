import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { SlaCountdownBadge } from '@/Components/SlaCountdownBadge';
import { OnDutyStaffMember, StaffWorkloadSelector } from '@/Components/StaffWorkloadSelector';
import { useTranslation } from '@/i18n/translations';
import { useHighlightItem } from '@/hooks/useHighlightItem';
import { Hand, Printer, UserCheck, UtensilsCrossed } from 'lucide-react';

export default function RoomServiceIndex({ requests, onDutyStaff }: { requests: any[]; onDutyStaff: OnDutyStaffMember[] }) {
    const { t } = useTranslation();
    const { highlightClass } = useHighlightItem();
    const { props } = usePage<{ auth: { user: { id: number; role: string } } }>();
    const currentUser = props.auth?.user;

    const [tab, setTab] = useState<'all' | 'my_tasks' | 'unassigned'>(
        currentUser?.role === 'housekeeping' ? 'my_tasks' : 'all'
    );

    const nextStatus = (current: string) => {
        if (current === 'new') return { status: 'in_progress', label: 'Start / In Progress' };
        if (current === 'in_progress') return { status: 'on_the_way', label: 'On the Way' };
        if (current === 'on_the_way') return { status: 'delivered', label: 'Delivered & Add to Bill' };
        if (current === 'delivered') return { status: 'done', label: 'Mark Done' };
        return null;
    };

    const myTasks = requests.filter((r) => r.assigned_to === currentUser?.id && r.status !== 'done');
    const unassignedTasks = requests.filter((r) => !r.assigned_to && r.status !== 'done');

    const filtered = tab === 'my_tasks' ? myTasks : tab === 'unassigned' ? unassignedTasks : requests;

    return (
        <AppLayout title={t('room_service')}>
            <Head title={t('room_service')} />

            {/* Tabs + On-Duty Workload Summary */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded">
                    <button
                        onClick={() => setTab('my_tasks')}
                        className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'my_tasks' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                    >
                        My Assigned Tasks ({myTasks.length})
                    </button>
                    <button
                        onClick={() => setTab('unassigned')}
                        className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'unassigned' ? 'bg-rose-600 text-white' : 'text-slate-600'}`}
                    >
                        Unassigned ({unassignedTasks.length})
                    </button>
                    <button
                        onClick={() => setTab('all')}
                        className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                    >
                        All Requests ({requests.length})
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {onDutyStaff.slice(0, 4).map((s) => (
                        <span
                            key={s.id}
                            className={`px-2 py-1 rounded border font-semibold ${
                                s.active_tasks_count === 0
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                        >
                            {s.name.split(' ')[0]}: {s.active_tasks_count === 0 ? 'Available (0)' : `Busy (${s.active_tasks_count})`}
                        </span>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.length === 0 ? (
                    <div className="col-span-full bg-white border border-slate-200 rounded p-8 text-center text-xs text-slate-400">
                        No requests in this view.
                    </div>
                ) : filtered.map((req) => {
                    const next = nextStatus(req.status);
                    const isUnassigned = !req.assigned_to && req.status !== 'done';
                    return (
                        <div
                            key={req.id}
                            data-highlight-id={req.id}
                            className={`bg-white border rounded p-4 flex flex-col justify-between space-y-3 ${
                                isUnassigned ? 'border-rose-300 ring-1 ring-rose-100' : 'border-slate-200'
                            } ${highlightClass(req.id)}`}
                        >
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-slate-900">Room {req.room?.room_number}</span>
                                        {req.kot_number && (
                                            <span className="text-[11px] font-mono bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                                {req.kot_number}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        {isUnassigned && (
                                            <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-rose-600 text-white rounded">
                                                Unassigned
                                            </span>
                                        )}
                                        <StatusBadge status={req.status} />
                                    </div>
                                </div>

                                <div className="mt-2 flex items-center justify-between gap-2">
                                    <div className="text-xs text-slate-500 flex items-center gap-1.5 uppercase font-semibold">
                                        <UtensilsCrossed className="w-3.5 h-3.5" />
                                        {req.type.replace('_', ' ')} · {req.booking?.guest?.name ?? 'Guest'}
                                    </div>
                                    <SlaCountdownBadge
                                        createdAt={req.requested_at || req.created_at}
                                        completedAt={req.completed_at}
                                        slaTargetMinutes={req.sla_target_minutes || 20}
                                        isDone={req.status === 'done'}
                                    />
                                </div>

                                <div className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-xs">
                                    {(req.items ?? []).map((item: any, idx: number) => (
                                        <div key={idx} className="flex justify-between">
                                            <span>{item.qty} × {item.name}</span>
                                            {item.price > 0 && <span className="font-mono">₹{item.price * item.qty}</span>}
                                        </div>
                                    ))}
                                    {req.notes && <div className="text-[11px] text-amber-700 bg-amber-50 p-1.5 rounded mt-2">Note: {req.notes}</div>}
                                </div>
                            </div>

                            {/* Assignment & Actions */}
                            <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
                                {req.status !== 'done' && (
                                    <div className="bg-slate-50 p-2 rounded border border-slate-200 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                                                <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                                                {req.assignee ? `Assigned: ${req.assignee.name}` : 'Unassigned Queue'}
                                            </span>
                                            {isUnassigned && (
                                                <button
                                                    onClick={() => router.post(`/room-service/${req.id}/claim`)}
                                                    className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded inline-flex items-center gap-1"
                                                >
                                                    <Hand className="w-3 h-3" /> Claim Task
                                                </button>
                                            )}
                                        </div>
                                        <StaffWorkloadSelector
                                            onDutyStaff={onDutyStaff}
                                            currentAssigneeId={req.assigned_to}
                                            onAssign={(staffId) => router.post(`/room-service/${req.id}/assign`, { assigned_to: staffId })}
                                        />
                                        {req.assigned_to && req.status !== 'done' && (
                                            <div className="flex items-center justify-between gap-2 pt-1">
                                                <select
                                                    defaultValue=""
                                                    onChange={(e) => {
                                                        if (e.target.value) {
                                                            router.post(`/room-service/${req.id}/pass`, { reason: e.target.value });
                                                        }
                                                    }}
                                                    className="w-full px-2 py-1 text-[11px] border border-amber-300 bg-amber-50 text-amber-900 rounded font-semibold"
                                                >
                                                    <option value="">Need Backup / Pass Task...</option>
                                                    <option value="Busy in another room">Pass: Busy in another room</option>
                                                    <option value="Out of stock">Pass: Out of stock</option>
                                                    <option value="Need maintenance">Pass: Need maintenance</option>
                                                </select>
                                            </div>
                                        )}
                                        {req.is_escalated_to_reception && (
                                            <div className="text-[10px] font-bold uppercase text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                                                Escalated to Reception (&gt;15m)
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="flex items-center justify-between gap-2">
                                    <div className="font-bold text-slate-900">
                                        {req.total_amount > 0 ? `₹${req.total_amount}` : 'Complimentary'}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {req.type === 'food' && (
                                            <Link
                                                href={`/room-service/${req.id}/kot`}
                                                target="_blank"
                                                className="px-2.5 py-1.5 border border-slate-300 rounded font-semibold text-slate-700 flex items-center gap-1"
                                            >
                                                <Printer className="w-3.5 h-3.5" /> {t('print_kot')}
                                            </Link>
                                        )}
                                        {next && (
                                            <button
                                                onClick={() => router.patch(`/room-service/${req.id}`, { status: next.status })}
                                                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded"
                                            >
                                                {next.label}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </AppLayout>
    );
}
