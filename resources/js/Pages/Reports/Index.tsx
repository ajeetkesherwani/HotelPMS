import React from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useTranslation } from '@/i18n/translations';
import { Download, Printer, Star } from 'lucide-react';

export default function ReportsIndex({ occupancyPct, totalRooms, occupiedRooms, revenueBreakdown, paymentModes, sourceSplit, bookings, feedbacks }: any) {
    const { t } = useTranslation();

    return (
        <AppLayout title={t('reports')}>
            <Head title={t('reports')} />

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 no-print">
                <div className="text-xs text-slate-600">Executive Analytics, GSTR-1 Filing, Police Register & Foreigner Form C</div>
                <div className="flex flex-wrap gap-2">
                    <a href="/reports/gstr1" className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded flex items-center gap-1.5">
                        <Download className="w-3.5 h-3.5" /> {t('gst_export')}
                    </a>
                    <a href="/reports/form-c" className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded flex items-center gap-1.5">
                        <Download className="w-3.5 h-3.5" /> Export Form C (CSV)
                    </a>
                    <button onClick={() => window.print()} className="px-3 py-1.5 border border-slate-300 bg-white text-slate-700 text-xs font-semibold rounded flex items-center gap-1.5">
                        <Printer className="w-3.5 h-3.5" /> Print Register
                    </button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Occupancy Rate</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{occupancyPct}%</div>
                    <div className="text-[11px] text-slate-500">{occupiedRooms} / {totalRooms} rooms occupied</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Room Revenue</div>
                    <div className="text-2xl font-bold text-slate-900 font-mono mt-1">₹{revenueBreakdown.room.toLocaleString('en-IN')}</div>
                    <div className="text-[11px] text-slate-500">F&B: ₹{revenueBreakdown.fb.toLocaleString('en-IN')}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Total GST Collected</div>
                    <div className="text-2xl font-bold text-emerald-700 font-mono mt-1">₹{revenueBreakdown.total_gst.toLocaleString('en-IN')}</div>
                    <div className="text-[11px] text-slate-500">Extra Charges: ₹{revenueBreakdown.extra.toLocaleString('en-IN')}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Payment Mode Split</div>
                    <div className="text-xs font-mono mt-1.5 space-y-0.5">
                        <div>UPI: ₹{paymentModes.upi.toLocaleString('en-IN')}</div>
                        <div>Cash: ₹{paymentModes.cash.toLocaleString('en-IN')} · Card: ₹{paymentModes.card.toLocaleString('en-IN')}</div>
                    </div>
                </div>
            </div>

            {/* Booking Sources & Internal Feedback Funnel */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                <div className="bg-white border border-slate-200 rounded p-4 text-xs">
                    <div className="font-bold text-slate-900 mb-3">Booking Source Analytics</div>
                    <div className="space-y-2">
                        {Object.entries(sourceSplit).map(([src, count]: any) => (
                            <div key={src} className="flex items-center justify-between py-1 border-b border-slate-100">
                                <span className="uppercase font-semibold text-slate-700">{src.replace('_', ' ')}</span>
                                <span className="font-mono font-bold">{count} bookings</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded p-4 text-xs">
                    <div className="font-bold text-slate-900 mb-3">Private Service-Recovery Feedback (1–3 Stars) & Logs</div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {feedbacks.map((f: any) => (
                            <div key={f.id} className="p-2.5 border border-slate-100 rounded bg-slate-50">
                                <div className="flex items-center justify-between">
                                    <span className="font-semibold text-slate-900">{f.guest_name}</span>
                                    <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                                        {f.rating} <Star className="w-3 h-3 fill-amber-500" />
                                    </span>
                                </div>
                                <div className="text-slate-600 mt-1">{f.comment}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Police Guest Register */}
            <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-700">
                    {t('guest_register')}
                </div>
                <table className="w-full text-xs text-left">
                    <thead className="border-b border-slate-200 uppercase text-[11px] text-slate-500">
                        <tr>
                            <th className="px-4 py-2">Booking #</th>
                            <th className="px-4 py-2">Guest Name & Mobile</th>
                            <th className="px-4 py-2">Nationality</th>
                            <th className="px-4 py-2">ID / Passport</th>
                            <th className="px-4 py-2">Room</th>
                            <th className="px-4 py-2">Dates</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {bookings.map((b: any) => (
                            <tr key={b.id}>
                                <td className="px-4 py-2 font-mono">{b.booking_number}</td>
                                <td className="px-4 py-2 font-semibold">{b.guest?.name} ({b.guest?.mobile})</td>
                                <td className="px-4 py-2">
                                    {b.guest?.nationality} {b.guest?.is_foreigner && <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded">FORM C</span>}
                                </td>
                                <td className="px-4 py-2 font-mono">
                                    {b.guest?.is_foreigner ? `PP: ${b.guest?.passport_number} / Visa: ${b.guest?.visa_number}` : `${b.guest?.id_type ?? 'ID'}: ${b.guest?.id_number ?? '—'}`}
                                </td>
                                <td className="px-4 py-2">{b.booking_rooms?.map((br: any) => br.room?.room_number).join(', ')}</td>
                                <td className="px-4 py-2 font-mono">{b.check_in_date} → {b.check_out_date}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AppLayout>
    );
}
