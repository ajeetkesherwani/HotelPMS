import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { useTranslation } from '@/i18n/translations';
import { useHighlightItem } from '@/hooks/useHighlightItem';
import { Printer, UtensilsCrossed } from 'lucide-react';

export default function RoomServiceIndex({ requests }: { requests: any[] }) {
    const { t } = useTranslation();
    const { highlightClass } = useHighlightItem();

    const nextStatus = (current: string) => {
        if (current === 'new') return { status: 'in_progress', label: 'Start Preparing / In Progress' };
        if (current === 'in_progress') return { status: 'on_the_way', label: 'Mark On the Way' };
        if (current === 'on_the_way') return { status: 'delivered', label: 'Delivered & Add to Bill' };
        if (current === 'delivered') return { status: 'done', label: 'Mark Done' };
        return null;
    };

    return (
        <AppLayout title={t('room_service')}>
            <Head title={t('room_service')} />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {requests.length === 0 ? (
                    <div className="col-span-full bg-white border border-slate-200 rounded p-8 text-center text-xs text-slate-400">
                        No live room service or KOT requests right now.
                    </div>
                ) : requests.map((req) => {
                    const next = nextStatus(req.status);
                    const isOverdue =
                        req.status === 'new' &&
                        req.requested_at &&
                        Date.now() - new Date(req.requested_at).getTime() > 5 * 60 * 1000;
                    return (
                        <div
                            key={req.id}
                            data-highlight-id={req.id}
                            className={`bg-white border rounded p-4 flex flex-col justify-between space-y-3 ${
                                isOverdue ? 'border-rose-500 ring-2 ring-rose-200' : 'border-slate-200'
                            } ${highlightClass(req.id)}`}
                        >
                            <div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-slate-900">Room {req.room?.room_number}</span>
                                        {req.kot_number && (
                                            <span className="text-[11px] font-mono bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                                {req.kot_number}
                                            </span>
                                        )}
                                        {isOverdue && (
                                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-600 text-white">
                                                Overdue &gt;5m
                                            </span>
                                        )}
                                    </div>
                                    <StatusBadge status={req.status} />
                                </div>

                                <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 uppercase font-semibold">
                                    <UtensilsCrossed className="w-3.5 h-3.5" />
                                    {req.type.replace('_', ' ')} · {req.booking?.guest?.name ?? 'Guest'}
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

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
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
                    );
                })}
            </div>
        </AppLayout>
    );
}
