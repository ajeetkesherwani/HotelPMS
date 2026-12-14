import React from 'react';
import { Head } from '@inertiajs/react';
import SuperAdminLayout from '@/Layouts/SuperAdminLayout';

export default function SuperAdminOverview({ kpis, planDistribution, revenueTrend, auditLogs }: any) {
    const maxRev = Math.max(1, ...revenueTrend.map((r: any) => r.revenue));

    return (
        <SuperAdminLayout title="SaaS Executive Overview">
            <Head title="Super Admin Overview" />

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Monthly Recurring Revenue</div>
                    <div className="text-2xl font-bold font-mono text-slate-900 mt-1">₹{kpis.mrr.toLocaleString('en-IN')}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Active Paying Hotels</div>
                    <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">{kpis.activePayingHotels}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Active Free Trials</div>
                    <div className="text-2xl font-bold font-mono text-amber-700 mt-1">{kpis.activeTrials}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Expiring in 7 Days</div>
                    <div className="text-2xl font-bold font-mono text-rose-600 mt-1">{kpis.expiring7d}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Active Rooms Platform-Wide</div>
                    <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{kpis.totalActiveRooms}</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs font-bold text-slate-900 mb-4">SaaS Revenue Growth (Last 6 Months)</div>
                    <div className="flex items-end gap-3 h-40">
                        {revenueTrend.map((r: any) => (
                            <div key={r.month} className="flex-1 flex flex-col items-center gap-1.5">
                                <div className="text-[10px] font-mono text-slate-600">₹{r.revenue.toLocaleString('en-IN')}</div>
                                <div
                                    className="w-full bg-violet-600 rounded-t"
                                    style={{ height: `${Math.max(6, Math.round((r.revenue / maxRev) * 100))}%` }}
                                />
                                <div className="text-[10px] text-slate-500">{r.month}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded p-4 text-xs space-y-3">
                    <div className="font-bold text-slate-900">Plan Distribution ({kpis.totalHotels} Hotels)</div>
                    {planDistribution.map((p: any) => (
                        <div key={p.name} className="flex items-center justify-between py-1.5 border-b border-slate-100">
                            <span className="font-semibold text-slate-700">{p.name}</span>
                            <span className="font-mono font-bold text-slate-900">{p.count} hotels</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-700">
                    Super Admin Audit Log
                </div>
                <table className="w-full text-xs text-left">
                    <thead className="border-b border-slate-200 uppercase text-[11px] text-slate-500">
                        <tr>
                            <th className="px-4 py-2">Admin</th>
                            <th className="px-4 py-2">Action</th>
                            <th className="px-4 py-2">Target Hotel</th>
                            <th className="px-4 py-2">Timestamp</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {auditLogs.map((log: any) => (
                            <tr key={log.id}>
                                <td className="px-4 py-2 font-semibold">{log.admin?.name}</td>
                                <td className="px-4 py-2 font-mono">{log.action}</td>
                                <td className="px-4 py-2">{log.target_organization?.name ?? '—'}</td>
                                <td className="px-4 py-2 text-slate-500">{new Date(log.created_at).toLocaleString('en-IN')}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </SuperAdminLayout>
    );
}
