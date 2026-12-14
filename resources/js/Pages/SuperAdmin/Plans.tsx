import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import SuperAdminLayout from '@/Layouts/SuperAdminLayout';
import { PLAN_FEATURE_LIST, PLAN_FEATURES_METADATA, PlanFeatureKey } from '@/lib/plan-features';

export default function SuperAdminPlans({ plans }: { plans: any[] }) {
    const form = useForm({
        name: '',
        slug: '',
        monthly_price_inr: 2499,
        yearly_price_inr: 24990,
        trial_days: 14,
        max_branches: 3,
        max_rooms: 40,
        max_staff: 20,
        features: {
            otaSync: true,
            smartPricing: true,
            pwaPushMarketing: true,
            customRingtones: true,
            formCExport: true,
        } as Record<PlanFeatureKey, boolean>,
    });

    const toggleFeature = (key: PlanFeatureKey) => {
        form.setData('features', {
            ...form.data.features,
            [key]: !form.data.features[key],
        });
    };

    return (
        <SuperAdminLayout title="Subscription Plans Manager">
            <Head title="Subscription Plans" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post('/superadmin/plans', { onSuccess: () => form.reset('name', 'slug') });
                    }}
                    className="bg-white border border-slate-200 rounded p-4 space-y-3 h-fit"
                >
                    <div className="font-bold text-sm text-slate-900">Create Pricing Tier</div>
                    <input placeholder="Plan Name (e.g. Boutique Pro)" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                    <input placeholder="Slug (e.g. boutique-plus)" value={form.data.slug} onChange={(e) => form.setData('slug', e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono" required />
                    <div className="grid grid-cols-2 gap-2">
                        <input type="number" placeholder="Monthly ₹" value={form.data.monthly_price_inr} onChange={(e) => form.setData('monthly_price_inr', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                        <input type="number" placeholder="Yearly ₹" value={form.data.yearly_price_inr} onChange={(e) => form.setData('yearly_price_inr', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                        <input type="number" placeholder="Max Branches" value={form.data.max_branches} onChange={(e) => form.setData('max_branches', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                        <input type="number" placeholder="Max Rooms" value={form.data.max_rooms} onChange={(e) => form.setData('max_rooms', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                        <input type="number" placeholder="Max Staff" value={form.data.max_staff} onChange={(e) => form.setData('max_staff', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                        <input type="number" placeholder="Trial Days" value={form.data.trial_days} onChange={(e) => form.setData('trial_days', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                    </div>

                    <div className="border-t pt-3 space-y-2">
                        <div className="font-bold text-slate-800">Unlocked Features</div>
                        {PLAN_FEATURE_LIST.map((meta) => (
                            <label key={meta.key} className="flex items-start gap-2 p-2 border border-slate-200 rounded bg-slate-50 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={Boolean(form.data.features[meta.key])}
                                    onChange={() => toggleFeature(meta.key)}
                                    className="mt-0.5"
                                />
                                <div>
                                    <div className="font-semibold text-slate-900">{meta.title}</div>
                                    <div className="text-[11px] text-slate-500">{meta.description}</div>
                                </div>
                            </label>
                        ))}
                    </div>

                    <button type="submit" className="w-full py-2 bg-violet-600 text-white font-semibold rounded">Create Plan</button>
                </form>

                <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {plans.map((p) => (
                        <div key={p.id} className="bg-white border border-slate-200 rounded p-4 space-y-2.5 h-fit">
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-sm text-slate-900">{p.name}</span>
                                <span className="text-[11px] font-mono text-slate-500">{p.subscriptions_count} hotels</span>
                            </div>
                            <div className="font-mono font-bold text-base text-violet-700">
                                ₹{p.monthly_price_inr}/mo · ₹{p.yearly_price_inr}/yr
                            </div>
                            <div className="text-slate-600">
                                Quotas: {p.max_branches} branches · {p.max_rooms} rooms · {p.max_staff} staff
                            </div>
                            <div className="space-y-1.5 pt-2 border-t border-slate-100">
                                {Object.entries(p.features || {}).map(([k, v]) => {
                                    const meta = PLAN_FEATURES_METADATA[k as PlanFeatureKey];
                                    return (
                                        <div key={k} className={`p-1.5 rounded border text-[11px] ${v ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                                            <div className="font-semibold">{meta ? meta.title : k}</div>
                                            {meta && <div className="text-[10px] opacity-80">{meta.tagline}</div>}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </SuperAdminLayout>
    );
}
