import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from '@/i18n/translations';
import { Printer } from 'lucide-react';

export default function QrStudioIndex({ menuItems, amenities, rooms, branch }: any) {
    const { t } = useTranslation();
    const [tab, setTab] = useState<'qrs' | 'menu' | 'amenities' | 'portal'>('qrs');

    const menuForm = useForm({
        category: 'Starters',
        name: '',
        description: '',
        price: 250,
        is_veg: true,
        item_type: 'A_LA_CARTE',
        child_price: '' as string | number,
        serving_start_time: '07:30',
        serving_end_time: '10:30',
        included_items: [] as string[],
        meal_plan_tag: 'NONE',
    });
    const [includedText, setIncludedText] = useState('');
    const amenityForm = useForm({ name: '', is_free: true, price: 0 });
    const portalForm = useForm({
        upi_id: branch?.upi_id ?? '',
        upi_name: branch?.upi_name ?? '',
        wifi_ssid: branch?.wifi_ssid ?? '',
        wifi_password: branch?.wifi_password ?? '',
        google_review_url: branch?.google_review_url ?? '',
    });

    const origin = typeof window !== 'undefined' ? window.location.origin : '';

    return (
        <AppLayout title={t('qr_studio')}>
            <Head title={t('qr_studio')} />

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 no-print">
                <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded">
                    <button onClick={() => setTab('qrs')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'qrs' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                        QR Code Studio
                    </button>
                    <button onClick={() => setTab('menu')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'menu' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                        Digital F&B Menu ({menuItems.length})
                    </button>
                    <button onClick={() => setTab('amenities')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'amenities' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                        Free Amenities ({amenities.length})
                    </button>
                    <button onClick={() => setTab('portal')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'portal' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                        UPI, Wi-Fi & Google Review
                    </button>
                </div>

                {tab === 'qrs' && (
                    <button onClick={() => window.print()} className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded flex items-center gap-1.5">
                        <Printer className="w-4 h-4" /> Print All QR Cards
                    </button>
                )}
            </div>

            {tab === 'qrs' && (
                <div className="space-y-6">
                    {/* Reception Booking QR */}
                    <div className="bg-white border border-slate-200 rounded p-5 flex flex-wrap items-center gap-6">
                        <div className="p-3 border border-slate-200 rounded bg-white">
                            <QRCodeSVG value={`${origin}/g/book/${branch?.code}`} size={130} />
                        </div>
                        <div className="space-y-1.5 text-xs">
                            <div className="text-sm font-bold text-slate-900">Reception Walk-in Self-Booking QR</div>
                            <p className="text-slate-600">Place at reception desk. Walk-in guests scan to pick dates, upload ID & submit booking request.</p>
                            <div className="font-mono text-slate-500">{origin}/g/book/{branch?.code}</div>
                            <a href={`/g/book/${branch?.code}`} target="_blank" rel="noreferrer" className="inline-block mt-1 px-3 py-1 bg-slate-900 text-white font-semibold rounded no-print">
                                Preview Reception Page
                            </a>
                        </div>
                    </div>

                    {/* Bulk Room QRs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {rooms.map((r: any) => (
                            <div key={r.id} className="bg-white border border-slate-200 rounded p-4 text-center space-y-2 break-inside-avoid">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">{branch?.name}</div>
                                <div className="text-base font-bold text-slate-900">Room {r.room_number} — May I Help You?</div>
                                <div className="flex justify-center py-2">
                                    <QRCodeSVG value={`${origin}/g/room/${r.id}`} size={120} />
                                </div>
                                <div className="text-[11px] text-slate-500">Order Food · Request Amenities · Wi-Fi · Live Bill</div>
                                <a href={`/g/room/${r.id}`} target="_blank" rel="noreferrer" className="inline-block text-[11px] font-semibold text-slate-900 underline no-print">
                                    Open Room {r.room_number} QR App
                                </a>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === 'menu' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            menuForm.transform((d) => ({
                                ...d,
                                included_items: d.item_type === 'BUFFET'
                                    ? includedText.split(',').map((s) => s.trim()).filter(Boolean)
                                    : [],
                                child_price: d.child_price === '' ? null : Number(d.child_price),
                            }));
                            menuForm.post('/qr-studio/menu', {
                                onSuccess: () => {
                                    menuForm.reset('name', 'description');
                                    setIncludedText('');
                                },
                            });
                        }}
                        className="bg-white border border-slate-200 rounded p-4 space-y-3 h-fit"
                    >
                        <div className="font-bold text-slate-900">Add F&amp;B Menu Item / Buffet</div>
                        <div className="grid grid-cols-2 gap-2">
                            <select value={menuForm.data.item_type} onChange={(e) => menuForm.setData('item_type', e.target.value)} className="px-2.5 py-1.5 border rounded font-semibold">
                                <option value="A_LA_CARTE">À La Carte</option>
                                <option value="BUFFET">Buffet Spread</option>
                                <option value="COMBO_THALI">Combo / Thali</option>
                            </select>
                            <select value={menuForm.data.category} onChange={(e) => menuForm.setData('category', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                <option value="Starters">Starters</option>
                                <option value="Main Course">Main Course</option>
                                <option value="Beverages">Beverages</option>
                                <option value="Breakfast">Breakfast</option>
                            </select>
                        </div>
                        <input placeholder="Item / Buffet Name *" value={menuForm.data.name} onChange={(e) => menuForm.setData('name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <input placeholder="Short Description" value={menuForm.data.description} onChange={(e) => menuForm.setData('description', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        <div className="flex items-center gap-3">
                            <input type="number" placeholder={menuForm.data.item_type === 'BUFFET' ? 'Adult Price ₹' : 'Price ₹'} value={menuForm.data.price} onChange={(e) => menuForm.setData('price', Number(e.target.value))} className="flex-1 px-2.5 py-1.5 border rounded" required />
                            <label className="flex items-center gap-1.5 font-semibold">
                                <input type="checkbox" checked={menuForm.data.is_veg} onChange={(e) => menuForm.setData('is_veg', e.target.checked)} />
                                Pure Veg
                            </label>
                        </div>

                        {menuForm.data.item_type === 'BUFFET' && (
                            <div className="p-3 bg-amber-50 border border-amber-200 rounded space-y-2.5">
                                <div className="font-bold text-amber-900 text-[11px] uppercase">Buffet Configuration</div>
                                <div className="grid grid-cols-2 gap-2">
                                    <input type="number" placeholder="Child Price ₹ (opt)" value={menuForm.data.child_price} onChange={(e) => menuForm.setData('child_price', e.target.value)} className="px-2 py-1 border rounded bg-white" />
                                    <select value={menuForm.data.meal_plan_tag} onChange={(e) => menuForm.setData('meal_plan_tag', e.target.value)} className="px-2 py-1 border rounded bg-white">
                                        <option value="NONE">No Meal Plan Tag</option>
                                        <option value="BREAKFAST">BREAKFAST (CP/MAP/AP)</option>
                                        <option value="LUNCH">LUNCH (AP)</option>
                                        <option value="DINNER">DINNER (MAP/AP)</option>
                                    </select>
                                    <input type="time" value={menuForm.data.serving_start_time} onChange={(e) => menuForm.setData('serving_start_time', e.target.value)} className="px-2 py-1 border rounded bg-white" />
                                    <input type="time" value={menuForm.data.serving_end_time} onChange={(e) => menuForm.setData('serving_end_time', e.target.value)} className="px-2 py-1 border rounded bg-white" />
                                </div>
                                <textarea
                                    placeholder="Included dishes/counters (comma separated, e.g. Live Dosa Counter, 6 Hot Mains, Salad Bar)"
                                    value={includedText}
                                    onChange={(e) => setIncludedText(e.target.value)}
                                    className="w-full px-2 py-1.5 border rounded bg-white"
                                    rows={2}
                                />
                            </div>
                        )}
                        <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">Add Menu Item</button>
                    </form>

                    <div className="lg:col-span-2 bg-white border border-slate-200 rounded overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                                <tr>
                                    <th className="px-4 py-2.5">Category</th>
                                    <th className="px-4 py-2.5">Item</th>
                                    <th className="px-4 py-2.5">Type</th>
                                    <th className="px-4 py-2.5 text-right">Price</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {menuItems.map((m: any) => (
                                    <tr key={m.id}>
                                        <td className="px-4 py-2.5 font-semibold">{m.category}</td>
                                        <td className="px-4 py-2.5">
                                            <div className="font-semibold text-slate-900">{m.name}</div>
                                            <div className="text-slate-500">{m.description}</div>
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${m.is_veg ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                                {m.is_veg ? 'VEG' : 'NON-VEG'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-right font-mono font-bold">₹{m.price}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'amenities' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <form onSubmit={(e) => { e.preventDefault(); amenityForm.post('/qr-studio/amenities', { onSuccess: () => amenityForm.reset('name') }); }} className="bg-white border border-slate-200 rounded p-4 space-y-3 h-fit">
                        <div className="font-bold text-slate-900">Add Guest Request Item</div>
                        <input placeholder="Amenity Name (e.g. Towel, Water Bottle)" value={amenityForm.data.name} onChange={(e) => amenityForm.setData('name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <label className="flex items-center gap-2 font-semibold">
                            <input type="checkbox" checked={amenityForm.data.is_free} onChange={(e) => amenityForm.setData('is_free', e.target.checked)} />
                            Complimentary (Free)
                        </label>
                        <button type="submit" className="px-4 py-2 bg-slate-900 text-white font-semibold rounded">Save Item</button>
                    </form>

                    <div className="bg-white border border-slate-200 rounded p-4 space-y-2">
                        <div className="font-bold text-slate-900 mb-2">Configured Guest Amenities</div>
                        {amenities.map((a: any) => (
                            <div key={a.id} className="flex justify-between py-1.5 border-b border-slate-100">
                                <span className="font-medium">{a.name}</span>
                                <span className="text-emerald-700 font-semibold">{a.is_free ? 'Free' : `₹${a.price}`}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === 'portal' && (
                <form onSubmit={(e) => { e.preventDefault(); portalForm.post('/qr-studio/portal-config'); }} className="bg-white border border-slate-200 rounded p-5 max-w-xl space-y-3 text-xs">
                    <div className="font-bold text-sm text-slate-900">UPI Payment, Guest Wi-Fi & Google Review Funnel</div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block font-semibold mb-1">Hotel UPI ID</label>
                            <input value={portalForm.data.upi_id} onChange={(e) => portalForm.setData('upi_id', e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">UPI Payee Name</label>
                            <input value={portalForm.data.upi_name} onChange={(e) => portalForm.setData('upi_name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Wi-Fi SSID</label>
                            <input value={portalForm.data.wifi_ssid} onChange={(e) => portalForm.setData('wifi_ssid', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Wi-Fi Password</label>
                            <input value={portalForm.data.wifi_password} onChange={(e) => portalForm.setData('wifi_password', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                    </div>
                    <div>
                        <label className="block font-semibold mb-1">Google Review URL (4–5 Star Funnel Redirect)</label>
                        <input value={portalForm.data.google_review_url} onChange={(e) => portalForm.setData('google_review_url', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                    </div>
                    <button type="submit" className="px-4 py-2 bg-slate-900 text-white font-semibold rounded">{t('save_changes')}</button>
                </form>
            )}
        </AppLayout>
    );
}
