import React, { useEffect, useMemo, useState } from 'react';
import {
    AlertTriangle,
    Bell,
    BellOff,
    CalendarCheck,
    Check,
    CheckCheck,
    Clock,
    Sparkles,
    Tag,
    UtensilsCrossed,
    X,
} from 'lucide-react';

export interface StaffNotificationItem {
    id: number;
    event_type: string;
    title: string;
    message?: string | null;
    room_number?: string | null;
    guest_name?: string | null;
    entity_type: string;
    entity_id: number;
    redirect_url: string;
    is_ringing: boolean;
    is_acknowledged: boolean;
    created_at: string;
    acknowledged_by?: { id: number; name: string } | null;
}

type FilterTab = 'all_pending' | 'ringing' | 'food_service' | 'bookings_approvals' | 'history';

function formatElapsed(createdAt: string, nowMs: number): { text: string; isOver3Min: boolean } {
    const diffSec = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 1000));
    const mins = Math.floor(diffSec / 60);
    const secs = diffSec % 60;
    const text = mins > 0 ? `${mins}m ${secs}s ago` : `${secs}s ago`;
    return { text, isOver3Min: diffSec >= 180 };
}

function getEventMeta(eventType: string) {
    switch (eventType) {
        case 'FOOD_ORDER':
            return { label: 'Food Order', icon: UtensilsCrossed, badgeCls: 'bg-amber-50 text-amber-800 border-amber-200' };
        case 'HOUSEKEEPING_REQUEST':
        case 'CLEANING_DUE':
            return { label: 'Housekeeping', icon: Sparkles, badgeCls: 'bg-sky-50 text-sky-800 border-sky-200' };
        case 'DND_TOGGLE':
            return { label: 'DND Alert', icon: BellOff, badgeCls: 'bg-rose-50 text-rose-700 border-rose-200' };
        case 'NEW_BOOKING':
        case 'PRE_CHECKIN':
            return { label: eventType === 'PRE_CHECKIN' ? 'Pre-Check-in' : 'QR Booking', icon: CalendarCheck, badgeCls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
        case 'DISCOUNT_APPROVAL':
            return { label: 'Discount Approval', icon: Tag, badgeCls: 'bg-violet-50 text-violet-700 border-violet-200' };
        case 'EMERGENCY_SOS':
            return { label: 'Emergency SOS', icon: AlertTriangle, badgeCls: 'bg-rose-600 text-white border-rose-700' };
        case 'STAFF_REMINDER':
            return { label: 'Staff Reminder', icon: Clock, badgeCls: 'bg-amber-500 text-slate-950 border-amber-600' };
        case 'RECEPTION_ESCALATION':
            return { label: 'Reception Escalation', icon: AlertTriangle, badgeCls: 'bg-rose-600 text-white border-rose-700 animate-pulse' };
        default:
            return { label: 'Concierge', icon: Clock, badgeCls: 'bg-amber-50 text-amber-800 border-amber-200' };
    }
}

export function NotificationDrawer({
    open,
    onClose,
    notifications,
    onAcknowledge,
    onMarkAllRead,
    onSelectRedirect,
}: {
    open: boolean;
    onClose: () => void;
    notifications: StaffNotificationItem[];
    onAcknowledge: (item: StaffNotificationItem, accept?: boolean) => void;
    onMarkAllRead: () => void;
    onSelectRedirect: (item: StaffNotificationItem) => void;
}) {
    const [tab, setTab] = useState<FilterTab>('all_pending');
    const [nowMs, setNowMs] = useState(() => Date.now());

    useEffect(() => {
        if (!open) return;
        const t = setInterval(() => setNowMs(Date.now()), 1000);
        return () => clearInterval(t);
    }, [open]);

    const pendingItems = useMemo(
        () => notifications.filter((n) => !n.is_acknowledged),
        [notifications]
    );

    const historyItems = useMemo(
        () => notifications.filter((n) => n.is_acknowledged),
        [notifications]
    );

    const filteredPending = useMemo(() => {
        return pendingItems.filter((n) => {
            if (tab === 'ringing') return n.is_ringing;
            if (tab === 'food_service') return ['FOOD_ORDER', 'HOUSEKEEPING_REQUEST', 'DND_TOGGLE', 'CLEANING_DUE'].includes(n.event_type);
            if (tab === 'bookings_approvals') return ['NEW_BOOKING', 'PRE_CHECKIN', 'CONCIERGE_APPROVAL', 'DISCOUNT_APPROVAL'].includes(n.event_type);
            if (tab === 'history') return false;
            return true;
        });
    }, [pendingItems, tab]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
            <div className="fixed inset-0 bg-slate-900/50" onClick={onClose} />
            <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
                {/* Header */}
                <div className="px-4 py-3.5 bg-slate-900 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-amber-400" />
                        <span className="font-bold text-sm">Notification Center</span>
                        {pendingItems.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                                {pendingItems.length} Pending
                            </span>
                        )}
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Filter Tabs */}
                <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex gap-1 overflow-x-auto text-[11px] font-semibold">
                    {[
                        { id: 'all_pending', label: `All Pending (${pendingItems.length})` },
                        { id: 'ringing', label: 'Ringing Now' },
                        { id: 'food_service', label: 'Food & Service' },
                        { id: 'bookings_approvals', label: 'Bookings & Approvals' },
                        { id: 'history', label: `History (${historyItems.length})` },
                    ].map((t) => (
                        <button
                            key={t.id}
                            onClick={() => setTab(t.id as FilterTab)}
                            className={`px-2.5 py-1 rounded whitespace-nowrap border ${
                                tab === t.id
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-white text-slate-600 border-slate-200'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
                    {tab !== 'history' && (
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                    Currently Ringing / Needs Action
                                </span>
                                {pendingItems.some((n) => n.event_type !== 'EMERGENCY_SOS') && (
                                    <button
                                        onClick={onMarkAllRead}
                                        className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                                    >
                                        <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
                                    </button>
                                )}
                            </div>

                            {filteredPending.length === 0 ? (
                                <div className="p-6 border border-slate-200 rounded text-center text-slate-400">
                                    No pending alerts in this view.
                                </div>
                            ) : (
                                filteredPending.map((n) => {
                                    const meta = getEventMeta(n.event_type);
                                    const Icon = meta.icon;
                                    const elapsed = formatElapsed(n.created_at, nowMs);
                                    const isSos = n.event_type === 'EMERGENCY_SOS';

                                    return (
                                        <div
                                            key={n.id}
                                            className={`border rounded p-3 space-y-2 transition cursor-pointer hover:shadow-sm ${
                                                isSos
                                                    ? 'border-rose-500 bg-rose-50/70 ring-1 ring-rose-300'
                                                    : n.is_ringing
                                                      ? 'border-amber-300 bg-amber-50/40'
                                                      : 'border-slate-200 bg-white'
                                            }`}
                                            onClick={() => onSelectRedirect(n)}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${meta.badgeCls}`}>
                                                    <Icon className="w-3 h-3" /> {meta.label}
                                                </span>
                                                <span className={`font-mono text-[11px] font-bold ${elapsed.isOver3Min ? 'text-rose-600' : 'text-slate-500'}`}>
                                                    {elapsed.text}
                                                </span>
                                            </div>

                                            <div>
                                                <div className="font-bold text-slate-900">
                                                    {n.room_number ? `Room ${n.room_number}` : n.title}
                                                    {n.guest_name ? ` • ${n.guest_name}` : ''}
                                                </div>
                                                <div className="text-slate-600 mt-0.5">{n.message || n.title}</div>
                                            </div>

                                            <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70">
                                                <span className="text-[11px] font-semibold text-slate-500">Click card to open →</span>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onAcknowledge(n, true);
                                                    }}
                                                    className={`px-2.5 py-1 rounded font-semibold inline-flex items-center gap-1 ${
                                                        isSos
                                                            ? 'bg-rose-600 text-white hover:bg-rose-700'
                                                            : 'bg-slate-900 text-white hover:bg-slate-800'
                                                    }`}
                                                >
                                                    <Check className="w-3 h-3" />
                                                    {n.entity_type === 'service_request' ? 'Accept & Silence' : 'Acknowledge'}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}

                    {/* Section B: Recent Shift Activity */}
                    {(tab === 'all_pending' || tab === 'history') && (
                        <div className="space-y-2 pt-2 border-t border-slate-200">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Recent Shift Activity (Last 24h)
                            </div>
                            {historyItems.length === 0 ? (
                                <div className="p-4 text-center text-slate-400">No recent handled notifications.</div>
                            ) : (
                                historyItems.map((n) => (
                                    <div
                                        key={n.id}
                                        onClick={() => onSelectRedirect(n)}
                                        className="p-2.5 border border-slate-200 rounded bg-slate-50 hover:bg-slate-100 cursor-pointer flex items-center justify-between gap-2"
                                    >
                                        <div className="min-w-0">
                                            <div className="font-semibold text-slate-800 truncate">{n.title}</div>
                                            <div className="text-[11px] text-slate-500 truncate">{n.message}</div>
                                        </div>
                                        <span className="text-[10px] text-emerald-700 font-semibold shrink-0">
                                            {n.acknowledged_by?.name ? `By ${n.acknowledged_by.name}` : 'Handled'}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
