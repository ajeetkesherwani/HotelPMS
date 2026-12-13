import React from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { Megaphone, Send, Tag, Users } from 'lucide-react';

export default function MarketingIndex({ campaigns = [], subscribedCount = 0, totalDevices = 0 }: any) {
    const form = useForm({
        title: '',
        message: '',
        discount_code: '',
        valid_till: '',
        target_audience: 'all_past_guests',
    });

    const submitCampaign = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/marketing', {
            onSuccess: () => form.reset('title', 'message', 'discount_code', 'valid_till'),
        });
    };

    return (
        <AppLayout title="Marketing & Offers">
            <Head title="Marketing & Offers" />

            {/* Top Reach Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5 text-xs">
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-[11px] font-semibold uppercase text-slate-500">Subscribed Guest Devices</div>
                    <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{subscribedCount}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Opted-in for promotional push</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-[11px] font-semibold uppercase text-slate-500">Total Registered PWA Devices</div>
                    <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{totalDevices}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Scoped strictly to your organization</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-[11px] font-semibold uppercase text-slate-500">Total Campaigns</div>
                    <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{campaigns.length}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Repeat-visit &amp; seasonal offers</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                {/* Create Campaign Form */}
                <form onSubmit={submitCampaign} className="bg-white border border-slate-200 rounded p-4 space-y-3 h-fit">
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                        <Megaphone className="w-4 h-4 text-amber-600" />
                        Create Offer Campaign
                    </div>
                    <div>
                        <label className="block font-semibold mb-1">Campaign Title *</label>
                        <input
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="e.g., Monsoon Heritage Escape — 20% Off"
                            className="w-full px-2.5 py-1.5 border rounded"
                            required
                        />
                    </div>
                    <div>
                        <label className="block font-semibold mb-1">Offer Message *</label>
                        <textarea
                            value={form.data.message}
                            onChange={(e) => form.setData('message', e.target.value)}
                            placeholder="Book direct on our app and enjoy complimentary breakfast..."
                            className="w-full px-2.5 py-1.5 border rounded"
                            rows={3}
                            required
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                        <div>
                            <label className="block font-semibold mb-1">Discount Code</label>
                            <input
                                value={form.data.discount_code}
                                onChange={(e) => form.setData('discount_code', e.target.value.toUpperCase())}
                                placeholder="DIRECT20"
                                className="w-full px-2.5 py-1.5 border rounded font-mono uppercase"
                            />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Valid Till</label>
                            <input
                                type="date"
                                value={form.data.valid_till}
                                onChange={(e) => form.setData('valid_till', e.target.value)}
                                className="w-full px-2.5 py-1.5 border rounded"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block font-semibold mb-1">Target Audience</label>
                        <select
                            value={form.data.target_audience}
                            onChange={(e) => form.setData('target_audience', e.target.value)}
                            className="w-full px-2.5 py-1.5 border rounded bg-white"
                        >
                            <option value="all_past_guests">All Past Guests (Opted-In)</option>
                            <option value="checked_out_30d">Checked-Out &gt; 30 Days Ago</option>
                        </select>
                    </div>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded"
                    >
                        Save Offer Campaign
                    </button>
                </form>

                {/* Campaign List & Broadcast */}
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-200 font-bold text-sm text-slate-900 flex items-center gap-2">
                        <Users className="w-4 h-4 text-slate-600" />
                        Promotional Campaigns &amp; Push Broadcasts
                    </div>
                    {campaigns.length === 0 ? (
                        <div className="p-8 text-center text-slate-400">
                            No campaigns created yet. Create your first direct-booking offer on the left!
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {campaigns.map((c: any) => (
                                <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                                    <div className="space-y-1 max-w-lg">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-slate-900">{c.title}</span>
                                            {c.discount_code && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 border border-amber-200 rounded font-mono font-bold text-amber-900 text-[11px]">
                                                    <Tag className="w-3 h-3" /> {c.discount_code}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-slate-600">{c.message}</p>
                                        <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
                                            <span>
                                                Audience:{' '}
                                                {c.target_audience === 'checked_out_30d' ? 'Checked-Out > 30 Days Ago' : 'All Past Guests'}
                                            </span>
                                            {c.valid_till && <span>Valid till: {c.valid_till}</span>}
                                            {c.sent_at && (
                                                <span className="text-emerald-700 font-semibold">
                                                    Sent to {c.sent_count} device(s)
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => router.post(`/marketing/${c.id}/broadcast`)}
                                        className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded flex items-center gap-1.5 shrink-0"
                                    >
                                        <Send className="w-3.5 h-3.5 text-amber-400" />
                                        Send Push Broadcast
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
