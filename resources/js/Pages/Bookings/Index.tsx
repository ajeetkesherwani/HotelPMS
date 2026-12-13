import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { useTranslation } from '@/i18n/translations';
import { useHighlightItem } from '@/hooks/useHighlightItem';
import { Plus, Users } from 'lucide-react';

export default function BookingsIndex({ bookings, availableRooms, categories }: any) {
    const { t } = useTranslation();
    const { highlightClass } = useHighlightItem();
    const [tab, setTab] = useState<'all' | 'groups' | 'qr'>('all');
    const [groupModal, setGroupModal] = useState(false);
    const [assignRoomMap, setAssignRoomMap] = useState<Record<number, string>>({});

    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    const groupForm = useForm({
        group_name: '',
        contact_name: '',
        mobile: '',
        company_name: '',
        company_gstin: '',
        check_in_date: today,
        check_out_date: tomorrow,
        meal_plan: 'CP',
        room_ids: [] as number[],
    });

    const toggleRoom = (id: number) => {
        const exists = groupForm.data.room_ids.includes(id);
        groupForm.setData('room_ids', exists ? groupForm.data.room_ids.filter((r) => r !== id) : [...groupForm.data.room_ids, id]);
    };

    const filtered = bookings.filter((b: any) => {
        if (tab === 'groups') return b.is_group;
        if (tab === 'qr') return b.source === 'qr_request';
        return true;
    });

    return (
        <AppLayout title={t('bookings')}>
            <Head title={t('bookings')} />

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded">
                    <button onClick={() => setTab('all')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                        All Bookings ({bookings.length})
                    </button>
                    <button onClick={() => setTab('groups')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'groups' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                        Group / Corporate ({bookings.filter((b: any) => b.is_group).length})
                    </button>
                    <button onClick={() => setTab('qr')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'qr' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                        QR Self-Bookings ({bookings.filter((b: any) => b.source === 'qr_request').length})
                    </button>
                </div>

                <button
                    onClick={() => setGroupModal(true)}
                    className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded flex items-center gap-1.5"
                >
                    <Users className="w-4 h-4" /> New Group Booking
                </button>
            </div>

            <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                        <tr>
                            <th className="px-4 py-2.5">Booking #</th>
                            <th className="px-4 py-2.5">Guest / Group</th>
                            <th className="px-4 py-2.5">Rooms</th>
                            <th className="px-4 py-2.5">Dates</th>
                            <th className="px-4 py-2.5">Source</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filtered.map((b: any) => (
                            <tr key={b.id} data-highlight-id={b.id} className={highlightClass(b.id)}>
                                <td className="px-4 py-2.5 font-mono font-semibold">{b.booking_number}</td>
                                <td className="px-4 py-2.5">
                                    <div className="font-semibold text-slate-900">{b.is_group ? `${b.group_name} (${b.guest?.name})` : b.guest?.name}</div>
                                    <div className="text-slate-500">{b.guest?.mobile} {b.company_gstin ? `· GSTIN: ${b.company_gstin}` : ''}</div>
                                </td>
                                <td className="px-4 py-2.5">
                                    {b.booking_rooms?.map((br: any) => br.room?.room_number || br.category?.name).join(', ')}
                                </td>
                                <td className="px-4 py-2.5 font-mono">{b.check_in_date} → {b.check_out_date}</td>
                                <td className="px-4 py-2.5 uppercase text-[11px]">{b.source.replace('_', ' ')}</td>
                                <td className="px-4 py-2.5"><StatusBadge status={b.status} /></td>
                                <td className="px-4 py-2.5 text-right space-x-2">
                                    {b.status === 'pending_qr' && (
                                        <div className="inline-flex items-center gap-1">
                                            <select
                                                value={assignRoomMap[b.id] || ''}
                                                onChange={(e) => setAssignRoomMap({ ...assignRoomMap, [b.id]: e.target.value })}
                                                className="px-2 py-1 border rounded text-xs"
                                            >
                                                <option value="">Assign Room...</option>
                                                {availableRooms.map((r: any) => (
                                                    <option key={r.id} value={r.id}>{r.room_number} ({r.category?.code})</option>
                                                ))}
                                            </select>
                                            <button
                                                onClick={() => assignRoomMap[b.id] && router.post(`/bookings/${b.id}/confirm-qr`, { room_id: assignRoomMap[b.id] })}
                                                className="px-2.5 py-1 bg-emerald-600 text-white font-semibold rounded"
                                            >
                                                Confirm
                                            </button>
                                        </div>
                                    )}
                                    {(b.status === 'confirmed' || b.status === 'checked_in_online') && (
                                        <button
                                            onClick={() => router.post(`/bookings/${b.id}/check-in`)}
                                            className="px-2.5 py-1 bg-slate-900 text-white font-semibold rounded"
                                        >
                                            Check-in {b.is_group ? 'All' : ''}
                                        </button>
                                    )}
                                    {b.is_group && b.status === 'checked_in' && (
                                        <button
                                            onClick={() => router.post(`/bookings/${b.id}/group-checkout`)}
                                            className="px-2.5 py-1 bg-rose-600 text-white font-semibold rounded"
                                        >
                                            Check-out All & GST Bill
                                        </button>
                                    )}
                                    {b.invoice && (
                                        <Link href={`/invoices/${b.invoice.id}`} className="px-2.5 py-1 border border-slate-300 rounded font-semibold text-slate-700">
                                            Invoice
                                        </Link>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {groupModal && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
                    <div className="bg-white border border-slate-200 rounded-md w-full max-w-xl p-5 space-y-4 text-xs">
                        <h2 className="text-sm font-bold text-slate-900">Create Group / Corporate Booking</h2>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                groupForm.post('/bookings/group', { onSuccess: () => setGroupModal(false) });
                            }}
                            className="space-y-3"
                        >
                            <div className="grid grid-cols-2 gap-3">
                                <input placeholder="Group Name *" value={groupForm.data.group_name} onChange={(e) => groupForm.setData('group_name', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input placeholder="Contact Person *" value={groupForm.data.contact_name} onChange={(e) => groupForm.setData('contact_name', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input placeholder="Mobile *" value={groupForm.data.mobile} onChange={(e) => groupForm.setData('mobile', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input placeholder="Company Name" value={groupForm.data.company_name} onChange={(e) => groupForm.setData('company_name', e.target.value)} className="px-2.5 py-1.5 border rounded" />
                                <input placeholder="Company GSTIN" value={groupForm.data.company_gstin} onChange={(e) => groupForm.setData('company_gstin', e.target.value)} className="px-2.5 py-1.5 border rounded font-mono uppercase" />
                                <select value={groupForm.data.meal_plan} onChange={(e) => groupForm.setData('meal_plan', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                    <option value="EP">EP</option>
                                    <option value="CP">CP</option>
                                    <option value="MAP">MAP</option>
                                    <option value="AP">AP</option>
                                </select>
                                <input type="date" value={groupForm.data.check_in_date} onChange={(e) => groupForm.setData('check_in_date', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input type="date" value={groupForm.data.check_out_date} onChange={(e) => groupForm.setData('check_out_date', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                            </div>
                            <div>
                                <div className="font-semibold mb-1.5">Select Rooms ({groupForm.data.room_ids.length} selected)</div>
                                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 border rounded bg-slate-50">
                                    {availableRooms.map((r: any) => (
                                        <button
                                            type="button"
                                            key={r.id}
                                            onClick={() => toggleRoom(r.id)}
                                            className={`px-2.5 py-1 rounded border font-semibold ${
                                                groupForm.data.room_ids.includes(r.id) ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300'
                                            }`}
                                        >
                                            {r.room_number} ({r.category?.code})
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setGroupModal(false)} className="px-3 py-1.5 border rounded">Cancel</button>
                                <button type="submit" className="px-4 py-1.5 bg-slate-900 text-white rounded font-semibold">Create Group Booking</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
