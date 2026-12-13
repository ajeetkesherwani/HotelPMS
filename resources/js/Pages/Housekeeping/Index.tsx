import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { useTranslation } from '@/i18n/translations';
import { useHighlightItem } from '@/hooks/useHighlightItem';
import { BellOff, CheckCircle2, Sparkles, Wrench } from 'lucide-react';

export default function HousekeepingIndex({ rooms, tickets, lostFounds, staff }: any) {
    const { t } = useTranslation();
    const { highlightClass } = useHighlightItem();
    const [tab, setTab] = useState<'cleaning' | 'maintenance' | 'lost'>('cleaning');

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

    return (
        <AppLayout title={t('housekeeping')}>
            <Head title={t('housekeeping')} />

            <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded w-fit mb-4">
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

            {tab === 'cleaning' && (
                <div className="space-y-4">
                    {dndRooms.length > 0 && (
                        <div className="bg-rose-50 border border-rose-200 rounded p-3 flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-rose-800 flex items-center gap-1">
                                <BellOff className="w-3.5 h-3.5" /> Do Not Disturb Active:
                            </span>
                            {dndRooms.map((r: any) => (
                                <span key={r.id} className="px-2 py-0.5 bg-white border border-rose-200 rounded font-semibold text-rose-700">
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
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-lg font-bold text-slate-900">Room {r.room_number}</span>
                                        {r.housekeeping_preference === 'clean_requested' ? (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-amber-50 text-amber-800 border border-amber-200">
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
                                <option value="">Assign Staff</option>
                                {staff.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                        <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">Create Ticket</button>
                    </form>

                    <div className="lg:col-span-2 bg-white border border-slate-200 rounded overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                                <tr>
                                    <th className="px-4 py-2.5">Room</th>
                                    <th className="px-4 py-2.5">Issue</th>
                                    <th className="px-4 py-2.5">Priority</th>
                                    <th className="px-4 py-2.5">Status</th>
                                    <th className="px-4 py-2.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {tickets.map((tk: any) => (
                                    <tr key={tk.id}>
                                        <td className="px-4 py-2.5 font-bold">{tk.room?.room_number}</td>
                                        <td className="px-4 py-2.5">
                                            <div className="font-semibold">{tk.title}</div>
                                            <div className="text-slate-500">Cost: ₹{tk.repair_cost}</div>
                                        </td>
                                        <td className="px-4 py-2.5 uppercase">{tk.priority}</td>
                                        <td className="px-4 py-2.5"><StatusBadge status={tk.status} /></td>
                                        <td className="px-4 py-2.5 text-right space-x-1">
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
