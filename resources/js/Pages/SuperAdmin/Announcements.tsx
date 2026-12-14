import React from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import SuperAdminLayout from '@/Layouts/SuperAdminLayout';

export default function SuperAdminAnnouncements({ announcements }: { announcements: any[] }) {
    const form = useForm({ title: '', message: '', type: 'feature' });

    return (
        <SuperAdminLayout title="Platform Broadcast Announcements">
            <Head title="Platform Announcements" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post('/superadmin/announcements', { onSuccess: () => form.reset('title', 'message') });
                    }}
                    className="bg-white border border-slate-200 rounded p-4 space-y-3 h-fit"
                >
                    <div className="font-bold text-sm text-slate-900">Publish Global Banner</div>
                    <input placeholder="Announcement Title *" value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                    <select value={form.data.type} onChange={(e) => form.setData('type', e.target.value)} className="w-full px-2.5 py-1.5 border rounded">
                        <option value="feature">New Feature</option>
                        <option value="info">Information</option>
                        <option value="warning">Maintenance / Alert</option>
                    </select>
                    <textarea placeholder="Banner message shown to all Hotel Owners..." value={form.data.message} onChange={(e) => form.setData('message', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" rows={3} required />
                    <button type="submit" className="w-full py-2 bg-violet-600 text-white font-semibold rounded">Publish Announcement</button>
                </form>

                <div className="lg:col-span-2 space-y-3">
                    {announcements.map((a) => (
                        <div key={a.id} className="bg-white border border-slate-200 rounded p-4 flex items-start justify-between gap-3">
                            <div>
                                <div className="font-bold text-slate-900 text-sm">{a.title}</div>
                                <p className="text-slate-600 mt-1">{a.message}</p>
                            </div>
                            <button
                                onClick={() => router.post(`/superadmin/announcements/${a.id}/toggle`)}
                                className={`px-3 py-1 rounded font-semibold shrink-0 ${a.is_active ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'}`}
                            >
                                {a.is_active ? 'Active' : 'Archived'}
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </SuperAdminLayout>
    );
}
