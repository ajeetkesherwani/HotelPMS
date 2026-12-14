import React from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Building2, CreditCard, FileText, LayoutDashboard, Layers, LogOut, Megaphone, ShieldAlert } from 'lucide-react';

export default function SuperAdminLayout({ title, children }: { title: string; children: React.ReactNode }) {
    const { url, props } = usePage<{ auth: { user: { name: string; email: string } }; flash?: { success?: string; error?: string } }>();

    const nav = [
        { label: 'SaaS Overview', href: '/superadmin', icon: LayoutDashboard, exact: true },
        { label: 'Hotel Tenants', href: '/superadmin/tenants', icon: Building2 },
        { label: 'Subscription Plans', href: '/superadmin/plans', icon: Layers },
        { label: 'SaaS Billing & Invoices', href: '/superadmin/billing', icon: CreditCard },
        { label: 'Sales Brochure', href: '/superadmin/brochure', icon: FileText },
        { label: 'Announcements', href: '/superadmin/announcements', icon: Megaphone },
    ];

    return (
        <div className="min-h-screen flex bg-slate-50">
            <aside className="w-64 bg-slate-950 text-slate-100 flex flex-col shrink-0">
                <div className="px-4 py-4 border-b border-slate-800 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded bg-violet-600 text-white flex items-center justify-center">
                        <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="font-bold text-sm text-white">inroomer HQ</div>
                        <div className="text-[11px] text-slate-400">SaaS Super Admin</div>
                    </div>
                </div>

                <nav className="flex-1 p-2.5 space-y-0.5">
                    {nav.map((item) => {
                        const active = item.exact ? url === item.href : url.startsWith(item.href);
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded transition ${
                                    active ? 'bg-violet-600 text-white font-semibold' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-3 border-t border-slate-800 flex items-center justify-between text-xs">
                    <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{props.auth?.user?.name}</div>
                        <div className="text-[10px] text-violet-400 uppercase font-bold">Platform Super Admin</div>
                    </div>
                    <button onClick={() => router.post('/logout')} className="p-1.5 text-slate-400 hover:text-rose-400 rounded">
                        <LogOut className="w-4 h-4" />
                    </button>
                </div>
            </aside>

            <div className="flex-1 flex flex-col min-w-0">
                <header className="bg-white border-b border-slate-200 px-6 h-14 flex items-center justify-between sticky top-0 z-20">
                    <h1 className="text-base font-bold text-slate-900">{title}</h1>
                    <span className="px-2.5 py-1 bg-violet-50 border border-violet-200 text-violet-800 text-[11px] font-bold uppercase rounded">
                        Control Plane
                    </span>
                </header>

                <main className="p-6 max-w-[1500px] w-full mx-auto">
                    {props.flash?.success && (
                        <div className="mb-4 px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium rounded">
                            {props.flash.success}
                        </div>
                    )}
                    {props.flash?.error && (
                        <div className="mb-4 px-4 py-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium rounded">
                            {props.flash.error}
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}
