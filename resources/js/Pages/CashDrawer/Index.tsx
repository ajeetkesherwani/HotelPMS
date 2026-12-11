import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { useTranslation } from '@/i18n/translations';

export default function CashDrawerIndex({ shifts, activeShift }: { shifts: any[]; activeShift: any }) {
    const { t } = useTranslation();
    const openForm = useForm({ opening_cash: 5000, notes: '' });
    const closeForm = useForm({ closing_cash: activeShift?.expected_cash ?? 0, notes: '' });

    return (
        <AppLayout title={t('cash_drawer')}>
            <Head title={t('cash_drawer')} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6 text-xs">
                {!activeShift ? (
                    <form onSubmit={(e) => { e.preventDefault(); openForm.post('/cash-drawer/open'); }} className="bg-white border border-slate-200 rounded p-4 space-y-3">
                        <div className="font-bold text-sm text-slate-900">{t('open_shift')}</div>
                        <div>
                            <label className="block font-semibold mb-1">Opening Cash (₹)</label>
                            <input type="number" value={openForm.data.opening_cash} onChange={(e) => openForm.setData('opening_cash', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" required />
                        </div>
                        <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">{t('open_shift')}</button>
                    </form>
                ) : (
                    <form onSubmit={(e) => { e.preventDefault(); closeForm.post(`/cash-drawer/${activeShift.id}/close`); }} className="bg-white border border-slate-200 rounded p-4 space-y-3">
                        <div className="font-bold text-sm text-slate-900">Active Shift — Close & Reconcile</div>
                        <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded border">
                            <div>
                                <div className="text-slate-500">Opening</div>
                                <div className="font-bold font-mono">₹{activeShift.opening_cash}</div>
                            </div>
                            <div>
                                <div className="text-slate-500">Expected Cash</div>
                                <div className="font-bold font-mono text-emerald-700">₹{activeShift.expected_cash}</div>
                            </div>
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Physical Counted Cash (₹)</label>
                            <input type="number" value={closeForm.data.closing_cash} onChange={(e) => closeForm.setData('closing_cash', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" required />
                        </div>
                        <button type="submit" className="w-full py-2 bg-rose-600 text-white font-semibold rounded">{t('close_shift')}</button>
                    </form>
                )}

                <div className="lg:col-span-2 bg-white border border-slate-200 rounded overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                            <tr>
                                <th className="px-4 py-2.5">Staff</th>
                                <th className="px-4 py-2.5">Opening</th>
                                <th className="px-4 py-2.5">Expected</th>
                                <th className="px-4 py-2.5">Actual</th>
                                <th className="px-4 py-2.5">Variance</th>
                                <th className="px-4 py-2.5">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {shifts.map((s) => (
                                <tr key={s.id}>
                                    <td className="px-4 py-2.5 font-semibold">{s.user?.name}</td>
                                    <td className="px-4 py-2.5 font-mono">₹{s.opening_cash}</td>
                                    <td className="px-4 py-2.5 font-mono">₹{s.expected_cash}</td>
                                    <td className="px-4 py-2.5 font-mono">{s.closing_cash !== null ? `₹${s.closing_cash}` : '—'}</td>
                                    <td className={`px-4 py-2.5 font-mono font-bold ${s.variance < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                        {s.variance !== null ? `₹${s.variance}` : '—'}
                                    </td>
                                    <td className="px-4 py-2.5"><StatusBadge status={s.status} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
