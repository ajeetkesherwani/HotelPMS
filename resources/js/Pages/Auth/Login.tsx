import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { BedDouble, Lock, Mail } from 'lucide-react';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: 'owner@rajwadahotels.in',
        password: 'password',
        remember: true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    const quickLogin = (email: string) => {
        setData({ email, password: 'password', remember: true });
    };

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <Head title="Sign In" />
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-md shadow-xl overflow-hidden">
                <div className="bg-slate-950 px-6 py-5 text-white flex items-center gap-3">
                    <div className="w-9 h-9 rounded bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                        <BedDouble className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-base font-bold tracking-tight">AtithiPMS</h1>
                        <p className="text-xs text-slate-400">Multi-Tenant Indian Hotel PMS & QR Platform</p>
                    </div>
                </div>

                <form onSubmit={submit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                        <div className="relative">
                            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                            <input
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                                required
                            />
                        </div>
                        {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                        <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                            <input
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded transition-colors disabled:opacity-50"
                    >
                        {processing ? 'Signing in...' : 'Sign In to PMS'}
                    </button>

                    <div className="pt-3 border-t border-slate-200">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                            Demo Role Quick-Fill (Password: password)
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <button
                                type="button"
                                onClick={() => quickLogin('owner@rajwadahotels.in')}
                                className="px-2 py-1.5 text-xs font-medium bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded"
                            >
                                Owner
                            </button>
                            <button
                                type="button"
                                onClick={() => quickLogin('desk@rajwadahotels.in')}
                                className="px-2 py-1.5 text-xs font-medium bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 rounded"
                            >
                                Front Desk
                            </button>
                            <button
                                type="button"
                                onClick={() => quickLogin('hk@rajwadahotels.in')}
                                className="px-2 py-1.5 text-xs font-medium bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded"
                            >
                                Housekeeping
                            </button>
                            <button
                                type="button"
                                onClick={() => quickLogin('superadmin@inroomer.in')}
                                className="px-2 py-1.5 text-xs font-medium bg-violet-50 hover:bg-violet-100 text-violet-900 border border-violet-200 rounded"
                            >
                                Super Admin
                            </button>
                        </div>
                    </div>

                    <div className="text-center text-xs text-slate-600 pt-2">
                        New Hotel Property?{' '}
                        <Link href="/register" className="font-semibold text-slate-900 underline">
                            Start 14-Day Free Trial
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    );
}
