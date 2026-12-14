import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useTranslation } from '@/i18n/translations';
import { Clock, Download, Printer, Star } from 'lucide-react';

export default function ReportsIndex({
    occupancyPct,
    totalRooms,
    occupiedRooms,
    revenueBreakdown,
    paymentModes,
    sourceSplit,
    bookings,
    feedbacks,
    staffSlaAnalytics,
    slaFilters,
}: any) {
    const { t } = useTranslation();

    const updateSlaFilter = (patch: { range?: string; category?: string }) => {
        router.get('/reports', { ...slaFilters, ...patch }, { preserveState: true, preserveScroll: true });
    };

    return (
        <AppLayout title={t('reports')}>
            <Head title={t('reports')} />

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 no-print">
                <div className="text-xs text-slate-600">Executive Analytics, GSTR-1 Filing, Police Register & Foreigner Form C</div>
                <div className="flex flex-wrap gap-2">
                    <Link href="/dashboard/reports/reviews" className="px-3 py-1.5 bg-amber-500 text-slate-950 text-xs font-bold rounded flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5" /> Reputation &amp; Reviews
                    </Link>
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

            {/* Staff Service & SLA Performance Analytics */}
            {staffSlaAnalytics && (
                <div className="bg-white border border-slate-200 rounded p-4 mb-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                                <Clock className="w-4 h-4 text-amber-600" /> Staff Service &amp; SLA Turnaround Time (TAT) Analytics
                            </h2>
                            <p className="text-xs text-slate-500">Response speed, completion time, and on-time SLA compliance per staff member</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                            <select
                                value={slaFilters?.range ?? 'this_month'}
                                onChange={(e) => updateSlaFilter({ range: e.target.value })}
                                className="px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                            >
                                <option value="today">Today</option>
                                <option value="last_7_days">Last 7 Days</option>
                                <option value="this_month">This Month</option>
                            </select>
                            <select
                                value={slaFilters?.category ?? 'all'}
                                onChange={(e) => updateSlaFilter({ category: e.target.value })}
                                className="px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                            >
                                <option value="all">All Categories</option>
                                <option value="food">Food Delivery</option>
                                <option value="amenity">Amenities</option>
                                <option value="housekeeping">Room Cleaning</option>
                                <option value="maintenance">Maintenance</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="p-3 border border-slate-200 rounded bg-slate-50">
                            <div className="text-[11px] text-slate-500">Avg. Response Time</div>
                            <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">{staffSlaAnalytics.kpis.avg_response_mins} min</div>
                        </div>
                        <div className="p-3 border border-slate-200 rounded bg-slate-50">
                            <div className="text-[11px] text-slate-500">Avg. Completion Time</div>
                            <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">{staffSlaAnalytics.kpis.avg_completion_mins} min</div>
                        </div>
                        <div className="p-3 border border-slate-200 rounded bg-slate-50">
                            <div className="text-[11px] text-slate-500">Overall SLA On-Time %</div>
                            <div className="text-xl font-bold font-mono text-emerald-700 mt-0.5">{staffSlaAnalytics.kpis.on_time_sla_pct}%</div>
                        </div>
                        <div className="p-3 border border-slate-200 rounded bg-slate-50">
                            <div className="text-[11px] text-slate-500">Active / Overdue Tasks</div>
                            <div className="text-xl font-bold font-mono mt-0.5">
                                <span className="text-slate-900">{staffSlaAnalytics.kpis.active_count}</span>
                                {' / '}
                                <span className={staffSlaAnalytics.kpis.overdue_count > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                                    {staffSlaAnalytics.kpis.overdue_count} overdue
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                                <tr>
                                    <th className="px-3 py-2">Staff Name &amp; Role</th>
                                    <th className="px-3 py-2 text-right">Assigned</th>
                                    <th className="px-3 py-2 text-right">Completed</th>
                                    <th className="px-3 py-2 text-right">Avg. TAT (mins)</th>
                                    <th className="px-3 py-2 text-right">Fastest / Slowest</th>
                                    <th className="px-3 py-2 text-right">Escalated (&gt;15m)</th>
                                    <th className="px-3 py-2">On-Time SLA %</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {staffSlaAnalytics.leaderboard.length === 0 ? (
                                    <tr><td colSpan={7} className="px-4 py-6 text-center text-slate-400">No assigned staff tasks in this period.</td></tr>
                                ) : staffSlaAnalytics.leaderboard.map((row: any) => (
                                    <tr key={row.staff_id}>
                                        <td className="px-3 py-2">
                                            <div className="font-semibold text-slate-900">{row.staff_name}</div>
                                            <div className="text-[10px] uppercase text-slate-500">{row.staff_role.replace('_', ' ')}</div>
                                        </td>
                                        <td className="px-3 py-2 text-right font-mono">{row.assigned_count}</td>
                                        <td className="px-3 py-2 text-right font-mono font-bold">{row.completed_count}</td>
                                        <td className="px-3 py-2 text-right font-mono">{row.avg_completion_mins}m</td>
                                        <td className="px-3 py-2 text-right font-mono">{row.fastest_mins}m / {row.slowest_mins}m</td>
                                        <td className={`px-3 py-2 text-right font-mono font-bold ${row.escalated_count > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                                            {row.escalated_count ?? 0}
                                        </td>
                                        <td className="px-3 py-2">
                                            <div className="flex items-center gap-2">
                                                <div className="w-24 h-2 bg-slate-200 rounded overflow-hidden">
                                                    <div
                                                        className={`h-full ${row.on_time_pct >= 85 ? 'bg-emerald-600' : row.on_time_pct >= 65 ? 'bg-amber-500' : 'bg-rose-600'}`}
                                                        style={{ width: `${row.on_time_pct}%` }}
                                                    />
                                                </div>
                                                <span className="font-mono font-bold">{row.on_time_pct}%</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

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
