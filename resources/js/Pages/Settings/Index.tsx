import React from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useTranslation } from '@/i18n/translations';

export default function SettingsIndex({ organization, activeBranch }: any) {
    const { t } = useTranslation();

    const branchForm = useForm({
        name: activeBranch?.name ?? '',
        description: activeBranch?.description ?? '',
        email: activeBranch?.email ?? '',
        phone: activeBranch?.phone ?? '',
        address: activeBranch?.address ?? '',
        city: activeBranch?.city ?? '',
        state: activeBranch?.state ?? '',
        gstin: activeBranch?.gstin ?? '',
        checkin_time: activeBranch?.checkin_time ?? '12:00',
        checkout_time: activeBranch?.checkout_time ?? '11:00',
        weekend_days: activeBranch?.weekend_days ?? ['Sat', 'Sun'],
        fb_gst_rate: activeBranch?.fb_gst_rate ?? 5,
        fb_service_charge_rate: activeBranch?.fb_service_charge_rate ?? 5,
        laundry_gst_rate: activeBranch?.laundry_gst_rate ?? 18,
        logo: null as File | null,
    });

    const newBranchForm = useForm({ name: '', city: '', state: '', address: '', phone: '', gstin: '' });

    const toggleWeekendDay = (day: string) => {
        const current: string[] = branchForm.data.weekend_days;
        branchForm.setData('weekend_days', current.includes(day) ? current.filter((d) => d !== day) : [...current, day]);
    };

    return (
        <AppLayout title={t('settings')}>
            <Head title={t('settings')} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                {/* Hotel Settings & Tax Engine */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        branchForm.post('/settings/branch', { forceFormData: true });
                    }}
                    className="lg:col-span-2 bg-white border border-slate-200 rounded p-5 space-y-4"
                >
                    <div className="font-bold text-sm text-slate-900">Property Settings, Logo & Indian GST Engine</div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block font-semibold mb-1">Hotel Name</label>
                            <input value={branchForm.data.name} onChange={(e) => branchForm.setData('name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">GSTIN</label>
                            <input value={branchForm.data.gstin} onChange={(e) => branchForm.setData('gstin', e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono uppercase" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Reception Phone</label>
                            <input value={branchForm.data.phone} onChange={(e) => branchForm.setData('phone', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Email</label>
                            <input value={branchForm.data.email} onChange={(e) => branchForm.setData('email', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div className="col-span-2">
                            <label className="block font-semibold mb-1">Address</label>
                            <input value={branchForm.data.address} onChange={(e) => branchForm.setData('address', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Check-in Time</label>
                            <input type="time" value={branchForm.data.checkin_time} onChange={(e) => branchForm.setData('checkin_time', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Check-out Time</label>
                            <input type="time" value={branchForm.data.checkout_time} onChange={(e) => branchForm.setData('checkout_time', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                    </div>

                    <div>
                        <label className="block font-semibold mb-1.5">Weekend Days (Auto-applies Weekend Room Rates)</label>
                        <div className="flex flex-wrap gap-2">
                            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                                <button
                                    type="button"
                                    key={d}
                                    onClick={() => toggleWeekendDay(d)}
                                    className={`px-3 py-1 rounded border font-semibold ${
                                        branchForm.data.weekend_days.includes(d) ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600'
                                    }`}
                                >
                                    {d}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 border-t pt-3">
                        <div>
                            <label className="block font-semibold mb-1">F&B GST %</label>
                            <input type="number" step="0.5" value={branchForm.data.fb_gst_rate} onChange={(e) => branchForm.setData('fb_gst_rate', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">F&B Service Charge %</label>
                            <input type="number" step="0.5" value={branchForm.data.fb_service_charge_rate} onChange={(e) => branchForm.setData('fb_service_charge_rate', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Laundry GST %</label>
                            <input type="number" step="0.5" value={branchForm.data.laundry_gst_rate} onChange={(e) => branchForm.setData('laundry_gst_rate', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                    </div>

                    <div>
                        <label className="block font-semibold mb-1">Hotel Logo (Invoices & QR App)</label>
                        <input type="file" accept="image/*" onChange={(e) => branchForm.setData('logo', e.target.files?.[0] ?? null)} />
                    </div>

                    <button type="submit" className="px-4 py-2 bg-slate-900 text-white font-semibold rounded">{t('save_changes')}</button>
                </form>

                {/* SaaS Subscription & Add Branch */}
                <div className="space-y-4">
                    <div className="bg-white border border-slate-200 rounded p-4 space-y-3">
                        <div className="font-bold text-sm text-slate-900">SaaS Subscription & Feature Gating</div>
                        <div className="text-slate-600">
                            Current Plan: <span className="font-bold uppercase text-amber-700">{organization.subscription_plan}</span>
                            <div>Max Rooms: {organization.max_rooms} · Max Branches: {organization.max_branches}</div>
                            <div>Valid Until: {organization.plan_valid_until}</div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {['free_trial', 'starter', 'pro', 'enterprise'].map((plan) => (
                                <button
                                    key={plan}
                                    onClick={() => router.post('/settings/plan', { subscription_plan: plan })}
                                    className={`py-1.5 px-2 rounded border font-semibold uppercase text-[11px] ${
                                        organization.subscription_plan === plan ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700'
                                    }`}
                                >
                                    {plan.replace('_', ' ')}
                                </button>
                            ))}
                        </div>
                    </div>

                    <form onSubmit={(e) => { e.preventDefault(); newBranchForm.post('/settings/branches', { onSuccess: () => newBranchForm.reset() }); }} className="bg-white border border-slate-200 rounded p-4 space-y-2.5">
                        <div className="font-bold text-sm text-slate-900">Add New Hotel Branch</div>
                        <input placeholder="Property Name *" value={newBranchForm.data.name} onChange={(e) => newBranchForm.setData('name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <div className="grid grid-cols-2 gap-2">
                            <input placeholder="City *" value={newBranchForm.data.city} onChange={(e) => newBranchForm.setData('city', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                            <input placeholder="State *" value={newBranchForm.data.state} onChange={(e) => newBranchForm.setData('state', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                        </div>
                        <input placeholder="Address *" value={newBranchForm.data.address} onChange={(e) => newBranchForm.setData('address', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <input placeholder="Phone *" value={newBranchForm.data.phone} onChange={(e) => newBranchForm.setData('phone', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">Create Property</button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
