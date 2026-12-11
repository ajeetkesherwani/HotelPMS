import React from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { UpiQrCode } from '@/Components/UpiQrCode';

export default function ReceptionBooking({ branch, categories }: any) {
    const { props } = usePage<{ flash?: { success?: string } }>();
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    const form = useForm({
        name: '',
        mobile: '',
        room_category_id: String(categories[0]?.id ?? ''),
        check_in_date: today,
        check_out_date: tomorrow,
        adults: 2,
        id_type: 'Aadhaar',
        id_number: '',
    });

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <Head title={`Self-Booking — ${branch.name}`} />
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-md shadow-sm overflow-hidden">
                <div className="bg-slate-900 text-white px-5 py-4">
                    <div className="text-[11px] uppercase tracking-wider text-amber-400 font-bold">{branch.city}</div>
                    <h1 className="text-base font-bold">{branch.name} — Walk-in Self-Booking</h1>
                </div>

                <div className="p-5 space-y-4 text-xs">
                    {props.flash?.success && (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded space-y-3">
                            <div className="font-semibold">{props.flash.success}</div>
                            {branch.upi_id && (
                                <div className="flex justify-center">
                                    <UpiQrCode upiId={branch.upi_id} upiName={branch.upi_name} note="Walk-in Advance" />
                                </div>
                            )}
                        </div>
                    )}

                    <form onSubmit={(e) => { e.preventDefault(); form.post(`/g/book/${branch.code}`); }} className="space-y-3">
                        <input placeholder="Your Full Name *" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} className="w-full px-3 py-2 border rounded" required />
                        <input placeholder="Mobile Number *" value={form.data.mobile} onChange={(e) => form.setData('mobile', e.target.value)} className="w-full px-3 py-2 border rounded" required />
                        <select value={form.data.room_category_id} onChange={(e) => form.setData('room_category_id', e.target.value)} className="w-full px-3 py-2 border rounded">
                            {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name} — ₹{c.base_rate}/night</option>)}
                        </select>
                        <div className="grid grid-cols-2 gap-2">
                            <input type="date" value={form.data.check_in_date} onChange={(e) => form.setData('check_in_date', e.target.value)} className="px-3 py-2 border rounded" required />
                            <input type="date" value={form.data.check_out_date} onChange={(e) => form.setData('check_out_date', e.target.value)} className="px-3 py-2 border rounded" required />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <select value={form.data.id_type} onChange={(e) => form.setData('id_type', e.target.value)} className="px-3 py-2 border rounded">
                                <option value="Aadhaar">Aadhaar</option>
                                <option value="Passport">Passport</option>
                                <option value="Driving License">Driving License</option>
                            </select>
                            <input placeholder="ID Number *" value={form.data.id_number} onChange={(e) => form.setData('id_number', e.target.value)} className="px-3 py-2 border rounded" required />
                        </div>
                        <button type="submit" className="w-full py-2.5 bg-slate-900 text-white font-semibold rounded">
                            Submit Booking Request
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
