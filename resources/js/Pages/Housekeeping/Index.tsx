import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { SlaCountdownBadge } from '@/Components/SlaCountdownBadge';
import { OnDutyStaffMember, StaffWorkloadSelector } from '@/Components/StaffWorkloadSelector';
import { useTranslation } from '@/i18n/translations';
import { useHighlightItem } from '@/hooks/useHighlightItem';
import { BellOff, CheckCircle2, Hand, Sparkles, Wrench } from 'lucide-react';

export default function HousekeepingIndex({ rooms, tickets, lostFounds, onDutyStaff, myServiceRequests }: any) {
    const { t } = useTranslation();
    const { highlightClass } = useHighlightItem();
    const { props } = usePage<{ auth: { user: { id: number; role: string } } }>();
    const currentUser = props.auth?.user;

    const [tab, setTab] = useState<'my_tasks' | 'cleaning' | 'maintenance' | 'lost'>(
        currentUser?.role === 'housekeeping' ? 'my_tasks' : 'cleaning'
    );

    const ticketForm = useForm({
        room_id: String(rooms[0]?.id ?? ''),
        title: '',
        description: '',
        priority: 'medium',
        assigned_to: '',
        repair_cost: 0,
    });

    const lostForm = useForm({
        room_id: String(rooms[0]?.id ?? ''),
        item_name: '',
        description: '',
        storage_location: 'Front Desk Locker',
        found_date: new Date().toISOString().slice(0, 10),
    });

    const dirtyRooms = rooms.filter((r: any) => r.status === 'dirty' || r.housekeeping_preference === 'clean_requested');
    const dndRooms = rooms.filter((r: any) => r.housekeeping_preference === 'dnd');
    const myTickets = tickets.filter((tk: any) => tk.assigned_to === currentUser?.id && tk.status !== 'fixed');
    const myTotalCount = (myServiceRequests?.length ?? 0) + myTickets.length;

    return (
        <AppLayout title={t('housekeeping')}>
            <Head title={t('housekeeping')} />

            <div className="flex flex-wrap items-center gap-1 bg-white border border-slate-200 p-1 rounded w-fit mb-4">
                <button onClick={() => setTab('my_tasks')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'my_tasks' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                    My Assigned Tasks ({myTotalCount})
                </button>
                <button onClick={() => setTab('cleaning')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'cleaning' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                    Dirty Rooms Queue ({dirtyRooms.length})
                </button>
                <button onClick={() => setTab('maintenance')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'maintenance' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                    Maintenance Tickets ({tickets.length})
                </button>
                <button onClick={() => setTab('lost')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'lost' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                    Lost & Found ({lostFounds.length})
                </button>
            </div>

            {tab === 'my_tasks' && (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {myTotalCount === 0 ? (
                            <div className="col-span-full bg-white border border-slate-200 rounded p-8 text-center text-xs text-slate-400">
                                You have no active assigned tasks right now. Check Dirty Rooms or Room Service to claim tasks.
                            </div>
                        ) : (
                            <>
                                {(myServiceRequests ?? []).map((sr: any) => (
                                    <div key={`sr-${sr.id}`} className="bg-white border border-slate-200 rounded p-4 space-y-3 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-bold text-slate-900">Room {sr.room?.room_number} · {sr.type.replace('_', ' ')}</span>
                                            <StatusBadge status={sr.status} />
                                        </div>
                                        <SlaCountdownBadge
                                            createdAt={sr.requested_at || sr.created_at}
                                            completedAt={sr.completed_at}
                                            slaTargetMinutes={sr.sla_target_minutes || 20}
                                            isDone={sr.status === 'done'}
                                        />
                                        <div className="flex gap-2 pt-2 border-t border-slate-100">
                                            {sr.status === 'new' && (
                                                <button
                                                    onClick={() => router.patch(`/room-service/${sr.id}`, { status: 'on_the_way' })}
                                                    className="flex-1 py-2 bg-amber-500 text-slate-950 font-bold rounded"
                                                >
                                                    Start / On the Way
                                                </button>
                                            )}
                                            <button
                                                onClick={() => router.patch(`/room-service/${sr.id}`, { status: 'done' })}
                                                className="flex-1 py-2 bg-emerald-600 text-white font-bold rounded"
                                            >
                                                Mark Completed
                                            </button>
                                        </div>
                                        <select
                                            defaultValue=""
                                            onChange={(e) => e.target.value && router.post(`/room-service/${sr.id}/pass`, { reason: e.target.value })}
                                            className="w-full px-2 py-1.5 text-[11px] border border-amber-300 bg-amber-50 text-amber-900 rounded font-semibold"
                                        >
                                            <option value="">Need Backup / Pass Task...</option>
                                            <option value="Busy in another room">Pass: Busy in another room</option>
                                            <option value="Out of stock">Pass: Out of stock</option>
                                            <option value="Need maintenance">Pass: Need maintenance</option>
                                        </select>
                                    </div>
                                ))}

                                {myTickets.map((tk: any) => (
                                    <div key={`tk-${tk.id}`} className="bg-white border border-slate-200 rounded p-4 space-y-3 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-bold text-slate-900">Room {tk.room?.room_number} · {tk.title}</span>
                                            <StatusBadge status={tk.status} />
                                        </div>
                                        <SlaCountdownBadge
                                            createdAt={tk.reported_at || tk.created_at}
                                            completedAt={tk.fixed_at}
                                            slaTargetMinutes={tk.sla_target_minutes || 45}
                                            isDone={tk.status === 'fixed'}
                                        />
                                        <div className="flex gap-2 pt-2 border-t border-slate-100">
                                            {tk.status === 'open' && (
                                                <button
                                                    onClick={() => router.patch(`/housekeeping/tickets/${tk.id}`, { status: 'in_progress' })}
                                                    className="flex-1 py-2 bg-amber-500 text-slate-950 font-bold rounded"
                                                >
                                                    Start Repair
                                                </button>
                                            )}
                                            <button
                                                onClick={() => router.patch(`/housekeeping/tickets/${tk.id}`, { status: 'fixed' })}
                                                className="flex-1 py-2 bg-emerald-600 text-white font-bold rounded"
                                            >
                                                Mark Fixed
                                            </button>
                                        </div>
                                        <select
                                            defaultValue=""
                                            onChange={(e) => e.target.value && router.post(`/housekeeping/tickets/${tk.id}/pass`, { reason: e.target.value })}
                                            className="w-full px-2 py-1.5 text-[11px] border border-amber-300 bg-amber-50 text-amber-900 rounded font-semibold"
                                        >
                                            <option value="">Need Backup / Pass Task...</option>
                                            <option value="Busy in another room">Pass: Busy in another room</option>
                                            <option value="Out of stock">Pass: Out of stock</option>
                                            <option value="Need maintenance">Pass: Need maintenance</option>
                                        </select>
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                </div>
            )}

            {tab === 'cleaning' && (
                <div className="space-y-4">
                    {dndRooms.length > 0 && (
                        <div className="bg-slate-800 text-white rounded p-3 flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold flex items-center gap-1.5 text-amber-400">
                                <BellOff className="w-4 h-4" /> Do Not Disturb (DND) Active:
                            </span>
                            {dndRooms.map((r: any) => (
                                <span key={r.id} className="px-2 py-0.5 bg-slate-700 rounded font-mono font-bold">
                                    Room {r.room_number}
                                </span>
                            ))}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {dirtyRooms.length === 0 ? (
                            <div className="col-span-full bg-white border border-slate-200 rounded p-8 text-center text-xs text-slate-500">
                                All rooms are clean and ready!
                            </div>
                        ) : dirtyRooms.map((r: any) => (
                            <div
                                key={r.id}
                                data-highlight-id={r.id}
                                className={`bg-white border border-orange-200 rounded p-4 flex flex-col justify-between gap-3 ${highlightClass(r.id)}`}
                            >
                                <div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-lg font-bold text-slate-900">Room {r.room_number}</span>
                                        {r.housekeeping_preference === 'clean_requested' ? (
                                            <span className="px-2 py-0.5 bg-sky-100 text-sky-800 border border-sky-200 rounded text-[10px] font-bold uppercase flex items-center gap-1">
                                                <Sparkles className="w-3 h-3" /> Guest Requested
                                            </span>
                                        ) : (
                                            <StatusBadge status="dirty" />
                                        )}
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">{r.category?.name} · Floor {r.floor}</div>
                                </div>
                                <button
                                    onClick={() => router.post(`/housekeeping/rooms/${r.id}/clean`)}
                                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded flex items-center justify-center gap-1.5"
                                >
                                    <CheckCircle2 className="w-4 h-4" />
                                    {t('mark_clean')}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === 'maintenance' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            ticketForm.post('/housekeeping/tickets', { onSuccess: () => ticketForm.reset('title', 'description') });
                        }}
                        className="bg-white border border-slate-200 rounded p-4 space-y-3 text-xs h-fit"
                    >
                        <div className="font-bold text-slate-900 flex items-center gap-1.5"><Wrench className="w-4 h-4" /> New Maintenance Ticket</div>
                        <select value={ticketForm.data.room_id} onChange={(e) => ticketForm.setData('room_id', e.target.value)} className="w-full px-2.5 py-1.5 border rounded">
                            {rooms.map((r: any) => <option key={r.id} value={r.id}>Room {r.room_number}</option>)}
                        </select>
                        <input placeholder="Issue Title *" value={ticketForm.data.title} onChange={(e) => ticketForm.setData('title', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <textarea placeholder="Description" value={ticketForm.data.description} onChange={(e) => ticketForm.setData('description', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" rows={2} />
                        <div className="grid grid-cols-2 gap-2">
                            <select value={ticketForm.data.priority} onChange={(e) => ticketForm.setData('priority', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                <option value="low">Low Priority</option>
                                <option value="medium">Medium</option>
                                <option value="high">High (Blocks Room)</option>
                            </select>
                            <select value={ticketForm.data.assigned_to} onChange={(e) => ticketForm.setData('assigned_to', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                <option value="">Auto / Unassigned</option>
                                {(onDutyStaff as OnDutyStaffMember[]).map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name} ({s.active_tasks_count === 0 ? 'Avail' : `${s.active_tasks_count} active`})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">Create Ticket</button>
                    </form>

                    <div className="lg:col-span-2 bg-white border border-slate-200 rounded overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                                <tr>
                                    <th className="px-4 py-2.5">Room & SLA</th>
                                    <th className="px-4 py-2.5">Issue & Assignee</th>
                                    <th className="px-4 py-2.5">Status</th>
                                    <th className="px-4 py-2.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {tickets.map((tk: any) => (
                                    <tr key={tk.id}>
                                        <td className="px-4 py-2.5 space-y-1">
                                            <div className="font-bold">Room {tk.room?.room_number} ({tk.priority})</div>
                                            <SlaCountdownBadge
                                                createdAt={tk.reported_at || tk.created_at}
                                                completedAt={tk.fixed_at}
                                                slaTargetMinutes={tk.sla_target_minutes || 45}
                                                isDone={tk.status === 'fixed'}
                                            />
                                        </td>
                                        <td className="px-4 py-2.5 space-y-1.5">
                                            <div className="font-semibold">{tk.title}</div>
                                            <div className="text-slate-500 flex items-center gap-2">
                                                <span>Cost: ₹{tk.repair_cost}</span>
                                                {!tk.assigned_to && tk.status !== 'fixed' ? (
                                                    <span className="px-1.5 py-0.5 bg-rose-600 text-white text-[10px] font-bold rounded">Unassigned</span>
                                                ) : (
                                                    <span className="text-slate-700 font-semibold">Assigned: {tk.assignee?.name}</span>
                                                )}
                                            </div>
                                            {tk.status !== 'fixed' && (
                                                <StaffWorkloadSelector
                                                    compact
                                                    onDutyStaff={onDutyStaff}
                                                    currentAssigneeId={tk.assigned_to}
                                                    onAssign={(staffId) => router.post(`/housekeeping/tickets/${tk.id}/assign`, { assigned_to: staffId })}
                                                />
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5"><StatusBadge status={tk.status} /></td>
                                        <td className="px-4 py-2.5 text-right space-x-1">
                                            {!tk.assigned_to && tk.status !== 'fixed' && (
                                                <button
                                                    onClick={() => router.post(`/housekeeping/tickets/${tk.id}/claim`)}
                                                    className="px-2.5 py-1 bg-emerald-600 text-white rounded font-semibold inline-flex items-center gap-1"
                                                >
                                                    <Hand className="w-3 h-3" /> Claim
                                                </button>
                                            )}
                                            {tk.status !== 'fixed' && (
                                                <button
                                                    onClick={() => router.patch(`/housekeeping/tickets/${tk.id}`, { status: tk.status === 'open' ? 'in_progress' : 'fixed' })}
                                                    className="px-2.5 py-1 bg-slate-900 text-white rounded font-semibold"
                                                >
                                                    {tk.status === 'open' ? 'Start Work' : 'Mark Fixed'}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'lost' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            lostForm.post('/housekeeping/lost-found', { onSuccess: () => lostForm.reset('item_name', 'description') });
                        }}
                        className="bg-white border border-slate-200 rounded p-4 space-y-3 text-xs h-fit"
                    >
                        <div className="font-bold text-slate-900">Log Lost & Found Item</div>
                        <select value={lostForm.data.room_id} onChange={(e) => lostForm.setData('room_id', e.target.value)} className="w-full px-2.5 py-1.5 border rounded">
                            {rooms.map((r: any) => <option key={r.id} value={r.id}>Room {r.room_number}</option>)}
                        </select>
                        <input placeholder="Item Name *" value={lostForm.data.item_name} onChange={(e) => lostForm.setData('item_name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <input placeholder="Storage Location" value={lostForm.data.storage_location} onChange={(e) => lostForm.setData('storage_location', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        <input type="date" value={lostForm.data.found_date} onChange={(e) => lostForm.setData('found_date', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">Log Item</button>
                    </form>

                    <div className="lg:col-span-2 bg-white border border-slate-200 rounded overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                                <tr>
                                    <th className="px-4 py-2.5">Item</th>
                                    <th className="px-4 py-2.5">Room / Date</th>
                                    <th className="px-4 py-2.5">Location</th>
                                    <th className="px-4 py-2.5">Status</th>
                                    <th className="px-4 py-2.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {lostFounds.map((lf: any) => (
                                    <tr key={lf.id}>
                                        <td className="px-4 py-2.5 font-semibold">{lf.item_name}</td>
                                        <td className="px-4 py-2.5">Room {lf.room?.room_number} · {lf.found_date}</td>
                                        <td className="px-4 py-2.5">{lf.storage_location}</td>
                                        <td className="px-4 py-2.5"><StatusBadge status={lf.status} /></td>
                                        <td className="px-4 py-2.5 text-right">
                                            {lf.status === 'stored' ? (
                                                <button
                                                    onClick={() => {
                                                        const name = prompt('Claimant Name:');
                                                        const mobile = prompt('Claimant Mobile:');
                                                        if (name && mobile) {
                                                            router.post(`/housekeeping/lost-found/${lf.id}/return`, { claimant_name: name, claimant_mobile: mobile });
                                                        }
                                                    }}
                                                    className="px-2.5 py-1 bg-emerald-600 text-white rounded font-semibold"
                                                >
                                                    Mark Returned
                                                </button>
                                            ) : (
                                                <span className="text-slate-500">Returned to {lf.claimant_name}</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
