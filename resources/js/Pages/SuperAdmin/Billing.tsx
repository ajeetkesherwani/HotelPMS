import React from 'react';
import { Head } from '@inertiajs/react';
import SuperAdminLayout from '@/Layouts/SuperAdminLayout';
import { StatusBadge } from '@/Components/StatusBadge';

export default function SuperAdminBilling({ invoices, overdue }: { invoices: any[]; overdue: any[] }) {
    return (
        <SuperAdminLayout title="SaaS Billing & B2B Invoices">
            <Head title="SaaS Billing" />

            {overdue.length > 0 && (
                <div className="mb-5 bg-rose-50 border border-rose-200 rounded p-4 text-xs space-y-2">
                    <div className="font-bold text-rose-900">Expiring Soon / Overdue Renewals ({overdue.length})</div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        {overdue.map((s) => (
                            <div key={s.id} className="bg-white border border-rose-200 rounded p-2.5">
                                <div className="font-bold text-slate-900">{s.organization?.name}</div>
                                <div className="text-slate-500">{s.plan?.name} · {s.status}</div>
                                <div className="font-mono text-[11px] text-rose-700 mt-1">
                                    Ends: {s.current_period_end ? new Date(s.current_period_end).toLocaleDateString('en-IN') : '—'}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                        <tr>
                            <th className="px-4 py-2.5">Invoice #</th>
                            <th className="px-4 py-2.5">Hotel Organization</th>
                            <th className="px-4 py-2.5">Method</th>
                            <th className="px-4 py-2.5">Base + 18% GST</th>
                            <th className="px-4 py-2.5">Total</th>
                            <th className="px-4 py-2.5">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {invoices.map((inv) => (
                            <tr key={inv.id}>
                                <td className="px-4 py-2.5 font-mono font-semibold">{inv.invoice_number}</td>
                                <td className="px-4 py-2.5 font-semibold text-slate-900">{inv.organization?.name}</td>
                                <td className="px-4 py-2.5 uppercase">{inv.payment_method}</td>
                                <td className="px-4 py-2.5 font-mono">₹{inv.amount_inr} + ₹{inv.gst_amount_inr}</td>
                                <td className="px-4 py-2.5 font-mono font-bold">₹{inv.total_inr}</td>
                                <td className="px-4 py-2.5"><StatusBadge status="paid" label={inv.status} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </SuperAdminLayout>
    );
}
