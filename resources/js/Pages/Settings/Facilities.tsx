import React from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { Dumbbell, Trash2 } from 'lucide-react';

export default function FacilitiesSettings({ facilities }: { facilities: any[] }) {
    const form = useForm({
        name: '',
        category: 'Pool & Leisure',
        description: '',
        access_type: 'FREE_FOR_GUESTS',
        price_label: '',
        open_time: '07:00',
        close_time: '21:00',
        rules: '',
        action_type: 'INFO_ONLY',
        image_url: '',
        image: null as File | null,
    });

    return (
        <AppLayout title="Facilities & Amenities">
            <Head title="Facilities & Amenities" />

            <div className="flex items-center justify-between mb-4 text-xs">
                <div className="flex items-center gap-2">
                    <Link href="/settings" className="px-3 py-1.5 bg-white border border-slate-200 rounded font-semibold text-slate-700">
                        ← Back to Settings
                    </Link>
                    <Link href="/dashboard/settings/gallery" className="px-3 py-1.5 bg-white border border-slate-200 rounded font-semibold text-slate-700">
                        Photo Gallery →
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post('/settings/facilities', {
                            forceFormData: true,
                            onSuccess: () => form.reset('name', 'description', 'price_label', 'rules', 'image_url', 'image'),
                        });
                    }}
                    className="bg-white border border-slate-200 rounded p-4 space-y-3 h-fit"
                >
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                        <Dumbbell className="w-4 h-4 text-amber-600" /> Add Hotel Facility
                    </div>
                    <input placeholder="Facility Name (e.g. Swimming Pool) *" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                    <div className="grid grid-cols-2 gap-2">
                        <select value={form.data.category} onChange={(e) => form.setData('category', e.target.value)} className="px-2.5 py-1.5 border rounded">
                            <option value="Pool & Leisure">Pool &amp; Leisure</option>
                            <option value="Spa & Wellness">Spa &amp; Wellness</option>
                            <option value="Fitness & Gym">Fitness &amp; Gym</option>
                            <option value="Dining & Bar">Dining &amp; Bar</option>
                            <option value="Business & Games">Business &amp; Games</option>
                        </select>
                        <select value={form.data.access_type} onChange={(e) => form.setData('access_type', e.target.value)} className="px-2.5 py-1.5 border rounded font-semibold">
                            <option value="FREE_FOR_GUESTS">FREE for Guests</option>
                            <option value="PAID">PAID</option>
                            <option value="PAY_PER_ORDER">Pay Per Order</option>
                        </select>
                    </div>
                    {form.data.access_type !== 'FREE_FOR_GUESTS' && (
                        <input placeholder="Price Label (e.g. ₹999 / session)" value={form.data.price_label} onChange={(e) => form.setData('price_label', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                    )}
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[10px] font-semibold text-slate-500">Opens</label>
                            <input type="time" value={form.data.open_time} onChange={(e) => form.setData('open_time', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block text-[10px] font-semibold text-slate-500">Closes</label>
                            <input type="time" value={form.data.close_time} onChange={(e) => form.setData('close_time', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                    </div>
                    <select value={form.data.action_type} onChange={(e) => form.setData('action_type', e.target.value)} className="w-full px-2.5 py-1.5 border rounded">
                        <option value="INFO_ONLY">Info Only</option>
                        <option value="REQUEST_SLOT_OR_TABLE">Request Slot / Table (Routes to Concierge)</option>
                        <option value="OPEN_BAR_MENU">Open Dining / Bar Menu</option>
                    </select>
                    <textarea placeholder="Description" value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" rows={2} />
                    <input placeholder="Rules / Dress Code (e.g. Nylon swimwear required)" value={form.data.rules} onChange={(e) => form.setData('rules', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                    <input placeholder="Cover Image URL (or upload below)" value={form.data.image_url} onChange={(e) => form.setData('image_url', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                    <input type="file" accept="image/*" onChange={(e) => form.setData('image', e.target.files?.[0] ?? null)} />
                    <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">Save Facility</button>
                </form>

                <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {facilities.map((f) => (
                        <div key={f.id} className="bg-white border border-slate-200 rounded overflow-hidden flex flex-col justify-between">
                            <div>
                                {f.image_url && <img src={f.image_url} alt={f.name} className="w-full h-36 object-cover" />}
                                <div className="p-4 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-bold text-sm text-slate-900">{f.name}</span>
                                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                                            f.access_type === 'FREE_FOR_GUESTS' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                        }`}>
                                            {f.access_type === 'FREE_FOR_GUESTS' ? 'FREE' : f.price_label || 'PAID'}
                                        </span>
                                    </div>
                                    <div className="text-slate-500">{f.category} · {f.open_time} – {f.close_time}</div>
                                    {f.description && <p className="text-slate-600">{f.description}</p>}
                                    {f.rules && <p className="text-[11px] text-amber-800 bg-amber-50 p-1.5 rounded">Rule: {f.rules}</p>}
                                </div>
                            </div>
                            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className={`text-[11px] font-bold ${f.is_active ? 'text-emerald-700' : 'text-slate-500'}`}>
                                        {f.is_active ? '● Live on Guest App' : '○ Hidden from Guests'}
                                    </span>
                                    <button
                                        onClick={() => router.post(`/settings/facilities/${f.id}/toggle`)}
                                        className="px-2 py-0.5 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 rounded text-[11px] font-semibold"
                                    >
                                        {f.is_active ? 'Hide' : 'Show'}
                                    </button>
                                </div>
                                <button
                                    onClick={() => router.delete(`/settings/facilities/${f.id}`)}
                                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
