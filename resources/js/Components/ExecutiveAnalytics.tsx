import React, { useState } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    CartesianGrid,
    Cell,
    ComposedChart,
    Legend,
    Line,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

interface TrendPoint {
    date: string;
    label: string;
    roomRevenue: number;
    fbExtraRevenue: number;
    totalRevenue: number;
    occupancyPct: number;
}

export interface ExecutiveAnalyticsProps {
    kpi: {
        todayRevenue: number;
        todayRevenueTrend: { label: string; value: number }[];
        occupancyPct: number;
        occupancyTrend: { label: string; value: number }[];
        revPar: number;
        revParTrend: { label: string; value: number }[];
        pendingApprovals: number;
        pendingApprovalsTrend: { label: string; value: number }[];
    };
    trend7d: TrendPoint[];
    trend30d: TrendPoint[];
    channelBreakdown: { name: string; value: number; color: string }[];
    paymentDistribution: {
        upi: number;
        cash: number;
        card: number;
        pending: number;
    };
}

function KpiSparkCard({
    title,
    value,
    subtitle,
    data,
    color,
}: {
    title: string;
    value: string;
    subtitle: string;
    data: { label: string; value: number }[];
    color: string;
}) {
    const gradId = `grad-${title.replace(/[^a-zA-Z0-9]/g, '')}`;
    return (
        <div className="bg-white border border-slate-200 rounded p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{title}</div>
                <div className="text-xl font-bold text-slate-900 font-mono mt-1">{value}</div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">{subtitle}</div>
            </div>
            <div className="w-24 h-12 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data}>
                        <defs>
                            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={color} stopOpacity={0.35} />
                                <stop offset="95%" stopColor={color} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill={`url(#${gradId})`} isAnimationActive={false} />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

export function ExecutiveAnalytics({ data }: { data: ExecutiveAnalyticsProps }) {
    const [range, setRange] = useState<'7d' | '30d'>('7d');
    const trendData = range === '7d' ? data.trend7d : data.trend30d;

    const totalPay =
        data.paymentDistribution.upi +
        data.paymentDistribution.cash +
        data.paymentDistribution.card +
        data.paymentDistribution.pending;

    const paySegments = [
        { label: 'UPI', amount: data.paymentDistribution.upi, color: 'bg-sky-600' },
        { label: 'Cash', amount: data.paymentDistribution.cash, color: 'bg-emerald-600' },
        { label: 'Card / Bank', amount: data.paymentDistribution.card, color: 'bg-slate-800' },
        { label: 'Pending Balance', amount: data.paymentDistribution.pending, color: 'bg-rose-500' },
    ];

    const totalChannels = data.channelBreakdown.reduce((s, c) => s + c.value, 0);

    return (
        <div className="mb-5 space-y-3">
            <div className="flex items-center justify-between">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Executive Overview (Owner Analytics)
                </div>
            </div>

            {/* KPI Sparkline Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <KpiSparkCard
                    title="Today's Revenue"
                    value={`₹${data.kpi.todayRevenue.toLocaleString('en-IN')}`}
                    subtitle="Room + F&B + Extras"
                    data={data.kpi.todayRevenueTrend}
                    color="#0f172a"
                />
                <KpiSparkCard
                    title="Current Occupancy"
                    value={`${data.kpi.occupancyPct}%`}
                    subtitle="Live room utilization"
                    data={data.kpi.occupancyTrend}
                    color="#10b981"
                />
                <KpiSparkCard
                    title="RevPAR"
                    value={`₹${data.kpi.revPar.toLocaleString('en-IN')}`}
                    subtitle="Rev. per available room"
                    data={data.kpi.revParTrend}
                    color="#f59e0b"
                />
                <KpiSparkCard
                    title="Pending Approvals"
                    value={String(data.kpi.pendingApprovals)}
                    subtitle="Discounts & owner sign-offs"
                    data={data.kpi.pendingApprovalsTrend}
                    color="#e11d48"
                />
            </div>

            {/* Main Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                {/* Revenue & Occupancy Trend (Combined Bar + Line) */}
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded p-4">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <div className="text-xs font-bold text-slate-900">Revenue & Occupancy Trend</div>
                            <div className="text-[11px] text-slate-500">Daily Room vs. F&B/Extra Revenue alongside Occupancy %</div>
                        </div>
                        <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200 text-[11px] font-semibold">
                            <button
                                onClick={() => setRange('7d')}
                                className={`px-2.5 py-1 rounded ${range === '7d' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                            >
                                7 Days
                            </button>
                            <button
                                onClick={() => setRange('30d')}
                                className={`px-2.5 py-1 rounded ${range === '30d' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                            >
                                30 Days
                            </button>
                        </div>
                    </div>
                    <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={trendData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} />
                                <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#64748b' }} />
                                <YAxis yAxisId="right" orientation="right" domain={[0, 100]} unit="%" tick={{ fontSize: 10, fill: '#64748b' }} />
                                <Tooltip
                                    contentStyle={{ fontSize: '11px', borderRadius: '6px', border: '1px solid #e2e8f0' }}
                                    formatter={(val: any, name: any) =>
                                        name === 'Occupancy %' ? [`${val}%`, name] : [`₹${Number(val).toLocaleString('en-IN')}`, name]
                                    }
                                />
                                <Legend wrapperStyle={{ fontSize: '11px' }} />
                                <Bar yAxisId="left" dataKey="roomRevenue" name="Room Revenue" stackId="rev" fill="#0f172a" radius={[0, 0, 0, 0]} />
                                <Bar yAxisId="left" dataKey="fbExtraRevenue" name="F&B & Extra" stackId="rev" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                                <Line yAxisId="right" type="monotone" dataKey="occupancyPct" name="Occupancy %" stroke="#10b981" strokeWidth={2} dot={false} />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Booking Channel Breakdown (Donut Chart) */}
                <div className="bg-white border border-slate-200 rounded p-4 flex flex-col justify-between">
                    <div>
                        <div className="text-xs font-bold text-slate-900">Booking Channel Breakdown</div>
                        <div className="text-[11px] text-slate-500">Total {totalChannels} bookings across channels</div>
                    </div>
                    <div className="h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data.channelBreakdown}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={42}
                                    outerRadius={68}
                                    paddingAngle={2}
                                >
                                    {data.channelBreakdown.map((entry, idx) => (
                                        <Cell key={idx} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '6px' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        {data.channelBreakdown.map((c) => (
                            <div key={c.name} className="flex items-center justify-between bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                <span className="flex items-center gap-1.5 truncate text-slate-700">
                                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                                    <span className="truncate">{c.name}</span>
                                </span>
                                <span className="font-mono font-bold text-slate-900">{c.value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Payment Mode Distribution (Horizontal Stacked Progress Bar) */}
            <div className="bg-white border border-slate-200 rounded p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">Payment Mode Distribution</span>
                    <span className="font-mono text-[11px] text-slate-500">
                        Total Volume: ₹{totalPay.toLocaleString('en-IN')}
                    </span>
                </div>
                <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex">
                    {paySegments.map((seg) => {
                        const pct = totalPay > 0 ? (seg.amount / totalPay) * 100 : 0;
                        if (pct <= 0) return null;
                        return (
                            <div
                                key={seg.label}
                                style={{ width: `${pct}%` }}
                                className={`${seg.color} h-full transition-all`}
                                title={`${seg.label}: ₹${seg.amount.toLocaleString('en-IN')} (${pct.toFixed(1)}%)`}
                            />
                        );
                    })}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    {paySegments.map((seg) => {
                        const pct = totalPay > 0 ? Math.round((seg.amount / totalPay) * 100) : 0;
                        return (
                            <div key={seg.label} className="flex items-center justify-between bg-slate-50 px-2.5 py-1.5 rounded border border-slate-100">
                                <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                                    <span className={`w-2.5 h-2.5 rounded-sm ${seg.color}`} />
                                    {seg.label}
                                </span>
                                <span className="font-mono font-bold text-slate-900">
                                    ₹{seg.amount.toLocaleString('en-IN')} <span className="text-slate-400">({pct}%)</span>
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
