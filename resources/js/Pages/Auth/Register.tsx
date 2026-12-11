import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { BedDouble } from 'lucide-react';

export default function Register() {
    const { data, setData, post, processing, errors } = useForm({
        owner_name: '',
        email: '',
        mobile: '',
        password: '',
        hotel_name: '',
        description: '',
        hotel_email: '',
        address: '',
        city: '',
        state: '',
        reception_phone: '',
        gstin: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <Head title="Hotel Onboarding" />
            <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-md shadow-xl overflow-hidden">
                <div className="bg-slate-950 px-6 py-4 text-white flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                            <BedDouble className="w-5 h-5" />
                        </div>
                        <div>
                            <h1 className="text-sm font-bold">Owner Sign-up & Hotel Onboarding Wizard</h1>
                            <p className="text-[11px] text-slate-400">Get your GST-compliant Indian Hotel PMS live in 60 seconds</p>
                        </div>
                    </div>
                    <Link href="/login" className="text-xs text-amber-400 hover:underline">
                        Already registered? Sign In
                    </Link>
                </div>

                <form onSubmit={submit} className="p-6 space-y-5">
                    <div>
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                            Step 1: Owner Account Details
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Full Name *</label>
                                <input
                                    type="text"
                                    value={data.owner_name}
                                    onChange={(e) => setData('owner_name', e.target.value)}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                                <input
                                    type="text"
                                    value={data.mobile}
                                    onChange={(e) => setData('mobile', e.target.value)}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Login Email *</label>
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                                    required
                                />
                                {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                                <input
                                    type="password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-slate-200 pt-4">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                            Step 2: Property & GST Details
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Hotel Name *</label>
                                <input
                                    type="text"
                                    value={data.hotel_name}
                                    onChange={(e) => setData('hotel_name', e.target.value)}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Reception Phone *</label>
                                <input
                                    type="text"
                                    value={data.reception_phone}
                                    onChange={(e) => setData('reception_phone', e.target.value)}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                                    required
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Address *</label>
                                <input
                                    type="text"
                                    value={data.address}
                                    onChange={(e) => setData('address', e.target.value)}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                                <input
                                    type="text"
                                    value={data.city}
                                    onChange={(e) => setData('city', e.target.value)}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN (Optional)</label>
                                <input
                                    type="text"
                                    placeholder="e.g. 08AABCR1234F1Z5"
                                    value={data.gstin}
                                    onChange={(e) => setData('gstin', e.target.value)}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded font-mono uppercase"
                                />
                            </div>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded"
                    >
                        {processing ? 'Creating Property...' : 'Complete Onboarding & Launch PMS'}
                    </button>
                </form>
            </div>
        </div>
    );
}
