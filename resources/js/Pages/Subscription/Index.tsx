import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { PLAN_FEATURE_LIST, PLAN_FEATURES_METADATA, PlanFeatureKey } from '@/lib/plan-features';
import { Check, CreditCard, HelpCircle, X } from 'lucide-react';

export default function SubscriptionIndex({ info, plans, invoices }: any) {
    const [cycle, setCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
    const [payMethod, setPayMethod] = useState<'RAZORPAY' | 'UPI_MANUAL' | 'BANK_TRANSFER'>('RAZORPAY');
    const [openTooltip, setOpenTooltip] = useState<string | null>(null);

    const sub = info?.subscription;
    const plan = info?.plan;
    const usage = info?.usage ?? {};
    const limits = info?.limits ?? {};

    const meter = (label: string, used: number, max: number) => {
        const pct = Math.min(100, Math.round((used / Math.max(1, max)) * 100));
        return (
            <div className="p-3 bg-white border border-slate-200 rounded space-y-1.5">
                <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-700">{label}</span>
                    <span className="font-mono font-bold text-slate-900">{used} / {max}</span>
                </div>
                <div className="h-2 bg-slate-200 rounded overflow-hidden">
                    <div className={`h-full ${pct >= 90 ? 'bg-rose-600' : 'bg-emerald-600'}`} style={{ width: `${pct}%` }} />
                </div>
            </div>
        );
    };

    return (
        <AppLayout title="Subscription & Billing">
            <Head title="Subscription & Billing" />

            <div className="bg-white border border-slate-200 rounded p-5 mb-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="text-xs text-slate-500">Current Plan</div>
                    <div className="text-xl font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                        {plan?.name ?? 'Trial'}
                        <StatusBadge status={sub?.status === 'SUSPENDED' ? 'rejected' : 'approved'} label={sub?.status ?? 'TRIALING'} />
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                        Renews / Valid Until: <span className="font-mono font-semibold text-slate-800">{sub?.current_period_end ? new Date(sub.current_period_end).toLocaleDateString('en-IN') : '—'}</span>
                    </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                    <button onClick={() => setCycle('MONTHLY')} className={`px-3 py-1.5 rounded border font-semibold ${cycle === 'MONTHLY' ? 'bg-slate-900 text-white' : 'bg-white'}`}>
                        Monthly Billing
                    </button>
                    <button onClick={() => setCycle('YEARLY')} className={`px-3 py-1.5 rounded border font-semibold ${cycle === 'YEARLY' ? 'bg-slate-900 text-white' : 'bg-white'}`}>
                        Yearly (Save 2 Months)
                    </button>
                    <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as any)} className="px-2.5 py-1.5 border rounded bg-white">
                        <option value="RAZORPAY">Razorpay</option>
                        <option value="UPI_MANUAL">UPI</option>
                        <option value="BANK_TRANSFER">Bank Transfer</option>
                    </select>
                </div>
            </div>

            {/* Live Quota Meters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
                {meter('Rooms Used', usage.rooms ?? 0, limits.max_rooms ?? 20)}
                {meter('Branches Used', usage.branches ?? 0, limits.max_branches ?? 1)}
                {meter('Staff Accounts Used', usage.staff ?? 0, limits.max_staff ?? 10)}
            </div>

            {/* Plan Comparison Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 text-xs">
                {plans.map((p: any) => {
                    const isCurrent = plan?.id === p.id;
                    const price = cycle === 'YEARLY' ? p.yearly_price_inr : p.monthly_price_inr;
                    return (
                        <div key={p.id} className={`bg-white border rounded p-5 flex flex-col justify-between space-y-4 ${isCurrent ? 'border-amber-500 ring-1 ring-amber-400' : 'border-slate-200'}`}>
                            <div className="space-y-2">
                                <div className="font-bold text-base text-slate-900">{p.name}</div>
                                <div className="text-2xl font-bold font-mono text-slate-900">
                                    ₹{Number(price).toLocaleString('en-IN')}
                                    <span className="text-xs font-normal text-slate-500">/{cycle === 'YEARLY' ? 'yr' : 'mo'}</span>
                                </div>
                                <div className="text-slate-600 pt-1">
                                    Up to {p.max_branches} branch(es) · {p.max_rooms} rooms · {p.max_staff} staff
                                </div>
                                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                                    {Object.entries(p.features || {}).map(([feat, enabled]: any) => {
                                        const meta = PLAN_FEATURES_METADATA[feat as PlanFeatureKey];
                                        return (
                                            <div key={feat} className="flex items-start gap-1.5">
                                                {enabled ? <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" /> : <X className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />}
                                                <span className={enabled ? 'text-slate-800 font-medium' : 'text-slate-400'}>
                                                    {meta ? meta.title : feat}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                            <button
                                onClick={() => router.post('/dashboard/subscription/upgrade', { plan_id: p.id, billing_cycle: cycle, payment_method: payMethod })}
                                className={`w-full py-2 rounded font-semibold flex items-center justify-center gap-1.5 ${
                                    isCurrent ? 'bg-slate-900 text-white' : 'bg-amber-500 text-slate-950'
                                }`}
                            >
                                <CreditCard className="w-3.5 h-3.5" />
                                {isCurrent ? 'Renew Current Plan' : `Upgrade to ${p.name}`}
                            </button>
                        </div>
                    );
                })}
            </div>

            {/* Structured Feature Comparison Matrix with Tooltips */}
            <div className="bg-white border border-slate-200 rounded overflow-x-auto mb-6">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-700">
                    Feature Comparison Matrix (Click (?) for full details)
                </div>
                <table className="w-full text-xs text-left">
                    <thead className="border-b border-slate-200 uppercase text-[11px] text-slate-500">
                        <tr>
                            <th className="px-4 py-2.5">Feature &amp; Benefit</th>
                            {plans.map((p: any) => (
                                <th key={p.id} className="px-4 py-2.5 text-center">{p.name}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {PLAN_FEATURE_LIST.map((meta) => (
                            <tr key={meta.key}>
                                <td className="px-4 py-3 space-y-1">
                                    <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                                        <span>{meta.title}</span>
                                        <button
                                            type="button"
                                            onClick={() => setOpenTooltip(openTooltip === meta.key ? null : meta.key)}
                                            title={meta.description}
                                            className="text-slate-400 hover:text-amber-600"
                                        >
                                            <HelpCircle className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    <div className="text-[11px] text-slate-500">{meta.tagline}</div>
                                    {openTooltip === meta.key && (
                                        <div className="p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-900">
                                            {meta.description}
                                        </div>
                                    )}
                                </td>
                                {plans.map((p: any) => {
                                    const enabled = Boolean(p.features?.[meta.key]);
                                    return (
                                        <td key={p.id} className="px-4 py-3 text-center">
                                            {enabled ? (
                                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-700">
                                                    <Check className="w-4 h-4" />
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-400">
                                                    <X className="w-4 h-4" />
                                                </span>
                                            )}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* SaaS Invoices */}
            <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-700">
                    Subscription Invoices
                </div>
                <table className="w-full text-xs text-left">
                    <thead className="border-b border-slate-200 uppercase text-[11px] text-slate-500">
                        <tr>
                            <th className="px-4 py-2">Invoice #</th>
                            <th className="px-4 py-2">Amount + 18% GST</th>
                            <th className="px-4 py-2">Total</th>
                            <th className="px-4 py-2">Method</th>
                            <th className="px-4 py-2">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {invoices.map((inv: any) => (
                            <tr key={inv.id}>
                                <td className="px-4 py-2 font-mono font-semibold">{inv.invoice_number}</td>
                                <td className="px-4 py-2 font-mono">₹{inv.amount_inr} + ₹{inv.gst_amount_inr}</td>
                                <td className="px-4 py-2 font-mono font-bold">₹{inv.total_inr}</td>
                                <td className="px-4 py-2 uppercase">{inv.payment_method}</td>
                                <td className="px-4 py-2"><StatusBadge status="paid" label={inv.status} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AppLayout>
    );
}
