import React, { useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { ExecutiveAnalytics, ExecutiveAnalyticsProps } from '@/Components/ExecutiveAnalytics';
import { UpiQrCode } from '@/Components/UpiQrCode';
import { useTranslation } from '@/i18n/translations';
import { useHighlightItem } from '@/hooks/useHighlightItem';
import {
    AlertTriangle,
    ArrowRightLeft,
    BellOff,
    CalendarPlus,
    Car,
    CheckCircle2,
    Clock,
    LogIn,
    LogOut,
    MessageCircle,
    Plus,
    QrCode,
    Search,
    Sparkles,
    UserPlus,
    X,
} from 'lucide-react';

interface RoomItem {
    id: number;
    room_number: string;
    floor: number;
    status: string;
    housekeeping_preference?: 'normal' | 'dnd' | 'clean_requested';
    branch_id: number;
    branch_name?: string;
    category: {
        id: number;
        name: string;
        code: string;
        base_rate: number;
        meal_plans?: Record<string, number>;
    };
    active_booking: {
        id: number;
        booking_number: string;
        status: string;
        check_in_date: string;
        check_out_date: string;
        meal_plan: string;
        adults: number;
        children: number;
        discount_amount: number;
        discount_status: string;
        pre_checkin_token: string;
        feedback_token: string;
        guest: { id: number; name: string; mobile: string; email?: string; city?: string; id_type?: string; id_number?: string };
        folio_total: number;
        paid_total: number;
        balance_due: number;
        charges: { id: number; category: string; description: string; total_amount: number }[];
        payments: { id: number; amount: number; mode: string; paid_at: string }[];
    } | null;
}

interface Props {
    rooms: RoomItem[];
    categories: { id: number; name: string }[];
    arrivals: any[];
    departures: any[];
    activeShift: { id: number; opening_cash: number; expected_cash: number } | null;
    conciergeRequests?: any[];
    executiveAnalytics?: ExecutiveAnalyticsProps | null;
    slaSummary?: { avg_response_mins: number; avg_completion_mins: number; on_time_sla_pct: number; active_count: number; overdue_count: number } | null;
}

const STATUS_STRIPE: Record<string, string> = {
    available: 'border-l-4 border-l-emerald-500 bg-white',
    occupied: 'border-l-4 border-l-rose-500 bg-white',
    reserved: 'border-l-4 border-l-amber-500 bg-white',
    dirty: 'border-l-4 border-l-orange-500 bg-orange-50/40',
    maintenance: 'border-l-4 border-l-slate-500 bg-slate-100/70',
};

export default function RoomBoard({ rooms, categories, arrivals, departures, activeShift, conciergeRequests = [], executiveAnalytics = null, slaSummary = null }: Props) {
    const { t } = useTranslation();
    const { highlightClass } = useHighlightItem();
    const { props } = usePage<{
        auth?: { user?: { role?: string } };
        tenant: { activeBranch?: { name: string; upi_id?: string; upi_name?: string } };
    }>();
    const branch = props.tenant?.activeBranch;
    const isOwner = props.auth?.user?.role === 'owner';
    const urgentAlerts = conciergeRequests.filter((cr) => cr.is_urgent);
    const frontDeskTickets = conciergeRequests.filter((cr) => !cr.is_urgent);

    const [tab, setTab] = useState<'grid' | 'arrivals' | 'departures'>('grid');
    const [floorFilter, setFloorFilter] = useState<string>('all');
    const [catFilter, setCatFilter] = useState<string>('all');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [search, setSearch] = useState('');

    const [selectedRoom, setSelectedRoom] = useState<RoomItem | null>(null);
    const [bookingModalOpen, setBookingModalOpen] = useState(false);

    const floors = useMemo(() => Array.from(new Set(rooms.map((r) => r.floor))).sort((a, b) => a - b), [rooms]);

    const filteredRooms = useMemo(() => {
        return rooms.filter((r) => {
            if (floorFilter !== 'all' && String(r.floor) !== floorFilter) return false;
            if (catFilter !== 'all' && String(r.category?.id) !== catFilter) return false;
            if (statusFilter !== 'all' && r.status !== statusFilter) return false;
            if (search.trim()) {
                const q = search.toLowerCase();
                const matchRoom = r.room_number.toLowerCase().includes(q);
                const matchGuest = r.active_booking?.guest?.name?.toLowerCase().includes(q);
                const matchMobile = r.active_booking?.guest?.mobile?.includes(q);
                if (!matchRoom && !matchGuest && !matchMobile) return false;
            }
            return true;
        });
    }, [rooms, floorFilter, catFilter, statusFilter, search]);

    const counts = useMemo(() => {
        return {
            available: rooms.filter((r) => r.status === 'available').length,
            occupied: rooms.filter((r) => r.status === 'occupied').length,
            reserved: rooms.filter((r) => r.status === 'reserved').length,
            dirty: rooms.filter((r) => r.status === 'dirty').length,
            maintenance: rooms.filter((r) => r.status === 'maintenance').length,
        };
    }, [rooms]);

    // Booking Form
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const bookingForm = useForm({
        room_id: '',
        name: '',
        mobile: '',
        email: '',
        id_type: 'Aadhaar',
        id_number: '',
        city: '',
        is_foreigner: false,
        nationality: 'Indian',
        passport_number: '',
        visa_number: '',
        check_in_date: today,
        check_out_date: tomorrow,
        meal_plan: 'CP',
        adults: 2,
        children: 0,
        advance_paid: 0,
        payment_mode: 'upi',
        is_walk_in: true,
        notes: '',
    });

    const openNewBooking = (roomId?: number) => {
        bookingForm.setData('room_id', roomId ? String(roomId) : String(rooms.find((r) => r.status === 'available')?.id ?? ''));
        setBookingModalOpen(true);
    };

    const handleMobileLookup = async (mobile: string) => {
        bookingForm.setData('mobile', mobile);
        if (mobile.replace(/\D/g, '').length >= 6) {
            const res = await fetch(`/api/guests/lookup?mobile=${encodeURIComponent(mobile)}`);
            const json = await res.json();
            if (json.guest) {
                bookingForm.setData((prev) => ({
                    ...prev,
                    mobile,
                    name: json.guest.name || prev.name,
                    email: json.guest.email || prev.email,
                    id_type: json.guest.id_type || prev.id_type,
                    id_number: json.guest.id_number || prev.id_number,
                    city: json.guest.city || prev.city,
                }));
            }
        }
    };

    const submitBooking = (e: React.FormEvent) => {
        e.preventDefault();
        bookingForm.post('/bookings', {
            onSuccess: () => {
                setBookingModalOpen(false);
                bookingForm.reset();
            },
        });
    };

    // Room Actions Forms
    const [chargeCategory, setChargeCategory] = useState('fb');
    const [chargeDesc, setChargeDesc] = useState('');
    const [chargePrice, setChargePrice] = useState('');
    const [payAmount, setPayAmount] = useState('');
    const [payMode, setPayMode] = useState('upi');
    const [extendDate, setExtendDate] = useState('');
    const [swapRoomId, setSwapRoomId] = useState('');
    const [discountAmt, setDiscountAmt] = useState('');
    const [discountReason, setDiscountReason] = useState('');
    const [checkoutPayMode, setCheckoutPayMode] = useState('upi');

    const activeBooking = selectedRoom?.active_booking;

    const whatsappConfirmUrl = (b: NonNullable<RoomItem['active_booking']>, roomNo: string) => {
        const preCheckinUrl = `${window.location.origin}/g/pre-checkin/${b.pre_checkin_token}`;
        const msg = `Namaste ${b.guest.name}! Your booking ${b.booking_number} at ${branch?.name ?? 'our hotel'} (Room ${roomNo}) is confirmed for ${b.check_in_date} to ${b.check_out_date}. Complete fast online pre-check-in here: ${preCheckinUrl}`;
        return `https://wa.me/91${b.guest.mobile.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(msg)}`;
    };

    return (
        <AppLayout title={t('room_board')}>
            <Head title={t('room_board')} />

            {/* Urgent / Medical Assistance Banner */}
            {urgentAlerts.length > 0 && (
                <div className="mb-4 space-y-2">
                    {urgentAlerts.map((alert) => (
                        <div
                            key={alert.id}
                            className="bg-rose-600 text-white px-4 py-3 rounded shadow-sm flex flex-wrap items-center justify-between gap-3"
                        >
                            <div className="flex items-center gap-2.5 text-xs">
                                <AlertTriangle className="w-5 h-5 shrink-0 animate-pulse" />
                                <div>
                                    <div className="font-bold uppercase tracking-wide">
                                        URGENT / MEDICAL ASSISTANCE — Room {alert.room?.room_number} ({alert.booking?.guest?.name ?? 'Guest'})
                                    </div>
                                    <div className="text-rose-100">{alert.notes}</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                                {alert.status === 'pending' && (
                                    <button
                                        onClick={() => router.post(`/concierge/${alert.id}/handle`, { action: 'acknowledge' })}
                                        className="px-3 py-1.5 bg-white text-rose-700 font-bold rounded"
                                    >
                                        Acknowledge
                                    </button>
                                )}
                                <button
                                    onClick={() => router.post(`/concierge/${alert.id}/handle`, { action: 'resolve' })}
                                    className="px-3 py-1.5 bg-slate-900 text-white font-bold rounded"
                                >
                                    Mark Resolved
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Owner-Only Executive Analytics & Live SLA Summary */}
            {isOwner && executiveAnalytics && <ExecutiveAnalytics data={executiveAnalytics} />}
            {isOwner && slaSummary && (
                <div className="mb-4 bg-white border border-slate-200 rounded p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-600" /> Today&apos;s Staff SLA &amp; Turnaround Summary
                    </div>
                    <div className="flex flex-wrap items-center gap-4 font-mono">
                        <span>Avg Response: <strong>{slaSummary.avg_response_mins}m</strong></span>
                        <span>Avg Completion: <strong>{slaSummary.avg_completion_mins}m</strong></span>
                        <span className="text-emerald-700">On-Time SLA: <strong>{slaSummary.on_time_sla_pct}%</strong></span>
                        <span className={slaSummary.overdue_count > 0 ? 'text-rose-600 font-bold' : 'text-slate-600'}>
                            Active: {slaSummary.active_count} ({slaSummary.overdue_count} overdue)
                        </span>
                    </div>
                </div>
            )}

            {/* Front Desk Concierge & Late Check-out Queue */}
            {frontDeskTickets.length > 0 && (
                <div className="mb-4 bg-amber-50 border border-amber-200 rounded p-3 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" /> Guest Concierge & Late Check-out Requests ({frontDeskTickets.length})
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {frontDeskTickets.map((cr) => {
                            const isCheckoutOrExtend = ['late_checkout_2h', 'late_checkout_4h', 'extend_stay'].includes(cr.request_type);
                            return (
                                <div
                                    key={cr.id}
                                    data-highlight-id={`cr_${cr.id}`}
                                    className={`bg-white border border-amber-200 rounded p-2.5 text-xs flex flex-col justify-between gap-2 ${highlightClass(`cr_${cr.id}`)}`}
                                >
                                    <div>
                                        <div className="flex items-center justify-between font-bold text-slate-900">
                                            <span>
                                                Room {cr.room?.room_number} · {cr.booking?.guest?.name}
                                            </span>
                                            {cr.fee_amount > 0 && <span className="font-mono text-amber-700">₹{cr.fee_amount}</span>}
                                        </div>
                                        <div className="text-[11px] font-semibold text-slate-700 mt-0.5 flex items-center gap-1 capitalize">
                                            {cr.request_type === 'cab' ? <Car className="w-3 h-3 text-sky-600" /> : <Clock className="w-3 h-3 text-amber-600" />}
                                            {cr.request_type.replace(/_/g, ' ')}
                                        </div>
                                        {cr.notes && <div className="text-[11px] text-slate-500 mt-0.5">{cr.notes}</div>}
                                    </div>
                                    <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                                        {isCheckoutOrExtend ? (
                                            <button
                                                onClick={() => router.post(`/concierge/${cr.id}/handle`, { action: 'approve' })}
                                                className="flex-1 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded"
                                            >
                                                Approve & Add to Bill
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => router.post(`/concierge/${cr.id}/handle`, { action: 'resolve' })}
                                                className="flex-1 py-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded"
                                            >
                                                Mark Arranged
                                            </button>
                                        )}
                                        <button
                                            onClick={() => router.post(`/concierge/${cr.id}/handle`, { action: 'reject' })}
                                            className="px-2.5 py-1 border border-slate-300 text-slate-600 rounded font-semibold"
                                        >
                                            Decline
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Top Action & KPI Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { key: 'available', label: t('available'), count: counts.available, cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
                        { key: 'occupied', label: t('occupied'), count: counts.occupied, cls: 'bg-rose-50 text-rose-800 border-rose-200' },
                        { key: 'reserved', label: t('reserved'), count: counts.reserved, cls: 'bg-amber-50 text-amber-800 border-amber-200' },
                        { key: 'dirty', label: t('dirty'), count: counts.dirty, cls: 'bg-orange-50 text-orange-800 border-orange-200' },
                        { key: 'maintenance', label: t('maintenance'), count: counts.maintenance, cls: 'bg-slate-100 text-slate-800 border-slate-300' },
                    ].map((s) => (
                        <button
                            key={s.key}
                            onClick={() => setStatusFilter(statusFilter === s.key ? 'all' : s.key)}
                            className={`px-3 py-1.5 text-xs font-semibold border rounded flex items-center gap-2 transition-all ${s.cls} ${
                                statusFilter === s.key ? 'ring-2 ring-slate-900' : ''
                            }`}
                        >
                            <span>{s.label}</span>
                            <span className="px-1.5 py-0.5 bg-white/80 rounded text-[11px] font-bold">{s.count}</span>
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    {!activeShift && (
                        <span className="text-[11px] px-2.5 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 rounded font-medium">
                            Cash Drawer Closed
                        </span>
                    )}
                    <button
                        onClick={() => openNewBooking()}
                        className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded flex items-center gap-1.5"
                    >
                        <UserPlus className="w-4 h-4" />
                        {t('new_booking')}
                    </button>
                </div>
            </div>

            {/* Tabs + Filters */}
            <div className="bg-white border border-slate-200 rounded p-3 mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded">
                    <button
                        onClick={() => setTab('grid')}
                        className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'grid' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                    >
                        Room Grid ({rooms.length})
                    </button>
                    <button
                        onClick={() => setTab('arrivals')}
                        className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'arrivals' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                    >
                        {t('todays_arrivals')} ({arrivals.length})
                    </button>
                    <button
                        onClick={() => setTab('departures')}
                        className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'departures' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                    >
                        {t('todays_departures')} ({departures.length})
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                        <input
                            type="text"
                            placeholder={t('search_placeholder')}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded w-48 focus:outline-none focus:border-slate-900"
                        />
                    </div>
                    <select
                        value={floorFilter}
                        onChange={(e) => setFloorFilter(e.target.value)}
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                        <option value="all">{t('floor')}: {t('all')}</option>
                        {floors.map((f) => (
                            <option key={f} value={f}>{t('floor')} {f}</option>
                        ))}
                    </select>
                    <select
                        value={catFilter}
                        onChange={(e) => setCatFilter(e.target.value)}
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                        <option value="all">{t('category')}: {t('all')}</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Room Grid */}
            {tab === 'grid' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                    {filteredRooms.map((room) => (
                        <div
                            key={room.id}
                            data-highlight-id={room.id}
                            onClick={() => {
                                if (room.status === 'available') {
                                    openNewBooking(room.id);
                                } else {
                                    setSelectedRoom(room);
                                }
                            }}
                            className={`border border-slate-200 rounded p-3.5 cursor-pointer hover:shadow-md transition-all flex flex-col justify-between min-h-[148px] ${
                                STATUS_STRIPE[room.status] ?? 'bg-white'
                            } ${highlightClass(room.id)}`}
                        >
                            <div>
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <div className="text-lg font-bold text-slate-900 leading-none">{room.room_number}</div>
                                        <div className="text-[11px] text-slate-500 mt-1">
                                            {room.category?.name} · F{room.floor}
                                        </div>
                                    </div>
                                    <StatusBadge status={room.status} />
                                </div>
                                {room.housekeeping_preference === 'dnd' && (
                                    <div className="mt-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold uppercase">
                                        <BellOff className="w-3 h-3" /> Do Not Disturb
                                    </div>
                                )}
                                {room.housekeeping_preference === 'clean_requested' && (
                                    <div className="mt-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase">
                                        <Sparkles className="w-3 h-3" /> Clean Room Req
                                    </div>
                                )}

                                {room.active_booking ? (
                                    <div className="mt-3 pt-2.5 border-t border-slate-100">
                                        <div className="text-xs font-semibold text-slate-900 truncate">
                                            {room.active_booking.guest?.name}
                                        </div>
                                        <div className="text-[11px] text-slate-500 font-mono">
                                            {room.active_booking.check_in_date} → {room.active_booking.check_out_date}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-3 pt-2.5 border-t border-slate-100 text-xs text-slate-600">
                                        ₹{room.category?.base_rate?.toLocaleString('en-IN')}/night
                                    </div>
                                )}
                            </div>

                            <div className="mt-3 flex items-center justify-between text-[11px]">
                                {room.active_booking ? (
                                    <>
                                        <span className="text-slate-500">{room.active_booking.meal_plan}</span>
                                        <span className={`font-bold ${room.active_booking.balance_due > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                            Due: ₹{room.active_booking.balance_due.toLocaleString('en-IN')}
                                        </span>
                                    </>
                                ) : (
                                    <span className="text-slate-400 font-medium">
                                        {room.status === 'available' ? 'Click for Walk-in / Book' : 'Click to Manage'}
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Today's Arrivals */}
            {tab === 'arrivals' && (
                <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                    <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                            <tr>
                                <th className="px-4 py-2.5">Booking #</th>
                                <th className="px-4 py-2.5">Guest</th>
                                <th className="px-4 py-2.5">Room</th>
                                <th className="px-4 py-2.5">Status</th>
                                <th className="px-4 py-2.5 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {arrivals.length === 0 ? (
                                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No arrivals scheduled for today.</td></tr>
                            ) : arrivals.map((b) => (
                                <tr key={b.id}>
                                    <td className="px-4 py-2.5 font-mono font-semibold">{b.booking_number}</td>
                                    <td className="px-4 py-2.5">
                                        <div className="font-semibold text-slate-900">{b.guest?.name}</div>
                                        <div className="text-slate-500">{b.guest?.mobile}</div>
                                        {(b.expected_arrival_time || b.welcome_meal_request) && (
                                            <div className="text-[11px] text-indigo-700 font-medium mt-0.5">
                                                {b.expected_arrival_time ? `ETA: ${b.expected_arrival_time}` : ''}
                                                {b.expected_arrival_time && b.welcome_meal_request ? ' · ' : ''}
                                                {b.welcome_meal_request ? `Meal: ${b.welcome_meal_request}` : ''}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-2.5">{b.booking_rooms?.map((br: any) => br.room?.room_number).join(', ')}</td>
                                    <td className="px-4 py-2.5"><StatusBadge status={b.status} /></td>
                                    <td className="px-4 py-2.5 text-right">
                                        <button
                                            onClick={() => router.post(`/bookings/${b.id}/check-in`)}
                                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded"
                                        >
                                            1-Click {t('check_in')}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Today's Departures */}
            {tab === 'departures' && (
                <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                    <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                            <tr>
                                <th className="px-4 py-2.5">Booking #</th>
                                <th className="px-4 py-2.5">Guest</th>
                                <th className="px-4 py-2.5">Room</th>
                                <th className="px-4 py-2.5">Check-out</th>
                                <th className="px-4 py-2.5 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {departures.length === 0 ? (
                                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No departures due today.</td></tr>
                            ) : departures.map((b) => (
                                <tr key={b.id}>
                                    <td className="px-4 py-2.5 font-mono font-semibold">{b.booking_number}</td>
                                    <td className="px-4 py-2.5 font-semibold">{b.guest?.name} ({b.guest?.mobile})</td>
                                    <td className="px-4 py-2.5">{b.booking_rooms?.map((br: any) => br.room?.room_number).join(', ')}</td>
                                    <td className="px-4 py-2.5">{b.check_out_date}</td>
                                    <td className="px-4 py-2.5 text-right">
                                        <button
                                            onClick={() => {
                                                const rm = rooms.find((r) => r.active_booking?.id === b.id);
                                                if (rm) setSelectedRoom(rm);
                                            }}
                                            className="px-3 py-1 bg-slate-900 text-white font-semibold rounded"
                                        >
                                            Open Folio & {t('check_out')}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* New Booking / Walk-In Modal */}
            {bookingModalOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
                    <div className="bg-white border border-slate-200 rounded-md w-full max-w-2xl shadow-xl">
                        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                            <h2 className="text-sm font-bold text-slate-900">{t('new_booking')}</h2>
                            <button onClick={() => setBookingModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={submitBooking} className="p-5 space-y-4 text-xs">
                            <div className="flex items-center gap-4 bg-slate-50 p-2.5 rounded border border-slate-200">
                                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                                    <input
                                        type="radio"
                                        checked={bookingForm.data.is_walk_in}
                                        onChange={() => bookingForm.setData('is_walk_in', true)}
                                    />
                                    Instant Walk-In Check-in
                                </label>
                                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                                    <input
                                        type="radio"
                                        checked={!bookingForm.data.is_walk_in}
                                        onChange={() => bookingForm.setData('is_walk_in', false)}
                                    />
                                    Advance Reservation
                                </label>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Mobile (Auto-Lookup) *</label>
                                    <input
                                        type="text"
                                        value={bookingForm.data.mobile}
                                        onChange={(e) => handleMobileLookup(e.target.value)}
                                        placeholder="10-digit mobile"
                                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                                        required
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block font-semibold text-slate-700 mb-1">Guest Full Name *</label>
                                    <input
                                        type="text"
                                        value={bookingForm.data.name}
                                        onChange={(e) => bookingForm.setData('name', e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Room *</label>
                                    <select
                                        value={bookingForm.data.room_id}
                                        onChange={(e) => bookingForm.setData('room_id', e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                                        required
                                    >
                                        <option value="">Select Available Room</option>
                                        {rooms.filter((r) => r.status === 'available').map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.room_number} — {r.category?.name} (₹{r.category?.base_rate})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Check-in Date *</label>
                                    <input
                                        type="date"
                                        value={bookingForm.data.check_in_date}
                                        onChange={(e) => bookingForm.setData('check_in_date', e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Check-out Date *</label>
                                    <input
                                        type="date"
                                        value={bookingForm.data.check_out_date}
                                        onChange={(e) => bookingForm.setData('check_out_date', e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Meal Plan</label>
                                    <select
                                        value={bookingForm.data.meal_plan}
                                        onChange={(e) => bookingForm.setData('meal_plan', e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                                    >
                                        <option value="EP">EP (Room Only)</option>
                                        <option value="CP">CP (+Breakfast)</option>
                                        <option value="MAP">MAP (+Breakfast & Dinner)</option>
                                        <option value="AP">AP (All Meals)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Advance Paid (₹)</label>
                                    <input
                                        type="number"
                                        value={bookingForm.data.advance_paid}
                                        onChange={(e) => bookingForm.setData('advance_paid', Number(e.target.value))}
                                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
                                    <select
                                        value={bookingForm.data.payment_mode}
                                        onChange={(e) => bookingForm.setData('payment_mode', e.target.value)}
                                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                                    >
                                        <option value="upi">UPI</option>
                                        <option value="cash">Cash</option>
                                        <option value="card">Card</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 pt-1">
                                <input
                                    type="checkbox"
                                    id="foreigner"
                                    checked={bookingForm.data.is_foreigner}
                                    onChange={(e) => bookingForm.setData('is_foreigner', e.target.checked)}
                                />
                                <label htmlFor="foreigner" className="font-semibold text-slate-700">
                                    Foreign National (Capture Passport & Visa for Form C)
                                </label>
                            </div>

                            {bookingForm.data.is_foreigner && (
                                <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded border border-slate-200">
                                    <input
                                        placeholder="Nationality"
                                        value={bookingForm.data.nationality}
                                        onChange={(e) => bookingForm.setData('nationality', e.target.value)}
                                        className="px-2.5 py-1.5 border border-slate-300 rounded"
                                    />
                                    <input
                                        placeholder="Passport Number"
                                        value={bookingForm.data.passport_number}
                                        onChange={(e) => bookingForm.setData('passport_number', e.target.value)}
                                        className="px-2.5 py-1.5 border border-slate-300 rounded"
                                    />
                                    <input
                                        placeholder="Visa Number"
                                        value={bookingForm.data.visa_number}
                                        onChange={(e) => bookingForm.setData('visa_number', e.target.value)}
                                        className="px-2.5 py-1.5 border border-slate-300 rounded"
                                    />
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setBookingModalOpen(false)}
                                    className="px-4 py-2 border border-slate-300 rounded font-semibold text-slate-700"
                                >
                                    {t('cancel')}
                                </button>
                                <button
                                    type="submit"
                                    disabled={bookingForm.processing}
                                    className="px-4 py-2 bg-slate-900 text-white rounded font-semibold"
                                >
                                    {bookingForm.data.is_walk_in ? 'Confirm & Check-in' : 'Save Reservation'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Room / Folio Management Modal */}
            {selectedRoom && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
                    <div className="bg-white border border-slate-200 rounded-md w-full max-w-3xl shadow-xl max-h-[92vh] overflow-y-auto">
                        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
                            <div className="flex items-center gap-3">
                                <span className="text-base font-bold text-slate-900">Room {selectedRoom.room_number}</span>
                                <StatusBadge status={selectedRoom.status} />
                                {activeBooking && (
                                    <span className="text-xs font-mono text-slate-500">{activeBooking.booking_number}</span>
                                )}
                            </div>
                            <button onClick={() => setSelectedRoom(null)} className="text-slate-400 hover:text-slate-700">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-5 space-y-5 text-xs">
                            {selectedRoom.status === 'dirty' && (
                                <div className="p-4 bg-orange-50 border border-orange-200 rounded flex items-center justify-between">
                                    <div>
                                        <div className="font-bold text-orange-900">Room is marked Dirty / Cleaning</div>
                                        <div className="text-orange-700">Mark clean once housekeeping inspects the room.</div>
                                    </div>
                                    <button
                                        onClick={() => {
                                            router.post(`/housekeeping/rooms/${selectedRoom.id}/clean`, {}, {
                                                onSuccess: () => setSelectedRoom(null),
                                            });
                                        }}
                                        className="px-3.5 py-2 bg-emerald-600 text-white font-semibold rounded flex items-center gap-1.5"
                                    >
                                        <CheckCircle2 className="w-4 h-4" />
                                        {t('mark_clean')}
                                    </button>
                                </div>
                            )}

                            {activeBooking && (
                                <>
                                    {/* Guest & Quick Links */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded border border-slate-200">
                                        <div>
                                            <div className="text-[11px] uppercase font-bold text-slate-400">Guest Details</div>
                                            <div className="text-sm font-bold text-slate-900 mt-0.5">{activeBooking.guest.name}</div>
                                            <div className="text-slate-600 font-mono">{activeBooking.guest.mobile}</div>
                                            <div className="text-slate-500 mt-1">
                                                {activeBooking.check_in_date} → {activeBooking.check_out_date} ({activeBooking.meal_plan})
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-end gap-2">
                                            <a
                                                href={whatsappConfirmUrl(activeBooking, selectedRoom.room_number)}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="px-3 py-1.5 bg-emerald-600 text-white font-semibold rounded flex items-center gap-1.5"
                                            >
                                                <MessageCircle className="w-3.5 h-3.5" />
                                                WhatsApp Pre-Check-in
                                            </a>
                                            <a
                                                href={`/g/room/${selectedRoom.id}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 font-semibold rounded flex items-center gap-1.5"
                                            >
                                                <QrCode className="w-3.5 h-3.5" />
                                                Open Room QR App
                                            </a>
                                            {activeBooking.status !== 'checked_in' && (
                                                <button
                                                    onClick={() => router.post(`/bookings/${activeBooking.id}/check-in`, {}, { onSuccess: () => setSelectedRoom(null) })}
                                                    className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded flex items-center gap-1.5"
                                                >
                                                    <LogIn className="w-3.5 h-3.5" />
                                                    {t('check_in')}
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Folio Summary */}
                                    <div className="grid grid-cols-4 gap-3">
                                        <div className="p-3 border border-slate-200 rounded">
                                            <div className="text-slate-500">Folio Total</div>
                                            <div className="text-base font-bold">₹{activeBooking.folio_total.toLocaleString('en-IN')}</div>
                                        </div>
                                        <div className="p-3 border border-slate-200 rounded">
                                            <div className="text-slate-500">Discount ({activeBooking.discount_status})</div>
                                            <div className="text-base font-bold">₹{activeBooking.discount_amount.toLocaleString('en-IN')}</div>
                                        </div>
                                        <div className="p-3 border border-slate-200 rounded">
                                            <div className="text-slate-500">Paid</div>
                                            <div className="text-base font-bold text-emerald-700">₹{activeBooking.paid_total.toLocaleString('en-IN')}</div>
                                        </div>
                                        <div className="p-3 border border-slate-200 rounded bg-rose-50/50">
                                            <div className="text-rose-700 font-semibold">Balance Due</div>
                                            <div className="text-base font-bold text-rose-700">₹{activeBooking.balance_due.toLocaleString('en-IN')}</div>
                                        </div>
                                    </div>

                                    {/* Charges Table */}
                                    <div className="border border-slate-200 rounded overflow-hidden">
                                        <div className="bg-slate-50 px-3 py-2 font-bold text-slate-700 border-b border-slate-200">
                                            Itemized Folio Charges (incl. GST)
                                        </div>
                                        <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
                                            {activeBooking.charges.map((c) => (
                                                <div key={c.id} className="px-3 py-2 flex items-center justify-between">
                                                    <span>
                                                        <span className="uppercase text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 rounded mr-2">{c.category}</span>
                                                        {c.description}
                                                    </span>
                                                    <span className="font-semibold font-mono">₹{c.total_amount.toLocaleString('en-IN')}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Mid-stay Actions Grid */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {/* Add Extra Charge */}
                                        <div className="border border-slate-200 rounded p-3 space-y-2">
                                            <div className="font-bold text-slate-800 flex items-center gap-1.5">
                                                <Plus className="w-3.5 h-3.5" /> Add Extra Charge
                                            </div>
                                            <div className="grid grid-cols-3 gap-2">
                                                <select value={chargeCategory} onChange={(e) => setChargeCategory(e.target.value)} className="px-2 py-1 border rounded">
                                                    <option value="fb">F&B</option>
                                                    <option value="laundry">Laundry</option>
                                                    <option value="minibar">Minibar</option>
                                                    <option value="other">Other</option>
                                                </select>
                                                <input placeholder="Description" value={chargeDesc} onChange={(e) => setChargeDesc(e.target.value)} className="col-span-2 px-2 py-1 border rounded" />
                                            </div>
                                            <div className="flex gap-2">
                                                <input type="number" placeholder="Amount ₹" value={chargePrice} onChange={(e) => setChargePrice(e.target.value)} className="flex-1 px-2 py-1 border rounded" />
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        router.post(`/bookings/${activeBooking.id}/charges`, {
                                                            category: chargeCategory,
                                                            description: chargeDesc || 'Extra Charge',
                                                            quantity: 1,
                                                            unit_price: Number(chargePrice),
                                                        }, { onSuccess: () => { setChargeDesc(''); setChargePrice(''); setSelectedRoom(null); } });
                                                    }}
                                                    className="px-3 py-1 bg-slate-900 text-white rounded font-semibold"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                        </div>

                                        {/* Record Partial Payment */}
                                        <div className="border border-slate-200 rounded p-3 space-y-2">
                                            <div className="font-bold text-slate-800">Record Partial Payment</div>
                                            <div className="flex gap-2">
                                                <input type="number" placeholder="Amount ₹" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="flex-1 px-2 py-1 border rounded" />
                                                <select value={payMode} onChange={(e) => setPayMode(e.target.value)} className="px-2 py-1 border rounded">
                                                    <option value="upi">UPI</option>
                                                    <option value="cash">Cash</option>
                                                    <option value="card">Card</option>
                                                </select>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        router.post(`/bookings/${activeBooking.id}/payments`, {
                                                            amount: Number(payAmount),
                                                            mode: payMode,
                                                        }, { onSuccess: () => { setPayAmount(''); setSelectedRoom(null); } });
                                                    }}
                                                    className="px-3 py-1 bg-emerald-600 text-white rounded font-semibold"
                                                >
                                                    Save
                                                </button>
                                            </div>
                                        </div>

                                        {/* Extend Stay / Swap Room */}
                                        <div className="border border-slate-200 rounded p-3 space-y-2">
                                            <div className="font-bold text-slate-800 flex items-center gap-1.5">
                                                <CalendarPlus className="w-3.5 h-3.5" /> Extend Stay / Swap Room
                                            </div>
                                            <div className="flex gap-2">
                                                <input type="date" value={extendDate} onChange={(e) => setExtendDate(e.target.value)} className="flex-1 px-2 py-1 border rounded" />
                                                <button
                                                    type="button"
                                                    onClick={() => router.post(`/bookings/${activeBooking.id}/extend`, { new_check_out_date: extendDate }, { onSuccess: () => setSelectedRoom(null) })}
                                                    className="px-3 py-1 bg-slate-800 text-white rounded font-semibold"
                                                >
                                                    Extend
                                                </button>
                                            </div>
                                            <div className="flex gap-2">
                                                <select value={swapRoomId} onChange={(e) => setSwapRoomId(e.target.value)} className="flex-1 px-2 py-1 border rounded">
                                                    <option value="">Swap to available room...</option>
                                                    {rooms.filter((r) => r.status === 'available').map((r) => (
                                                        <option key={r.id} value={r.id}>Room {r.room_number}</option>
                                                    ))}
                                                </select>
                                                <button
                                                    type="button"
                                                    onClick={() => swapRoomId && router.post(`/bookings/${activeBooking.id}/swap-room`, { new_room_id: swapRoomId }, { onSuccess: () => setSelectedRoom(null) })}
                                                    className="px-3 py-1 bg-slate-800 text-white rounded font-semibold flex items-center gap-1"
                                                >
                                                    <ArrowRightLeft className="w-3 h-3" /> Swap
                                                </button>
                                            </div>
                                        </div>

                                        {/* Apply Discount */}
                                        <div className="border border-slate-200 rounded p-3 space-y-2">
                                            <div className="font-bold text-slate-800">Apply Discount (Approval Workflow)</div>
                                            <div className="flex gap-2">
                                                <input type="number" placeholder="Discount ₹" value={discountAmt} onChange={(e) => setDiscountAmt(e.target.value)} className="w-28 px-2 py-1 border rounded" />
                                                <input placeholder="Reason" value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} className="flex-1 px-2 py-1 border rounded" />
                                                <button
                                                    type="button"
                                                    onClick={() => router.post(`/bookings/${activeBooking.id}/discount`, { discount_amount: Number(discountAmt), reason: discountReason }, { onSuccess: () => setSelectedRoom(null) })}
                                                    className="px-3 py-1 bg-amber-600 text-white rounded font-semibold"
                                                >
                                                    Apply
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Check-out & GST Invoice Settlement */}
                                    {activeBooking.status === 'checked_in' && (
                                        <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-4">
                                            <div className="flex items-center gap-4">
                                                {checkoutPayMode === 'upi' && activeBooking.balance_due > 0 && (
                                                    <UpiQrCode
                                                        upiId={branch?.upi_id}
                                                        upiName={branch?.upi_name}
                                                        amount={activeBooking.balance_due}
                                                        note={activeBooking.booking_number}
                                                        size={96}
                                                    />
                                                )}
                                                <div>
                                                    <div className="font-bold text-slate-900">Final Settlement & GST Tax Invoice</div>
                                                    <div className="text-slate-500 mb-2">Collect ₹{activeBooking.balance_due.toLocaleString('en-IN')} and mark room Dirty</div>
                                                    <select value={checkoutPayMode} onChange={(e) => setCheckoutPayMode(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 rounded">
                                                        <option value="upi">UPI QR</option>
                                                        <option value="cash">Cash</option>
                                                        <option value="card">Card</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    router.post(`/bookings/${activeBooking.id}/check-out`, {
                                                        payment_amount: activeBooking.balance_due,
                                                        payment_mode: checkoutPayMode,
                                                    });
                                                }}
                                                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded flex items-center gap-2"
                                            >
                                                <LogOut className="w-4 h-4" />
                                                {t('check_out')} & Generate GST Invoice
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
