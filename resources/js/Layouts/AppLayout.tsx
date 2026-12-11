import React, { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    BedDouble,
    CalendarDays,
    ClipboardCheck,
    ConciergeBell,
    FileSpreadsheet,
    IndianRupee,
    Languages,
    LayoutGrid,
    LogOut,
    Menu,
    Package,
    QrCode,
    Receipt,
    Settings,
    ShieldCheck,
    Sparkles,
    Users,
    Wallet,
    X,
} from 'lucide-react';
import { useTranslation } from '@/i18n/translations';

interface SharedProps {
    auth: {
        user: {
            id: number;
            name: string;
            email: string;
            role: 'owner' | 'front_desk' | 'housekeeping';
        } | null;
    };
    tenant: {
        organization: { id: number; name: string; subscription_plan: string } | null;
        branches: { id: number; name: string; code: string; city: string }[];
        activeBranchId: number | 'all' | null;
        activeBranch: { id: number; name: string; code: string; logo_path?: string } | null;
    };
    badges: {
        pendingApprovals: number;
        newServiceRequests: number;
    };
    flash: {
        success?: string;
        error?: string;
    };
}

export default function AppLayout({ title, children }: { title?: string; children: React.ReactNode }) {
    const { props, url } = usePage<SharedProps & Record<string, unknown>>();
    const { t, locale } = useTranslation();
    const [mobileOpen, setMobileOpen] = useState(false);

    const user = props.auth?.user;
    const role = user?.role ?? 'front_desk';
    const branches = props.tenant?.branches ?? [];
    const activeBranchId = props.tenant?.activeBranchId ?? '';

    const navItems = [
        { label: t('room_board'), href: '/room-board', icon: LayoutGrid, roles: ['owner', 'front_desk'] },
        { label: t('bookings'), href: '/bookings', icon: Users, roles: ['owner', 'front_desk'] },
        {
            label: t('room_service'),
            href: '/room-service',
            icon: ConciergeBell,
            roles: ['owner', 'front_desk', 'housekeeping'],
            badge: props.badges?.newServiceRequests || 0,
        },
        { label: t('housekeeping'), href: '/housekeeping', icon: Sparkles, roles: ['owner', 'front_desk', 'housekeeping'] },
        { label: t('rates_inventory'), href: '/rates-inventory', icon: CalendarDays, roles: ['owner'] },
        { label: t('qr_studio'), href: '/qr-studio', icon: QrCode, roles: ['owner'] },
        { label: t('billing'), href: '/billing', icon: Receipt, roles: ['owner', 'front_desk'] },
        { label: t('cash_drawer'), href: '/cash-drawer', icon: Wallet, roles: ['owner', 'front_desk'] },
        {
            label: t('approvals'),
            href: '/approvals',
            icon: ClipboardCheck,
            roles: ['owner'],
            badge: props.badges?.pendingApprovals || 0,
        },
        { label: t('stock_hr'), href: '/stock-hr', icon: Package, roles: ['owner'] },
        { label: t('reports'), href: '/reports', icon: FileSpreadsheet, roles: ['owner'] },
        { label: t('settings'), href: '/settings', icon: Settings, roles: ['owner'] },
    ].filter((item) => item.roles.includes(role));

    const handleBranchChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        router.post('/switch-branch', { branch_id: e.target.value }, { preserveScroll: true });
    };

    const toggleLocale = () => {
        router.post('/switch-locale', { locale: locale === 'en' ? 'hi' : 'en' }, { preserveScroll: true });
    };

    const SidebarContent = () => (
        <div className="flex flex-col h-full bg-slate-900 text-slate-100 w-64 select-none">
            <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                        <BedDouble className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="font-bold text-sm tracking-tight text-white">{t('app_name')}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[150px]">
                            {props.tenant?.organization?.name}
                        </div>
                    </div>
                </div>
                <button onClick={() => setMobileOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Property / Branch Switcher */}
            <div className="px-3 py-3 border-b border-slate-800">
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Active Property
                </label>
                {role === 'owner' ? (
                    <select
                        value={String(activeBranchId)}
                        onChange={handleBranchChange}
                        className="w-full bg-slate-800 border border-slate-700 text-slate-100 text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
                    >
                        <option value="all">{t('all_properties')}</option>
                        {branches.map((b) => (
                            <option key={b.id} value={b.id}>
                                {b.name} ({b.city})
                            </option>
                        ))}
                    </select>
                ) : (
                    <div className="text-xs font-medium text-slate-200 bg-slate-800 px-2.5 py-1.5 rounded border border-slate-700">
                        {props.tenant?.activeBranch?.name ?? 'Main Property'}
                    </div>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
                {navItems.map((item) => {
                    const active = url.startsWith(item.href);
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center justify-between px-3 py-2 text-xs font-medium rounded transition-colors ${
                                active
                                    ? 'bg-amber-500 text-slate-950 font-semibold'
                                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                            }`}
                        >
                            <span className="flex items-center gap-2.5">
                                <Icon className="w-4 h-4 shrink-0" />
                                <span>{item.label}</span>
                            </span>
                            {item.badge ? (
                                <span
                                    className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                                        active ? 'bg-slate-950 text-amber-400' : 'bg-rose-600 text-white'
                                    }`}
                                >
                                    {item.badge}
                                </span>
                            ) : null}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer: i18n Toggle & User */}
            <div className="p-3 border-t border-slate-800 space-y-2.5">
                <button
                    onClick={toggleLocale}
                    className="w-full flex items-center justify-between px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-slate-200"
                >
                    <span className="flex items-center gap-2">
                        <Languages className="w-3.5 h-3.5 text-amber-400" />
                        <span>{t('language')}</span>
                    </span>
                    <span className="font-semibold text-amber-400">
                        {locale === 'en' ? 'EN → हिंदी' : 'हिंदी → EN'}
                    </span>
                </button>

                <div className="flex items-center justify-between px-1">
                    <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{user?.name}</div>
                        <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-emerald-400" />
                            {role.replace('_', ' ')}
                        </div>
                    </div>
                    <button
                        onClick={() => router.post('/logout')}
                        title={t('logout')}
                        className="p-1.5 text-slate-400 hover:text-rose-400 rounded hover:bg-slate-800"
                    >
                        <LogOut className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen flex bg-slate-50">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block shrink-0 no-print">
                <div className="sticky top-0 h-screen">
                    <SidebarContent />
                </div>
            </aside>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex no-print">
                    <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileOpen(false)} />
                    <div className="relative z-10 h-full">
                        <SidebarContent />
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="bg-white border-b border-slate-200 px-4 lg:px-6 h-14 flex items-center justify-between sticky top-0 z-30 no-print">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="lg:hidden p-1.5 rounded border border-slate-200 text-slate-700"
                        >
                            <Menu className="w-5 h-5" />
                        </button>
                        <h1 className="text-base font-bold text-slate-900 tracking-tight">{title ?? t('app_name')}</h1>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                        <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 border border-slate-200 text-slate-700 font-medium">
                            <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                            GST Ready
                        </span>
                        <span className="px-2 py-1 rounded bg-amber-50 border border-amber-200 text-amber-800 font-semibold uppercase text-[11px]">
                            {props.tenant?.organization?.subscription_plan ?? 'pro'} Plan
                        </span>
                    </div>
                </header>

                <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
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
