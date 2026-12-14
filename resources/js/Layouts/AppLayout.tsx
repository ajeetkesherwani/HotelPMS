import React, { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    BedDouble,
    BellRing,
    CalendarDays,
    ChevronDown,
    ClipboardCheck,
    ConciergeBell,
    FileSpreadsheet,
    IndianRupee,
    Languages,
    LayoutGrid,
    LogOut,
    Megaphone,
    Menu,
    Package,
    Play,
    QrCode,
    Receipt,
    Settings,
    ShieldCheck,
    Sparkles,
    Users,
    Volume2,
    VolumeX,
    Wallet,
    X,
} from 'lucide-react';
import { useTranslation } from '@/i18n/translations';
import { NotificationDrawer, StaffNotificationItem } from '@/Components/NotificationDrawer';
import { registerAndSubscribePush } from '@/lib/pushClient';
import { EVENT_CHANNELS, HotelSoundSettings, soundEngine } from '@/lib/sound-engine';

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
    vapidPublicKey?: string;
    soundSettings?: HotelSoundSettings | null;
    flash: {
        success?: string;
        error?: string;
    };
}

export default function AppLayout({ title, children }: { title?: string; children: React.ReactNode }) {
    const { props, url } = usePage<SharedProps & Record<string, unknown>>();
    const { t, locale } = useTranslation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [audioUnlocked, setAudioUnlocked] = useState<boolean>(() => localStorage.getItem('atithi_shift_sound') === '1');
    const [localMuted, setLocalMuted] = useState<boolean>(() => soundEngine.isLocalMuted());
    const [localVolume, setLocalVolume] = useState<number>(() => soundEngine.getLocalVolume());
    const [audioPopoverOpen, setAudioPopoverOpen] = useState(false);
    const [overdueCount, setOverdueCount] = useState(0);
    const [notifications, setNotifications] = useState<StaffNotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [ringingTimerText, setRingingTimerText] = useState('00:00');
    const [liveToast, setLiveToast] = useState<string | null>(null);
    const prevNewCountRef = useRef<number | null>(null);

    useEffect(() => {
        soundEngine.setSettings(props.soundSettings);
    }, [props.soundSettings]);

    const enableShiftAlerts = async () => {
        await soundEngine.unlock();
        setAudioUnlocked(true);
        localStorage.setItem('atithi_shift_sound', '1');
        soundEngine.preview('double-chime', localVolume);
        if (props.vapidPublicKey) {
            try {
                await registerAndSubscribePush(props.vapidPublicKey, '/api/staff/push-subscribe');
            } catch {
                // Ignore if user declines push permission
            }
        }
    };

    const toggleLocalMute = () => {
        const next = !localMuted;
        soundEngine.setLocalMuted(next);
        setLocalMuted(next);
    };

    const handleLocalVolumeChange = (val: number) => {
        soundEngine.setLocalVolume(val);
        setLocalVolume(val);
    };

    const activeRingingItem = notifications.find((n) => !n.is_acknowledged && n.is_ringing) ?? null;

    useEffect(() => {
        if (!activeRingingItem) return;
        const updateTimer = () => {
            const diff = Math.max(0, Math.floor((Date.now() - new Date(activeRingingItem.created_at).getTime()) / 1000));
            const mm = String(Math.floor(diff / 60)).padStart(2, '0');
            const ss = String(diff % 60).padStart(2, '0');
            setRingingTimerText(`${mm}:${ss}`);
        };
        updateTimer();
        const t = setInterval(updateTimer, 1000);
        return () => clearInterval(t);
    }, [activeRingingItem?.id, activeRingingItem?.created_at]);

    const acknowledgeNotification = async (item: StaffNotificationItem, accept = false) => {
        soundEngine.stopLoop(`${item.entity_type === 'service_request' ? 'sr' : item.entity_type === 'concierge' ? 'cr' : item.entity_type}_${item.entity_id}`);
        setNotifications((prev) =>
            prev.map((n) => (n.id === item.id ? { ...n, is_acknowledged: true, is_ringing: false } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
        const csrf = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content;
        await fetch(`/api/staff/notifications/${item.id}/acknowledge`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
            },
            body: JSON.stringify({ accept }),
        });
        if (accept) {
            router.reload();
        }
    };

    const markAllNotificationsRead = async () => {
        const csrf = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content;
        await fetch('/api/staff/notifications/mark-all-read', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
            },
        });
        setNotifications((prev) =>
            prev.map((n) => (n.event_type === 'EMERGENCY_SOS' ? n : { ...n, is_acknowledged: true, is_ringing: false }))
        );
    };

    const handleNotificationRedirect = async (item: StaffNotificationItem) => {
        if (!item.is_acknowledged) {
            await acknowledgeNotification(item, false);
        }
        setDrawerOpen(false);
        router.visit(item.redirect_url);
    };

    useEffect(() => {
        const pollFeed = async () => {
            try {
                const res = await fetch('/api/staff/realtime-feed', { headers: { Accept: 'application/json' } });
                if (!res.ok) return;
                const data = await res.json();
                setOverdueCount(data.overdueCount ?? 0);
                if (Array.isArray(data.notifications)) {
                    setNotifications(data.notifications);
                    setUnreadCount(data.unreadCount ?? 0);
                }

                if (audioUnlocked && !localMuted && Array.isArray(data.activeEvents)) {
                    soundEngine.syncActiveLoops(data.activeEvents);
                }

                if (prevNewCountRef.current !== null && data.newCount > prevNewCountRef.current) {
                    setLiveToast(
                        data.urgentCount > 0
                            ? 'URGENT Guest Alert received! Check Room Board immediately.'
                            : 'New Guest Request received!'
                    );
                    setTimeout(() => setLiveToast(null), 6000);
                    router.reload();
                }
                prevNewCountRef.current = data.newCount;
            } catch {
                // Ignore transient network errors
            }
        };

        pollFeed();
        const interval = setInterval(pollFeed, 8000);

        const onSwMessage = (event: MessageEvent) => {
            if (event.data?.type === 'PUSH_RECEIVED') {
                if (audioUnlocked && !localMuted) {
                    soundEngine.play(event.data.payload?.urgent ? 'EMERGENCY_SOS' : 'FOOD_ORDER');
                }
                setLiveToast(event.data.payload?.title || 'New Live Alert');
                setTimeout(() => setLiveToast(null), 6000);
                router.reload();
            }
        };
        navigator.serviceWorker?.addEventListener('message', onSwMessage);

        return () => {
            clearInterval(interval);
            navigator.serviceWorker?.removeEventListener('message', onSwMessage);
        };
    }, [audioUnlocked, localMuted]);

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
        { label: 'Marketing & Offers', href: '/marketing', icon: Megaphone, roles: ['owner'] },
        { label: t('reports'), href: '/reports', icon: FileSpreadsheet, roles: ['owner'] },
        { label: 'Subscription & Billing', href: '/dashboard/subscription', icon: IndianRupee, roles: ['owner'] },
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

                {role !== 'owner' && (
                    <button
                        onClick={() => {
                            const openCount = (props.badges as any)?.myOpenTasksCount ?? 0;
                            if (openCount > 0) {
                                if (confirm(`You have ${openCount} open task(s) assigned. Hand them over to Front Desk and end shift?`)) {
                                    router.post('/stock-hr/clock-out', { force_handover: true });
                                }
                            } else {
                                router.post('/stock-hr/clock-out');
                            }
                        }}
                        className="w-full px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-amber-400"
                    >
                        End Shift {((props.badges as any)?.myOpenTasksCount ?? 0) > 0 ? `(${(props.badges as any).myOpenTasksCount} open)` : ''}
                    </button>
                )}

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
                {(props as any).impersonation?.active && (
                    <div className="bg-violet-700 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between no-print">
                        <span>Viewing as {(props as any).impersonation.organization_name}</span>
                        <button
                            onClick={() => router.post('/exit-impersonation')}
                            className="px-3 py-1 bg-white text-violet-900 font-bold rounded"
                        >
                            Exit Impersonation
                        </button>
                    </div>
                )}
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
                    <div className="flex items-center gap-2.5 text-xs">
                        {activeRingingItem && (
                            <button
                                onClick={() => setDrawerOpen(true)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-bold animate-pulse ${
                                    activeRingingItem.event_type === 'EMERGENCY_SOS'
                                        ? 'bg-rose-600 text-white'
                                        : 'bg-amber-500 text-slate-950'
                                }`}
                            >
                                <span>{activeRingingItem.event_type === 'EMERGENCY_SOS' ? '🚨' : '🔔'}</span>
                                <span className="max-w-[180px] truncate">{activeRingingItem.title}</span>
                                <span className="font-mono">({ringingTimerText})</span>
                            </button>
                        )}
                        <button
                            onClick={() => setDrawerOpen(true)}
                            className="relative p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                            title="Open Notification Center"
                        >
                            <BellRing className="w-4 h-4" />
                            {unreadCount > 0 && (
                                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                                    {unreadCount}
                                </span>
                            )}
                        </button>
                        {overdueCount > 0 && (
                            <Link
                                href="/room-service"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 text-white font-bold animate-pulse"
                            >
                                <AlertCircle className="w-3.5 h-3.5" />
                                {overdueCount} Overdue (&gt;5m)
                            </Link>
                        )}
                        {!audioUnlocked ? (
                            <button
                                onClick={enableShiftAlerts}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900 text-white font-semibold hover:bg-slate-800"
                            >
                                <BellRing className="w-3.5 h-3.5 text-amber-400" />
                                <span className="hidden md:inline">Click to Enable Alert Sounds</span>
                            </button>
                        ) : (
                            <div className="relative flex items-center">
                                <button
                                    onClick={toggleLocalMute}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-l border font-semibold ${
                                        localMuted
                                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                                            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                    }`}
                                    title="1-Click Local Mute / Unmute"
                                >
                                    {localMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                                    <span className="hidden md:inline">{localMuted ? 'Muted' : 'Alerts ON'}</span>
                                </button>
                                <button
                                    onClick={() => setAudioPopoverOpen((v) => !v)}
                                    className="px-1.5 py-1 border border-l-0 border-slate-200 bg-white rounded-r hover:bg-slate-50 text-slate-600"
                                    title="Quick Sound Switcher"
                                >
                                    <ChevronDown className="w-3.5 h-3.5" />
                                </button>

                                {audioPopoverOpen && (
                                    <div className="absolute right-0 top-9 w-64 bg-white border border-slate-200 rounded-md shadow-xl p-3 z-50 space-y-3 text-xs">
                                        <div className="flex items-center justify-between font-bold text-slate-900 border-b pb-2">
                                            <span>Terminal Audio Control</span>
                                            <button onClick={() => setAudioPopoverOpen(false)}>
                                                <X className="w-3.5 h-3.5 text-slate-400" />
                                            </button>
                                        </div>
                                        <div>
                                            <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                                                <span>Local Master Volume</span>
                                                <span className="font-mono">{localVolume}%</span>
                                            </div>
                                            <input
                                                type="range"
                                                min={0}
                                                max={100}
                                                value={localVolume}
                                                onChange={(e) => handleLocalVolumeChange(Number(e.target.value))}
                                                className="w-full"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <div className="text-[11px] font-semibold text-slate-500">Test Event Tones</div>
                                            {EVENT_CHANNELS.slice(0, 3).map((ch) => (
                                                <button
                                                    key={ch.key}
                                                    onClick={() => soundEngine.play(ch.key)}
                                                    className="w-full px-2 py-1 text-left rounded hover:bg-slate-50 flex items-center justify-between text-[11px] border border-slate-100"
                                                >
                                                    <span>{ch.label}</span>
                                                    <Play className="w-3 h-3 text-slate-500" />
                                                </button>
                                            ))}
                                        </div>
                                        {role === 'owner' && (
                                            <Link
                                                href="/settings?tab=sounds"
                                                onClick={() => setAudioPopoverOpen(false)}
                                                className="block w-full py-1.5 bg-slate-900 text-white text-center font-semibold rounded"
                                            >
                                                Ringtone Settings →
                                            </Link>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                        <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 border border-slate-200 text-slate-700 font-medium">
                            <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                            GST Ready
                        </span>
                        <span className="px-2 py-1 rounded bg-amber-50 border border-amber-200 text-amber-800 font-semibold uppercase text-[11px]">
                            {props.tenant?.organization?.subscription_plan ?? 'pro'} Plan
                        </span>
                    </div>
                </header>

                {role === 'owner' && Array.isArray((props as any).announcements) && (props as any).announcements.length > 0 && (
                    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2 no-print">
                        <span>
                            <strong>{(props as any).announcements[0].title}:</strong> {(props as any).announcements[0].message}
                        </span>
                    </div>
                )}

                {liveToast && (
                    <div className="bg-slate-900 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between no-print">
                        <span className="flex items-center gap-2">
                            <BellRing className="w-4 h-4 text-amber-400 animate-bounce" />
                            {liveToast}
                        </span>
                        <button onClick={() => setLiveToast(null)} className="text-slate-400 hover:text-white">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}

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

            <NotificationDrawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                notifications={notifications}
                onAcknowledge={acknowledgeNotification}
                onMarkAllRead={markAllNotificationsRead}
                onSelectRedirect={handleNotificationRedirect}
            />
        </div>
    );
}
