import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useTranslation } from '@/i18n/translations';

export default function RatesInventoryIndex({ categories, overrides, rules, calendarDays, currentOccupancyPct }: any) {
    const { t } = useTranslation();
    const [tab, setTab] = useState<'calendar' | 'inventory' | 'ota'>('calendar');

    const catForm = useForm({ name: '', code: '', base_rate: 3000, weekend_rate: 3600, extra_bed_charge: 500, max_occupancy: 3 });
    const bulkRoomForm = useForm({ room_category_id: String(categories[0]?.id ?? ''), floor: 1, start_number: 106, end_number: 110 });
    const overrideForm = useForm({ room_category_id: String(categories[0]?.id ?? ''), name: '', start_date: '', end_date: '', rate: 5000 });
    const ruleForm = useForm({ name: 'Peak Demand Surge', min_occupancy_percent: 80, adjustment_percent: 15 });

    return (
        <AppLayout title={t('rates_inventory')}>
            <Head title={t('rates_inventory')} />

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded">
                    <button onClick={() => setTab('calendar')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'calendar' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                        Rate Calendar & Yield Rules
                    </button>
                    <button onClick={() => setTab('inventory')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'inventory' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                        Categories & Bulk Rooms
                    </button>
                    <button onClick={() => setTab('ota')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'ota' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                        OTA iCal Sync
                    </button>
                </div>
                <div className="text-xs px-3 py-1.5 bg-white border border-slate-200 rounded font-semibold">
                    Live Occupancy: <span className="text-amber-700">{currentOccupancyPct}%</span>
                </div>
            </div>

            {tab === 'calendar' && (
                <div className="space-y-4">
                    {/* 14-Day Interactive Rate Calendar */}
                    <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200">
                                <tr>
                                    <th className="px-4 py-2.5 font-bold text-slate-700">Room Category</th>
                                    {calendarDays.map((d: any) => (
                                        <th key={d.date} className={`px-3 py-2 text-center border-l border-slate-100 ${d.is_weekend ? 'bg-amber-50' : ''}`}>
                                            <div className="font-bold text-slate-800">{d.display}</div>
                                            <div className="text-[10px] text-slate-500">{d.day}</div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {categories.map((cat: any) => (
                                    <tr key={cat.id}>
                                        <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                                            {cat.name}
                                            <div className="text-[11px] font-normal text-slate-500">Base ₹{cat.base_rate} / Wkd ₹{cat.weekend_rate}</div>
                                        </td>
                                        {calendarDays.map((d: any) => {
                                            const info = d.rates[cat.id];
                                            return (
                                                <td key={d.date} className={`px-2 py-2.5 text-center border-l border-slate-100 ${d.is_weekend ? 'bg-amber-50/40' : ''}`}>
                                                    <div className="font-bold font-mono text-slate-900">₹{info?.rate}</div>
                                                    <div className="text-[10px] text-slate-500 truncate max-w-[75px]">{info?.label}</div>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <form onSubmit={(e) => { e.preventDefault(); overrideForm.post('/rates-inventory/overrides'); }} className="bg-white border border-slate-200 rounded p-4 space-y-3 text-xs">
                            <div className="font-bold text-slate-900">Set Festival / Wedding / Seasonal Rate Override</div>
                            <div className="grid grid-cols-2 gap-2">
                                <select value={overrideForm.data.room_category_id} onChange={(e) => overrideForm.setData('room_category_id', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                    {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                                <input placeholder="Event Name (e.g. Diwali)" value={overrideForm.data.name} onChange={(e) => overrideForm.setData('name', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input type="date" value={overrideForm.data.start_date} onChange={(e) => overrideForm.setData('start_date', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input type="date" value={overrideForm.data.end_date} onChange={(e) => overrideForm.setData('end_date', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input type="number" placeholder="Override Rate ₹" value={overrideForm.data.rate} onChange={(e) => overrideForm.setData('rate', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                                <button type="submit" className="bg-slate-900 text-white font-semibold rounded px-3 py-1.5">Save Override</button>
                            </div>
                        </form>

                        <form onSubmit={(e) => { e.preventDefault(); ruleForm.post('/rates-inventory/rules'); }} className="bg-white border border-slate-200 rounded p-4 space-y-3 text-xs">
                            <div className="font-bold text-slate-900">Smart Yield Pricing Rules ({rules.length} active)</div>
                            <div className="grid grid-cols-3 gap-2">
                                <input placeholder="Rule Name" value={ruleForm.data.name} onChange={(e) => ruleForm.setData('name', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input type="number" placeholder="Min Occ %" value={ruleForm.data.min_occupancy_percent} onChange={(e) => ruleForm.setData('min_occupancy_percent', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                                <input type="number" placeholder="Rate +%" value={ruleForm.data.adjustment_percent} onChange={(e) => ruleForm.setData('adjustment_percent', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                            </div>
                            <button type="submit" className="px-4 py-1.5 bg-slate-900 text-white font-semibold rounded">Add Yield Rule</button>
                        </form>
                    </div>
                </div>
            )}

            {tab === 'inventory' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <form onSubmit={(e) => { e.preventDefault(); catForm.post('/rates-inventory/categories'); }} className="bg-white border border-slate-200 rounded p-4 space-y-3">
                        <div className="font-bold text-slate-900">Create Room Category</div>
                        <div className="grid grid-cols-2 gap-2">
                            <input placeholder="Category Name" value={catForm.data.name} onChange={(e) => catForm.setData('name', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                            <input placeholder="Code (e.g. EXEC)" value={catForm.data.code} onChange={(e) => catForm.setData('code', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                            <input type="number" placeholder="Base Rate ₹" value={catForm.data.base_rate} onChange={(e) => catForm.setData('base_rate', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                            <input type="number" placeholder="Weekend Rate ₹" value={catForm.data.weekend_rate} onChange={(e) => catForm.setData('weekend_rate', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                        </div>
                        <button type="submit" className="px-4 py-1.5 bg-slate-900 text-white font-semibold rounded">Save Category</button>
                    </form>

                    <form onSubmit={(e) => { e.preventDefault(); bulkRoomForm.post('/rates-inventory/rooms/bulk'); }} className="bg-white border border-slate-200 rounded p-4 space-y-3">
                        <div className="font-bold text-slate-900">Bulk Room Generator (Range)</div>
                        <div className="grid grid-cols-2 gap-2">
                            <select value={bulkRoomForm.data.room_category_id} onChange={(e) => bulkRoomForm.setData('room_category_id', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                            <input type="number" placeholder="Floor" value={bulkRoomForm.data.floor} onChange={(e) => bulkRoomForm.setData('floor', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                            <input type="number" placeholder="Start Room #" value={bulkRoomForm.data.start_number} onChange={(e) => bulkRoomForm.setData('start_number', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                            <input type="number" placeholder="End Room #" value={bulkRoomForm.data.end_number} onChange={(e) => bulkRoomForm.setData('end_number', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                        </div>
                        <button type="submit" className="px-4 py-1.5 bg-slate-900 text-white font-semibold rounded">Generate Rooms</button>
                    </form>
                </div>
            )}

            {tab === 'ota' && (
                <div className="bg-white border border-slate-200 rounded p-4 space-y-4 text-xs">
                    <div className="font-bold text-slate-900">OTA iCal Channel Sync (Airbnb, Booking.com, Agoda)</div>
                    {categories.map((c: any) => (
                        <div key={c.id} className="p-3 border border-slate-200 rounded space-y-2">
                            <div className="font-bold">{c.name} ({c.rooms_count} rooms)</div>
                            <div className="text-slate-600">
                                Export iCal URL: <code className="bg-slate-100 px-2 py-0.5 rounded select-all">{window.location.origin}/ical/{c.ical_export_token}.ics</code>
                            </div>
                            <div className="flex gap-2">
                                <input
                                    defaultValue={c.ical_import_url ?? ''}
                                    placeholder="Paste Airbnb / Booking.com iCal import URL..."
                                    id={`ical-${c.id}`}
                                    className="flex-1 px-2.5 py-1.5 border rounded"
                                />
                                <button
                                    onClick={() => {
                                        const val = (document.getElementById(`ical-${c.id}`) as HTMLInputElement).value;
                                        router.post(`/rates-inventory/categories/${c.id}/ical`, { ical_import_url: val });
                                    }}
                                    className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded"
                                >
                                    Save Sync
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </AppLayout>
    );
}
