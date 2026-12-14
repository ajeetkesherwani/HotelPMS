import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import SuperAdminLayout from '@/Layouts/SuperAdminLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { Plus, Search, UserCheck, X } from 'lucide-react';

export default function SuperAdminTenants({ tenants, plans }: any) {
    const [search, setSearch] = useState('');
    const [deployOpen, setDeployOpen] = useState(false);

    const deployForm = useForm({
        hotel_name: '',
        owner_name: '',
        email: '',
        mobile: '',
        password: 'password',
        city: '',
        address: '',
        gstin: '',
        plan_id: String(plans[0]?.id ?? ''),
        status: 'TRIALING',
        billing_cycle: 'MONTHLY',
    });

    const filtered = tenants.filter((t: any) =>
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        (t.email || '').toLowerCase().includes(search.toLowerCase()) ||
        (t.phone || '').includes(search)
    );

    return (
        <SuperAdminLayout title="Hotel Tenants & 1-Click Deployment">
            <Head title="Hotel Tenants" />

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                        placeholder="Search hotel, owner email or phone..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 text-xs border border-slate-300 rounded w-72 bg-white"
                    />
                </div>
                <button
                    onClick={() => setDeployOpen(true)}
                    className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded flex items-center gap-1.5"
                >
                    <Plus className="w-4 h-4" /> Deploy New Hotel
                </button>
            </div>

            <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                        <tr>
                            <th className="px-4 py-2.5">Hotel &amp; Owner</th>
                            <th className="px-4 py-2.5">Plan &amp; Usage</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5">Expiry</th>
                            <th className="px-4 py-2.5 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filtered.map((t: any) => (
                            <tr key={t.id}>
                                <td className="px-4 py-2.5">
                                    <div className="font-bold text-slate-900">{t.name}</div>
                                    <div className="text-slate-500">{t.owner_name} · {t.email} · {t.phone}</div>
                                </td>
                                <td className="px-4 py-2.5">
                                    <div className="font-semibold text-violet-700">{t.subscription?.plan?.name ?? '—'}</div>
                                    <div className="text-slate-500">{t.branches_count} branch(es) · {t.rooms_count} rooms</div>
                                </td>
                                <td className="px-4 py-2.5">
                                    <StatusBadge status={t.subscription?.status === 'SUSPENDED' ? 'rejected' : 'approved'} label={t.subscription?.status ?? 'TRIALING'} />
                                </td>
                                <td className="px-4 py-2.5 font-mono">
                                    {t.subscription?.current_period_end ? new Date(t.subscription.current_period_end).toLocaleDateString('en-IN') : '—'}
                                </td>
                                <td className="px-4 py-2.5 text-right space-x-1 whitespace-nowrap">
                                    <select
                                        value={String(t.subscription?.plan_id ?? '')}
                                        onChange={(e) => router.post(`/superadmin/tenants/${t.id}/plan`, { plan_id: e.target.value })}
                                        className="px-2 py-1 border rounded text-[11px] bg-white"
                                    >
                                        {plans.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                    </select>
                                    <button
                                        onClick={() => router.post(`/superadmin/tenants/${t.id}/extend`, { days: 14 })}
                                        className="px-2 py-1 border border-slate-300 rounded font-semibold"
                                    >
                                        +14d
                                    </button>
                                    <button
                                        onClick={() => {
                                            const amt = prompt('Offline B2B Amount (INR):', String(t.subscription?.plan?.monthly_price_inr ?? 3499));
                                            if (amt) router.post(`/superadmin/tenants/${t.id}/payment`, { amount_inr: Number(amt), payment_method: 'UPI_MANUAL' });
                                        }}
                                        className="px-2 py-1 bg-emerald-600 text-white rounded font-semibold"
                                    >
                                        Record Pay
                                    </button>
                                    <button
                                        onClick={() => router.post(`/superadmin/tenants/${t.id}/suspend`)}
                                        className="px-2 py-1 bg-rose-600 text-white rounded font-semibold"
                                    >
                                        {t.subscription?.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                                    </button>
                                    <button
                                        onClick={() => router.post(`/superadmin/tenants/${t.id}/impersonate`)}
                                        className="px-2.5 py-1 bg-slate-900 text-white rounded font-semibold inline-flex items-center gap-1"
                                    >
                                        <UserCheck className="w-3 h-3" /> Login as Owner
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {deployOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
                    <div className="bg-white border border-slate-200 rounded-md w-full max-w-xl p-5 space-y-4 text-xs">
                        <div className="flex items-center justify-between border-b pb-2">
                            <h2 className="text-sm font-bold text-slate-900">Deploy New Hotel Tenant</h2>
                            <button onClick={() => setDeployOpen(false)}><X className="w-4 h-4 text-slate-400" /></button>
                        </div>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                deployForm.post('/superadmin/tenants/deploy', { onSuccess: () => setDeployOpen(false) });
                            }}
                            className="space-y-3"
                        >
                            <div className="grid grid-cols-2 gap-3">
                                <input placeholder="Hotel Name *" value={deployForm.data.hotel_name} onChange={(e) => deployForm.setData('hotel_name', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input placeholder="Owner Full Name *" value={deployForm.data.owner_name} onChange={(e) => deployForm.setData('owner_name', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input type="email" placeholder="Owner Email *" value={deployForm.data.email} onChange={(e) => deployForm.setData('email', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input placeholder="Owner Mobile *" value={deployForm.data.mobile} onChange={(e) => deployForm.setData('mobile', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input placeholder="Initial Password *" value={deployForm.data.password} onChange={(e) => deployForm.setData('password', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input placeholder="City *" value={deployForm.data.city} onChange={(e) => deployForm.setData('city', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input placeholder="GSTIN (optional)" value={deployForm.data.gstin} onChange={(e) => deployForm.setData('gstin', e.target.value)} className="px-2.5 py-1.5 border rounded font-mono uppercase" />
                                <select value={deployForm.data.plan_id} onChange={(e) => deployForm.setData('plan_id', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                    {plans.map((p: any) => <option key={p.id} value={p.id}>{p.name} (₹{p.monthly_price_inr}/mo)</option>)}
                                </select>
                                <select value={deployForm.data.status} onChange={(e) => deployForm.setData('status', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                    <option value="TRIALING">Start Free Trial</option>
                                    <option value="ACTIVE">Paid Active (Generate SaaS Invoice)</option>
                                </select>
                                <select value={deployForm.data.billing_cycle} onChange={(e) => deployForm.setData('billing_cycle', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                    <option value="MONTHLY">Monthly Billing</option>
                                    <option value="YEARLY">Yearly Billing</option>
                                </select>
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setDeployOpen(false)} className="px-3 py-1.5 border rounded">Cancel</button>
                                <button type="submit" className="px-4 py-1.5 bg-violet-600 text-white font-semibold rounded">Deploy Hotel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </SuperAdminLayout>
    );
}
