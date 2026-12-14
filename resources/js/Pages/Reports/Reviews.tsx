import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { ExternalLink, Star } from 'lucide-react';

export default function ReviewsReport({ totalCheckouts, totalReviews, avgRating, googleRoutedCount, feedbacks }: any) {
    const [notes, setNotes] = useState<Record<number, string>>({});

    return (
        <AppLayout title="Reputation & Guest Reviews">
            <Head title="Reputation & Guest Reviews" />

            <div className="mb-4 flex items-center justify-between text-xs">
                <Link href="/reports" className="px-3 py-1.5 bg-white border border-slate-200 rounded font-semibold text-slate-700">
                    ← Back to Executive Reports
                </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Checkouts vs Reviews</div>
                    <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{totalReviews} / {totalCheckouts}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Average Internal Rating</div>
                    <div className="text-2xl font-bold font-mono text-amber-600 mt-1 flex items-center gap-1">
                        {avgRating} <Star className="w-5 h-5 fill-amber-500" />
                    </div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Redirected to Google Maps</div>
                    <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">{googleRoutedCount}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-4">
                    <div className="text-xs text-slate-500">Private Recovery Pending</div>
                    <div className="text-2xl font-bold font-mono text-rose-600 mt-1">
                        {feedbacks.filter((f: any) => f.rating <= 3 && f.resolution_status !== 'RESOLVED').length}
                    </div>
                </div>
            </div>

            <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-700">
                    Private Recovery Queue &amp; Guest Feedback Log
                </div>
                <table className="w-full text-xs text-left">
                    <thead className="border-b border-slate-200 uppercase text-[11px] text-slate-500">
                        <tr>
                            <th className="px-4 py-2.5">Guest &amp; Room</th>
                            <th className="px-4 py-2.5">Rating</th>
                            <th className="px-4 py-2.5">Issues &amp; Comment</th>
                            <th className="px-4 py-2.5">Routing</th>
                            <th className="px-4 py-2.5">Status / Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {feedbacks.map((f: any) => (
                            <tr key={f.id}>
                                <td className="px-4 py-2.5">
                                    <div className="font-semibold text-slate-900">{f.guest_name}</div>
                                    <div className="text-slate-500">Room {f.room_number || '—'}</div>
                                </td>
                                <td className="px-4 py-2.5 font-bold text-amber-600">
                                    <span className="inline-flex items-center gap-1">{f.rating} <Star className="w-3.5 h-3.5 fill-amber-500" /></span>
                                </td>
                                <td className="px-4 py-2.5 space-y-1 max-w-md">
                                    {Array.isArray(f.issue_tags) && f.issue_tags.length > 0 && (
                                        <div className="flex flex-wrap gap-1">
                                            {f.issue_tags.map((tag: string) => (
                                                <span key={tag} className="px-1.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded text-[10px] font-semibold">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    <div className="text-slate-700">{f.comment || '—'}</div>
                                    {f.manager_note && <div className="text-[11px] text-emerald-700 font-semibold">Manager Note: {f.manager_note}</div>}
                                </td>
                                <td className="px-4 py-2.5">
                                    {f.redirected_to_google ? (
                                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                            <ExternalLink className="w-3 h-3" /> Google Maps
                                        </span>
                                    ) : (
                                        <span className="text-slate-500">Private</span>
                                    )}
                                </td>
                                <td className="px-4 py-2.5">
                                    {f.resolution_status === 'RESOLVED' ? (
                                        <StatusBadge status="approved" label="RESOLVED" />
                                    ) : (
                                        <div className="flex items-center gap-1.5">
                                            <input
                                                placeholder="Resolution note..."
                                                value={notes[f.id] ?? ''}
                                                onChange={(e) => setNotes({ ...notes, [f.id]: e.target.value })}
                                                className="px-2 py-1 border rounded text-xs w-36"
                                            />
                                            <button
                                                onClick={() => router.post(`/reports/reviews/${f.id}/resolve`, { manager_note: notes[f.id] ?? '' })}
                                                className="px-2.5 py-1 bg-slate-900 text-white font-semibold rounded"
                                            >
                                                Resolve
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AppLayout>
    );
}
