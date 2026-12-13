import React from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { useTranslation } from '@/i18n/translations';
import { useHighlightItem } from '@/hooks/useHighlightItem';

export default function ApprovalsIndex({ approvals }: { approvals: any[] }) {
    const { t } = useTranslation();
    const { highlightClass } = useHighlightItem();

    return (
        <AppLayout title={t('approvals')}>
            <Head title={t('approvals')} />

            <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                        <tr>
                            <th className="px-4 py-2.5">Booking</th>
                            <th className="px-4 py-2.5">Requested By</th>
                            <th className="px-4 py-2.5">Discount Amount</th>
                            <th className="px-4 py-2.5">Reason</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {approvals.map((a) => (
                            <tr key={a.id} data-highlight-id={a.id} className={highlightClass(a.id)}>
                                <td className="px-4 py-2.5">
                                    <div className="font-mono font-semibold">{a.booking?.booking_number}</div>
                                    <div className="text-slate-500">{a.booking?.guest?.name}</div>
                                </td>
                                <td className="px-4 py-2.5 font-semibold">{a.requester?.name}</td>
                                <td className="px-4 py-2.5 font-mono font-bold text-amber-700">₹{a.requested_value}</td>
                                <td className="px-4 py-2.5">{a.reason}</td>
                                <td className="px-4 py-2.5"><StatusBadge status={a.status} /></td>
                                <td className="px-4 py-2.5 text-right space-x-2">
                                    {a.status === 'pending' && (
                                        <>
                                            <button onClick={() => router.post(`/approvals/${a.id}/review`, { decision: 'approved' })} className="px-3 py-1 bg-emerald-600 text-white font-semibold rounded">
                                                {t('approve')}
                                            </button>
                                            <button onClick={() => router.post(`/approvals/${a.id}/review`, { decision: 'rejected' })} className="px-3 py-1 bg-rose-600 text-white font-semibold rounded">
                                                {t('reject')}
                                            </button>
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AppLayout>
    );
}
