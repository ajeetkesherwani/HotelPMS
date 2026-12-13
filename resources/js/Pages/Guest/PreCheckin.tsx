import React from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';

export default function PreCheckin({ booking, branch }: any) {
    const { props } = usePage<{ flash?: { success?: string } }>();
    const form = useForm({
        id_type: booking.guest?.id_type ?? 'Aadhaar',
        id_number: booking.guest?.id_number ?? '',
        city: booking.guest?.city ?? '',
        expected_arrival_time: booking.expected_arrival_time ?? '14:00',
        welcome_meal_request: booking.welcome_meal_request ?? '',
        id_photo: null as File | null,
        accompanying_guests: booking.accompanying_guests ?? [],
    });

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <Head title={`Online Pre-Check-in — ${branch.name}`} />
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-md shadow-sm overflow-hidden">
                <div className="bg-slate-900 text-white px-5 py-4">
                    <div className="text-[11px] uppercase tracking-wider text-amber-400 font-bold">{branch.name}</div>
                    <h1 className="text-base font-bold">Express Online Pre-Check-in</h1>
                    <p className="text-xs text-slate-300 mt-0.5">Booking {booking.booking_number} · {booking.guest?.name}</p>
                </div>

                <div className="p-5 space-y-4 text-xs">
                    {props.flash?.success && (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded font-semibold">
                            {props.flash.success}
                        </div>
                    )}

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            form.post(`/g/pre-checkin/${booking.pre_checkin_token}`, { forceFormData: true });
                        }}
                        className="space-y-3"
                    >
                        <div>
                            <label className="block font-semibold mb-1">Government ID Type</label>
                            <select value={form.data.id_type} onChange={(e) => form.setData('id_type', e.target.value)} className="w-full px-3 py-2 border rounded">
                                <option value="Aadhaar">Aadhaar Card</option>
                                <option value="Passport">Passport</option>
                                <option value="Driving License">Driving License</option>
                                <option value="Voter ID">Voter ID</option>
                            </select>
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">ID Number *</label>
                            <input value={form.data.id_number} onChange={(e) => form.setData('id_number', e.target.value)} className="w-full px-3 py-2 border rounded" required />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">City</label>
                            <input value={form.data.city} onChange={(e) => form.setData('city', e.target.value)} className="w-full px-3 py-2 border rounded" />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label className="block font-semibold mb-1">Expected Arrival Time (ETA)</label>
                                <input
                                    type="time"
                                    value={form.data.expected_arrival_time}
                                    onChange={(e) => form.setData('expected_arrival_time', e.target.value)}
                                    className="w-full px-3 py-2 border rounded"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Pre-Arrival Tea / Meal</label>
                                <select
                                    value={form.data.welcome_meal_request}
                                    onChange={(e) => form.setData('welcome_meal_request', e.target.value)}
                                    className="w-full px-3 py-2 border rounded bg-white"
                                >
                                    <option value="">None</option>
                                    <option value="Masala Chai & Biscuits">Masala Chai & Biscuits</option>
                                    <option value="Fresh Filter Coffee">Fresh Filter Coffee</option>
                                    <option value="Welcome Thali / Lunch">Welcome Thali / Lunch</option>
                                    <option value="Hot Dinner on Arrival">Hot Dinner on Arrival</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Upload ID Photo (Front)</label>
                            <input type="file" accept="image/*" onChange={(e) => form.setData('id_photo', e.target.files?.[0] ?? null)} />
                        </div>
                        <button type="submit" className="w-full py-2.5 bg-slate-900 text-white font-semibold rounded">
                            Complete Pre-Check-in
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
