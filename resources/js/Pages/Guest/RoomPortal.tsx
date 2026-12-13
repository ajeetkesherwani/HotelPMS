import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { QRCodeSVG } from 'qrcode.react';
import { StatusBadge } from '@/Components/StatusBadge';
import HotelHome from './HotelHome';
import { isIosSafari, registerAndSubscribePush } from '@/lib/pushClient';
import {
    AlertTriangle,
    Bath,
    BedDouble,
    Bell,
    BellOff,
    Car,
    Check,
    ChevronDown,
    ChevronUp,
    Clock,
    Coffee,
    Compass,
    Download,
    Droplets,
    MapPin,
    Moon,
    PhoneCall,
    QrCode,
    Receipt,
    Share,
    ShoppingBag,
    Sparkles,
    Sun,
    Utensils,
    Wifi,
    X,
} from 'lucide-react';

type TabType = 'home' | 'food' | 'amenities' | 'info';

function getAmenityIcon(name: string) {
    const n = name.toLowerCase();
    if (n.includes('water')) return Droplets;
    if (n.includes('towel') || n.includes('bath')) return Bath;
    if (n.includes('pillow') || n.includes('bed') || n.includes('blanket')) return BedDouble;
    if (n.includes('dental') || n.includes('brush') || n.includes('kit')) return Sparkles;
    return Coffee;
}

export default function RoomPortal({
    room,
    branch,
    verified,
    hasActiveGuest,
    checkedOutBooking = null,
    offers = [],
    promoOptIn = true,
    guestName,
    checkOutDate,
    menuItems,
    amenities,
    requests,
    conciergeRequests = [],
    localEssentials = [],
    liveBill,
}: any) {
    const { props } = usePage<{ flash?: { success?: string }; vapidPublicKey?: string }>();
    const [tab, setTab] = useState<TabType>('home');
    const [foodFilter, setFoodFilter] = useState<string>('All');
    const [cart, setCart] = useState<Record<number, number>>({});
    const [amenityCart, setAmenityCart] = useState<Record<number, number>>({});
    const [copiedWifi, setCopiedWifi] = useState(false);
    const [showWifiQr, setShowWifiQr] = useState(false);
    const [folioModalOpen, setFolioModalOpen] = useState(false);
    const [lateCheckoutOpen, setLateCheckoutOpen] = useState(false);
    const [cabModalOpen, setCabModalOpen] = useState(false);
    const [urgentConfirmOpen, setUrgentConfirmOpen] = useState(false);
    const [pushEnabled, setPushEnabled] = useState<boolean>(() => localStorage.getItem(`atithi_guest_push_${room.id}`) === '1');
    const [liveToast, setLiveToast] = useState<string | null>(null);
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [showIosGuide, setShowIosGuide] = useState(false);
    const [pwaBannerDismissed, setPwaBannerDismissed] = useState(false);
    const statusMapRef = useRef<Record<string, string>>({});

    const [lateChoice, setLateChoice] = useState<'late_checkout_2h' | 'late_checkout_4h' | 'extend_stay'>('late_checkout_2h');
    const [lateNotes, setLateNotes] = useState('');

    const [cabType, setCabType] = useState('Airport / Station Transfer');
    const [cabPickupTime, setCabPickupTime] = useState('10:00');
    const [cabDestination, setCabDestination] = useState('');

    const pinForm = useForm({ pin: '' });

    // Capture Android/Chrome beforeinstallprompt for PWA
    useEffect(() => {
        const handler = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };
        window.addEventListener('beforeinstallprompt', handler);
        return () => window.removeEventListener('beforeinstallprompt', handler);
    }, []);

    // Live sync every 6s when verified + vibration & toast on status change
    useEffect(() => {
        if (!verified) return;
        const initMap: Record<string, string> = {};
        (requests ?? []).forEach((r: any) => (initMap[`sr_${r.id}`] = r.status));
        (conciergeRequests ?? []).forEach((c: any) => (initMap[`cr_${c.id}`] = c.status));
        if (Object.keys(statusMapRef.current).length === 0) {
            statusMapRef.current = initMap;
        }

        const pollGuest = async () => {
            try {
                const res = await fetch(`/g/room/${room.id}/realtime-status`, { headers: { Accept: 'application/json' } });
                if (!res.ok) return;
                const data = await res.json();
                let changed = false;

                (data.requests ?? []).forEach((r: any) => {
                    const prev = statusMapRef.current[`sr_${r.id}`];
                    if (prev && prev !== r.status) {
                        changed = true;
                        setLiveToast(`Order Update: Your ${r.type} request is now ${r.status.replace(/_/g, ' ')}!`);
                    }
                    statusMapRef.current[`sr_${r.id}`] = r.status;
                });

                (data.conciergeRequests ?? []).forEach((c: any) => {
                    const prev = statusMapRef.current[`cr_${c.id}`];
                    if (prev && prev !== c.status) {
                        changed = true;
                        setLiveToast(`Concierge Update: Your request was ${c.status}!`);
                    }
                    statusMapRef.current[`cr_${c.id}`] = c.status;
                });

                if (data.bookingStatus === 'checked_out') {
                    changed = true;
                }

                if (changed) {
                    navigator.vibrate?.([200, 100, 200]);
                    setTimeout(() => setLiveToast(null), 6000);
                    router.reload({ only: ['requests', 'conciergeRequests', 'liveBill', 'room', 'hasActiveGuest', 'checkedOutBooking', 'offers'] });
                }
            } catch {
                // Ignore transient errors
            }
        };

        const timer = setInterval(pollGuest, 6000);
        return () => clearInterval(timer);
    }, [verified, room.id]);

    const enableGuestPush = async () => {
        if (!props.vapidPublicKey) return;
        try {
            const sub = await registerAndSubscribePush(props.vapidPublicKey, `/g/room/${room.id}/push-subscribe`);
            if (sub) {
                setPushEnabled(true);
                localStorage.setItem(`atithi_guest_push_${room.id}`, '1');
                setLiveToast('Live notifications enabled! We will alert you when your order is on the way.');
                setTimeout(() => setLiveToast(null), 5000);
            }
        } catch {
            // Ignore
        }
    };

    const handleInstallPwa = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            if (choice.outcome === 'accepted') {
                setDeferredPrompt(null);
                setPwaBannerDismissed(true);
                fetch('/g/pwa/installed', { method: 'POST' }).catch(() => {});
            }
        } else if (isIosSafari()) {
            setShowIosGuide(true);
        }
    };

    // Time-aware context
    const hour = new Date().getHours();
    const timeContext = useMemo(() => {
        if (hour < 11) {
            return {
                greeting: 'Good Morning',
                icon: Sun,
                badge: 'Morning Specials',
                ctaTitle: 'Breakfast & Morning Chai',
                ctaSubtitle: 'Hot breakfast & fresh tea delivered to your room',
                action: () => {
                    setFoodFilter('Breakfast');
                    setTab('food');
                },
            };
        }
        if (hour < 22) {
            return {
                greeting: hour < 17 ? 'Good Afternoon' : 'Good Evening',
                icon: Sparkles,
                badge: 'Afternoon Refresh',
                ctaTitle: 'Housekeeping & Fresh Towels',
                ctaSubtitle: 'Tap for quick room refresh or complimentary items',
                action: () => setTab('amenities'),
            };
        }
        return {
            greeting: 'Good Night',
            icon: Moon,
            badge: 'Late-Night Service',
            ctaTitle: 'Late-Night Menu & Beverages',
            ctaSubtitle: 'Warm snacks & drinks available till midnight',
            action: () => {
                setFoodFilter('All');
                setTab('food');
            },
        };
    }, [hour]);

    const activeServiceRequests = useMemo(
        () => (requests ?? []).filter((r: any) => ['new', 'in_progress', 'on_the_way'].includes(r.status)),
        [requests]
    );
    const trackedRequest = activeServiceRequests[0] ?? null;

    const addToCart = (id: number, delta: number) => {
        setCart((prev) => {
            const next = Math.max(0, (prev[id] ?? 0) + delta);
            const copy = { ...prev, [id]: next };
            if (next === 0) delete copy[id];
            return copy;
        });
    };

    const addAmenityQty = (id: number, delta: number) => {
        setAmenityCart((prev) => {
            const next = Math.max(0, Math.min(10, (prev[id] ?? 0) + delta));
            const copy = { ...prev, [id]: next };
            if (next === 0) delete copy[id];
            return copy;
        });
    };

    const cartItems = Object.entries(cart)
        .map(([id, qty]) => {
            const item = menuItems.find((m: any) => m.id === Number(id));
            return item ? { name: item.name, qty, price: item.price } : null;
        })
        .filter(Boolean) as { name: string; qty: number; price: number }[];
    const cartTotal = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);

    const selectedAmenities = Object.entries(amenityCart)
        .map(([id, qty]) => {
            const item = amenities.find((a: any) => a.id === Number(id));
            return item ? { name: item.name, qty, price: item.is_free ? 0 : Number(item.price || 0) } : null;
        })
        .filter(Boolean) as { name: string; qty: number; price: number }[];
    const totalAmenityCount = selectedAmenities.reduce((s, i) => s + i.qty, 0);

    const submitFoodOrder = () => {
        if (cartItems.length === 0) return;
        router.post(`/g/room/${room.id}/request`, { type: 'food', items: cartItems }, { onSuccess: () => setCart({}) });
    };

    const submitAmenityOrder = () => {
        if (selectedAmenities.length === 0) return;
        router.post(
            `/g/room/${room.id}/request`,
            { type: 'amenity', items: selectedAmenities },
            { onSuccess: () => setAmenityCart({}) }
        );
    };

    const setHkPref = (preference: 'normal' | 'dnd' | 'clean_requested') => {
        router.post(`/g/room/${room.id}/housekeeping-preference`, { preference }, { preserveScroll: true });
    };

    const submitLateCheckout = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            `/g/room/${room.id}/concierge`,
            {
                request_type: lateChoice,
                details: { current_checkout: checkOutDate },
                notes: lateNotes,
            },
            {
                onSuccess: () => {
                    setLateCheckoutOpen(false);
                    setLateNotes('');
                },
            }
        );
    };

    const submitCabRequest = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            `/g/room/${room.id}/concierge`,
            {
                request_type: 'cab',
                details: { cab_type: cabType, pickup_time: cabPickupTime, destination: cabDestination },
                notes: `${cabType} at ${cabPickupTime}${cabDestination ? ` → ${cabDestination}` : ''}`,
            },
            {
                onSuccess: () => {
                    setCabModalOpen(false);
                    setCabDestination('');
                },
            }
        );
    };

    const triggerUrgentAlert = () => {
        router.post(
            `/g/room/${room.id}/concierge`,
            {
                request_type: 'emergency',
                notes: 'Guest pressed Urgent / Medical Assistance button from Room QR Portal.',
            },
            {
                onSuccess: () => setUrgentConfirmOpen(false),
            }
        );
    };

    const categories = useMemo(() => {
        const cats = Array.from(new Set((menuItems ?? []).map((m: any) => m.category)));
        return ['All', ...cats];
    }, [menuItems]);

    const filteredMenu = useMemo(() => {
        if (foodFilter === 'All') return menuItems ?? [];
        return (menuItems ?? []).filter((m: any) => m.category === foodFilter);
    }, [menuItems, foodFilter]);

    const wifiQrString = `WIFI:T:WPA;S:${branch?.wifi_ssid ?? ''};P:${branch?.wifi_password ?? ''};;`;
    const TimeIcon = timeContext.icon;

    const stepperSteps = [
        { key: 'new', label: 'Request Sent' },
        { key: 'in_progress', label: 'In Progress / Kitchen' },
        { key: 'on_the_way', label: 'On the Way' },
    ];
    const activeStepIndex = trackedRequest
        ? Math.max(0, stepperSteps.findIndex((s) => s.key === trackedRequest.status))
        : -1;

    // Post-Checkout State Transition -> Returning Guest / Loyalty Mode
    if (!hasActiveGuest && checkedOutBooking) {
        return <HotelHome branch={branch} pastBooking={checkedOutBooking} offers={offers} promoOptIn={promoOptIn} />;
    }

    return (
        <div className="min-h-screen bg-slate-100 flex justify-center">
            <Head title={`Room ${room.room_number} — ${branch?.name}`}>
                {branch?.code && <link rel="manifest" href={`/api/manifest/${branch.code}`} />}
                <meta name="theme-color" content={branch?.brand_color || '#0f172a'} />
            </Head>
            <div className="w-full max-w-md bg-white min-h-screen shadow-sm flex flex-col relative pb-20">
                {/* Contextual Time-Aware Hero */}
                <div className="bg-slate-900 text-white px-5 pt-5 pb-4">
                    <div className="flex items-center justify-between">
                        <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
                            {branch?.name}
                        </div>
                        {verified && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-semibold text-amber-300">
                                <TimeIcon className="w-3 h-3" /> {timeContext.badge}
                            </span>
                        )}
                    </div>
                    <h1 className="text-lg font-bold mt-1 tracking-tight">
                        {verified ? `Welcome, ${guestName} • Room ${room.room_number}` : `Room ${room.room_number} • Digital Concierge`}
                    </h1>
                    {verified && (
                        <button
                            onClick={timeContext.action}
                            className="mt-3 w-full text-left bg-slate-800/90 hover:bg-slate-800 border border-slate-700 rounded px-3.5 py-2.5 flex items-center justify-between transition"
                        >
                            <div>
                                <div className="text-xs font-bold text-white">{timeContext.ctaTitle}</div>
                                <div className="text-[11px] text-slate-300">{timeContext.ctaSubtitle}</div>
                            </div>
                            <span className="px-2.5 py-1 bg-amber-500 text-slate-950 text-[11px] font-bold rounded">
                                Open
                            </span>
                        </button>
                    )}
                </div>

                {/* Live Order & Request Tracker Banner */}
                {verified && trackedRequest && (
                    <div className="bg-amber-50 border-b border-amber-200 px-4 py-3">
                        <div className="flex items-center justify-between text-[11px] font-bold text-amber-900 mb-2">
                            <span>
                                Live Tracker · {trackedRequest.type.toUpperCase()}
                                {trackedRequest.kot_number ? ` (${trackedRequest.kot_number})` : ''}
                            </span>
                            <span className="text-amber-700">
                                {activeServiceRequests.length > 1 ? `+${activeServiceRequests.length - 1} more` : 'Active'}
                            </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                            {stepperSteps.map((step, idx) => {
                                const done = idx <= activeStepIndex;
                                return (
                                    <div key={step.key} className="space-y-1">
                                        <div className={`h-1.5 rounded-full ${done ? 'bg-amber-500' : 'bg-amber-200'}`} />
                                        <div className={`text-[10px] font-semibold leading-tight ${done ? 'text-slate-900' : 'text-slate-400'}`}>
                                            {step.label}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {liveToast && (
                    <div className="mx-4 mt-3 px-3 py-2 bg-slate-900 text-white text-xs font-semibold rounded flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                            <Bell className="w-3.5 h-3.5 text-amber-400" /> {liveToast}
                        </span>
                        <button onClick={() => setLiveToast(null)} className="text-slate-400">
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}

                {props.flash?.success && (
                    <div className="mx-4 mt-3 px-3 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded">
                        {props.flash.success}
                    </div>
                )}

                {verified && !pushEnabled && props.vapidPublicKey && (
                    <div className="mx-4 mt-3 p-3 bg-sky-50 border border-sky-200 rounded flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-sky-900 font-medium">
                            <Bell className="w-4 h-4 text-sky-600 shrink-0" />
                            <span>Notify me when my food or request is on the way</span>
                        </div>
                        <button
                            onClick={enableGuestPush}
                            className="px-2.5 py-1.5 bg-sky-600 text-white font-bold rounded shrink-0"
                        >
                            Enable
                        </button>
                    </div>
                )}

                {verified && !pwaBannerDismissed && (deferredPrompt || isIosSafari()) && (
                    <div className="mx-4 mt-2.5 p-2.5 bg-amber-50 border border-amber-200 rounded flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 text-amber-950 font-semibold">
                            <Download className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>Save {branch?.name} App to Phone</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                onClick={handleInstallPwa}
                                className="px-2.5 py-1 bg-slate-900 text-white font-bold rounded"
                            >
                                Install
                            </button>
                            <button onClick={() => setPwaBannerDismissed(true)} className="text-slate-400 p-0.5">
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                )}

                {!hasActiveGuest ? (
                    <div className="p-6 text-center text-sm text-slate-600 my-auto space-y-2">
                        <div className="font-bold text-slate-900">Room {room.room_number} is Ready</div>
                        <p className="text-xs text-slate-500">
                            No active check-in found. Please contact Reception ({branch?.phone || 'Front Desk'}).
                        </p>
                    </div>
                ) : !verified ? (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            pinForm.post(`/g/room/${room.id}/verify`);
                        }}
                        className="p-6 space-y-4 my-auto"
                    >
                        <div className="text-center space-y-1">
                            <h2 className="text-base font-bold text-slate-900">Verify Your Stay</h2>
                            <p className="text-xs text-slate-500">
                                Enter the last 4 digits of your registered mobile number to unlock Room {room.room_number} services.
                            </p>
                        </div>
                        <input
                            type="password"
                            maxLength={4}
                            placeholder="••••"
                            value={pinForm.data.pin}
                            onChange={(e) => pinForm.setData('pin', e.target.value)}
                            className="w-full text-center text-2xl tracking-[0.5em] font-mono py-3 border border-slate-300 rounded focus:outline-none focus:border-slate-900"
                            required
                        />
                        {pinForm.errors.pin && <div className="text-xs text-rose-600 text-center">{pinForm.errors.pin}</div>}
                        <button type="submit" className="w-full py-3 bg-slate-900 text-white text-sm font-semibold rounded">
                            Unlock Room Portal
                        </button>
                    </form>
                ) : (
                    <div className="flex-1 flex flex-col">
                        {/* Navigation Tabs */}
                        <div className="grid grid-cols-4 border-b border-slate-200 bg-white sticky top-0 z-10 text-[11px] font-semibold">
                            <button
                                onClick={() => setTab('home')}
                                className={`py-2.5 flex flex-col items-center gap-0.5 ${
                                    tab === 'home' ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-500'
                                }`}
                            >
                                <BedDouble className="w-4 h-4" /> Home
                            </button>
                            <button
                                onClick={() => setTab('food')}
                                className={`py-2.5 flex flex-col items-center gap-0.5 ${
                                    tab === 'food' ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-500'
                                }`}
                            >
                                <Utensils className="w-4 h-4" /> Dining
                            </button>
                            <button
                                onClick={() => setTab('amenities')}
                                className={`py-2.5 flex flex-col items-center gap-0.5 ${
                                    tab === 'amenities' ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-500'
                                }`}
                            >
                                <Sparkles className="w-4 h-4" /> Amenities
                            </button>
                            <button
                                onClick={() => setTab('info')}
                                className={`py-2.5 flex flex-col items-center gap-0.5 ${
                                    tab === 'info' ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-500'
                                }`}
                            >
                                <Compass className="w-4 h-4" /> Local Info
                            </button>
                        </div>

                        <div className="p-4 space-y-4 text-xs flex-1">
                            {/* HOME TAB */}
                            {tab === 'home' && (
                                <>
                                    {/* Digital DND / Clean My Room Toggle */}
                                    <div className="border border-slate-200 rounded p-3.5 bg-white space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-slate-900">Room Housekeeping Status</span>
                                            <StatusBadge
                                                status={
                                                    room.housekeeping_preference === 'dnd'
                                                        ? 'occupied'
                                                        : room.housekeeping_preference === 'clean_requested'
                                                          ? 'reserved'
                                                          : 'available'
                                                }
                                                label={
                                                    room.housekeeping_preference === 'dnd'
                                                        ? 'Do Not Disturb'
                                                        : room.housekeeping_preference === 'clean_requested'
                                                          ? 'Clean Room Requested'
                                                          : 'Normal'
                                                }
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                onClick={() => setHkPref(room.housekeeping_preference === 'dnd' ? 'normal' : 'dnd')}
                                                className={`py-2.5 px-3 rounded border font-semibold flex items-center justify-center gap-1.5 transition ${
                                                    room.housekeeping_preference === 'dnd'
                                                        ? 'bg-rose-600 text-white border-rose-600'
                                                        : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                                                }`}
                                            >
                                                <BellOff className="w-3.5 h-3.5" /> Do Not Disturb
                                            </button>
                                            <button
                                                onClick={() =>
                                                    setHkPref(room.housekeeping_preference === 'clean_requested' ? 'normal' : 'clean_requested')
                                                }
                                                className={`py-2.5 px-3 rounded border font-semibold flex items-center justify-center gap-1.5 transition ${
                                                    room.housekeeping_preference === 'clean_requested'
                                                        ? 'bg-amber-500 text-slate-950 border-amber-500'
                                                        : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                                                }`}
                                            >
                                                <Sparkles className="w-3.5 h-3.5" /> Please Clean Room
                                            </button>
                                        </div>
                                    </div>

                                    {/* 1-Tap Wi-Fi Card with Expandable QR */}
                                    <div className="border border-slate-200 rounded p-3.5 bg-slate-50 space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded bg-sky-100 text-sky-700 flex items-center justify-center">
                                                    <Wifi className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-900">{branch?.wifi_ssid || 'Hotel Guest Wi-Fi'}</div>
                                                    <div className="font-mono text-[11px] text-slate-500">
                                                        Password: {branch?.wifi_password || '—'}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    onClick={() => {
                                                        navigator.clipboard?.writeText(branch?.wifi_password ?? '');
                                                        setCopiedWifi(true);
                                                        setTimeout(() => setCopiedWifi(false), 2000);
                                                    }}
                                                    className="px-2.5 py-1.5 bg-slate-900 text-white rounded font-semibold flex items-center gap-1"
                                                >
                                                    {copiedWifi ? <Check className="w-3.5 h-3.5" /> : 'Copy'}
                                                </button>
                                                <button
                                                    onClick={() => setShowWifiQr((v) => !v)}
                                                    className="px-2 py-1.5 bg-white border border-slate-300 rounded font-semibold text-slate-700 flex items-center gap-1"
                                                    title="Show Wi-Fi QR Code"
                                                >
                                                    <QrCode className="w-3.5 h-3.5" />
                                                    {showWifiQr ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                                </button>
                                            </div>
                                        </div>
                                        {showWifiQr && (
                                            <div className="pt-2 border-t border-slate-200 flex flex-col items-center gap-2 bg-white p-3 rounded">
                                                <QRCodeSVG value={wifiQrString} size={136} />
                                                <div className="text-[11px] text-slate-500 text-center">
                                                    Scan with your laptop or tablet camera to auto-connect
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Concierge Action Cards: Late Check-out & Cab */}
                                    <div className="grid grid-cols-2 gap-2.5">
                                        <button
                                            onClick={() => setLateCheckoutOpen(true)}
                                            className="p-3.5 border border-slate-200 rounded bg-white hover:border-slate-400 text-left space-y-1.5 transition"
                                        >
                                            <Clock className="w-5 h-5 text-amber-600" />
                                            <div className="font-bold text-slate-900">Late Check-out / Extend</div>
                                            <div className="text-[11px] text-slate-500">Request +2h, +4h or +1 night</div>
                                        </button>
                                        <button
                                            onClick={() => setCabModalOpen(true)}
                                            className="p-3.5 border border-slate-200 rounded bg-white hover:border-slate-400 text-left space-y-1.5 transition"
                                        >
                                            <Car className="w-5 h-5 text-sky-600" />
                                            <div className="font-bold text-slate-900">Book Cab / Travel Desk</div>
                                            <div className="text-[11px] text-slate-500">Airport, local hourly or outstation</div>
                                        </button>
                                    </div>

                                    {/* Recent Concierge & Service Requests */}
                                    {(conciergeRequests.length > 0 || requests.length > 0) && (
                                        <div className="border-t border-slate-200 pt-3 space-y-2">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                                Your Recent Requests
                                            </div>
                                            {conciergeRequests.slice(0, 3).map((cr: any) => (
                                                <div key={`cr-${cr.id}`} className="p-2.5 bg-slate-50 border border-slate-200 rounded flex items-center justify-between">
                                                    <div>
                                                        <div className="font-semibold text-slate-900 capitalize">
                                                            {cr.request_type.replace(/_/g, ' ')}
                                                        </div>
                                                        {cr.notes && <div className="text-[11px] text-slate-500">{cr.notes}</div>}
                                                    </div>
                                                    <StatusBadge status={cr.status} />
                                                </div>
                                            ))}
                                            {requests.slice(0, 3).map((r: any) => (
                                                <div key={`sr-${r.id}`} className="p-2.5 bg-slate-50 border border-slate-200 rounded flex items-center justify-between">
                                                    <div>
                                                        <div className="font-semibold text-slate-900 uppercase">
                                                            {r.type.replace('_', ' ')} {r.kot_number ? `(${r.kot_number})` : ''}
                                                        </div>
                                                        <div className="text-[11px] text-slate-500">
                                                            {(r.items ?? []).map((i: any) => `${i.qty}× ${i.name}`).join(', ')}
                                                        </div>
                                                    </div>
                                                    <StatusBadge status={r.status} />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}

                            {/* FOOD / DINING TAB */}
                            {tab === 'food' && (
                                <>
                                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                                        {categories.map((cat: any) => (
                                            <button
                                                key={cat}
                                                onClick={() => setFoodFilter(cat)}
                                                className={`px-3 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap ${
                                                    foodFilter === cat
                                                        ? 'bg-slate-900 text-white border-slate-900'
                                                        : 'bg-white text-slate-600 border-slate-200'
                                                }`}
                                            >
                                                {cat}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="space-y-2.5">
                                        {filteredMenu.map((m: any) => (
                                            <div key={m.id} className="p-3 border border-slate-200 rounded flex items-center justify-between bg-white">
                                                <div>
                                                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                                        <span className={`w-2 h-2 rounded-full ${m.is_veg ? 'bg-emerald-600' : 'bg-rose-600'}`} />
                                                        {m.name}
                                                    </div>
                                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                                        {m.category} · ₹{m.price}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => addToCart(m.id, -1)}
                                                        className="w-7 h-7 border border-slate-300 rounded font-bold flex items-center justify-center"
                                                    >
                                                        -
                                                    </button>
                                                    <span className="w-4 text-center font-bold">{cart[m.id] ?? 0}</span>
                                                    <button
                                                        onClick={() => addToCart(m.id, 1)}
                                                        className="w-7 h-7 bg-slate-900 text-white rounded font-bold flex items-center justify-center"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    {cartItems.length > 0 && (
                                        <button
                                            onClick={submitFoodOrder}
                                            className="w-full py-3 bg-slate-900 text-white font-bold rounded shadow-lg flex items-center justify-center gap-2"
                                        >
                                            <ShoppingBag className="w-4 h-4" />
                                            Place Order (₹{cartTotal}) — Add to Room Bill
                                        </button>
                                    )}
                                </>
                            )}

                            {/* VISUAL QUICK-TAP AMENITY GRID TAB */}
                            {tab === 'amenities' && (
                                <>
                                    <div className="text-[11px] text-slate-500">
                                        Tap `+` to select complimentary room amenities and submit all in one tap.
                                    </div>
                                    <div className="grid grid-cols-2 gap-2.5">
                                        {amenities.map((a: any) => {
                                            const Icon = getAmenityIcon(a.name);
                                            const qty = amenityCart[a.id] ?? 0;
                                            return (
                                                <div
                                                    key={a.id}
                                                    className={`p-3 border rounded flex flex-col justify-between gap-2.5 transition ${
                                                        qty > 0 ? 'border-slate-900 bg-slate-50' : 'border-slate-200 bg-white'
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between">
                                                        <div className="w-8 h-8 rounded bg-slate-100 text-slate-800 flex items-center justify-center">
                                                            <Icon className="w-4 h-4" />
                                                        </div>
                                                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                            {a.is_free ? 'Free' : `₹${a.price}`}
                                                        </span>
                                                    </div>
                                                    <div className="font-bold text-slate-900 text-xs">{a.name}</div>
                                                    <div className="flex items-center justify-between border border-slate-200 rounded bg-white px-1.5 py-1">
                                                        <button
                                                            onClick={() => addAmenityQty(a.id, -1)}
                                                            className="w-6 h-6 rounded hover:bg-slate-100 font-bold"
                                                        >
                                                            -
                                                        </button>
                                                        <span className="font-mono font-bold text-xs">{qty}</span>
                                                        <button
                                                            onClick={() => addAmenityQty(a.id, 1)}
                                                            className="w-6 h-6 rounded bg-slate-900 text-white font-bold"
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    {totalAmenityCount > 0 && (
                                        <button
                                            onClick={submitAmenityOrder}
                                            className="w-full py-3 bg-slate-900 text-white font-bold rounded shadow-lg"
                                        >
                                            Submit {totalAmenityCount} Selected Item{totalAmenityCount > 1 ? 's' : ''}
                                        </button>
                                    )}
                                </>
                            )}

                            {/* HOTEL & LOCAL INFO TAB */}
                            {tab === 'info' && (
                                <div className="space-y-4">
                                    {/* 1-Tap Reception & Urgent Medical Assistance */}
                                    <div className="grid grid-cols-1 gap-2.5">
                                        <a
                                            href={`tel:${branch?.phone ?? ''}`}
                                            className="w-full py-3 px-4 bg-slate-900 text-white font-bold rounded flex items-center justify-center gap-2"
                                        >
                                            <PhoneCall className="w-4 h-4 text-amber-400" />
                                            1-Tap Call Reception ({branch?.phone || 'Front Desk'})
                                        </a>
                                        <button
                                            onClick={() => setUrgentConfirmOpen(true)}
                                            className="w-full py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded flex items-center justify-center gap-2"
                                        >
                                            <AlertTriangle className="w-4 h-4" />
                                            Urgent / Medical Assistance
                                        </button>
                                    </div>

                                    {/* Hotel Timings */}
                                    <div className="border border-slate-200 rounded p-3 bg-slate-50 grid grid-cols-2 gap-2 text-center">
                                        <div>
                                            <div className="text-[10px] uppercase text-slate-500 font-semibold">Check-in</div>
                                            <div className="font-bold text-slate-900 font-mono">{branch?.checkin_time || '12:00'}</div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] uppercase text-slate-500 font-semibold">Check-out</div>
                                            <div className="font-bold text-slate-900 font-mono">{branch?.checkout_time || '11:00'}</div>
                                        </div>
                                    </div>

                                    {/* Nearby Essentials */}
                                    <div className="space-y-2">
                                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                            Curated Nearby Essentials
                                        </div>
                                        {localEssentials.map((spot: any, idx: number) => (
                                            <div key={idx} className="p-3 border border-slate-200 rounded bg-white flex items-start gap-2.5">
                                                <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                                <div className="flex-1">
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-bold text-slate-900">{spot.name}</span>
                                                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                                            {spot.category}
                                                        </span>
                                                    </div>
                                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                                        {spot.distance} · {spot.note}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Sticky Live Folio Summary Pill */}
                        {liveBill && (
                            <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-20 pointer-events-none">
                                <button
                                    onClick={() => setFolioModalOpen(true)}
                                    className="pointer-events-auto w-full bg-slate-900 text-white px-4 py-2.5 rounded-full shadow-lg border border-slate-700 flex items-center justify-between text-xs"
                                >
                                    <span className="flex items-center gap-2 font-semibold">
                                        <Receipt className="w-4 h-4 text-amber-400" />
                                        Running Room Bill
                                    </span>
                                    <span className="font-mono font-bold text-sm text-amber-400">
                                        ₹{Number(liveBill.balance ?? 0).toLocaleString('en-IN')} →
                                    </span>
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Itemized Folio Breakdown Modal */}
            {folioModalOpen && liveBill && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <div className="bg-white w-full max-w-md rounded-t-lg sm:rounded-md border border-slate-200 shadow-xl max-h-[80vh] flex flex-col">
                        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                            <span className="font-bold text-sm text-slate-900">Itemized Room Folio</span>
                            <button onClick={() => setFolioModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-4 overflow-y-auto space-y-2 text-xs">
                            {liveBill.charges.map((c: any) => (
                                <div key={c.id} className="flex justify-between py-1.5 border-b border-slate-100">
                                    <div>
                                        <div className="font-semibold text-slate-900">{c.description}</div>
                                        <div className="text-[10px] text-slate-400 uppercase">{c.category}</div>
                                    </div>
                                    <span className="font-mono font-semibold">₹{c.total_amount}</span>
                                </div>
                            ))}
                            <div className="pt-2 space-y-1">
                                <div className="flex justify-between text-slate-600">
                                    <span>Total Billed</span>
                                    <span className="font-mono">₹{liveBill.total}</span>
                                </div>
                                <div className="flex justify-between text-emerald-700">
                                    <span>Paid / Advance</span>
                                    <span className="font-mono">- ₹{liveBill.paid}</span>
                                </div>
                                <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t">
                                    <span>Balance Due</span>
                                    <span className="font-mono text-rose-600">₹{liveBill.balance}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Express Late Check-out / Stay Extension Modal */}
            {lateCheckoutOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
                    <form onSubmit={submitLateCheckout} className="bg-white w-full max-w-sm rounded-md border border-slate-200 shadow-xl p-4 space-y-3 text-xs">
                        <div className="flex items-center justify-between border-b pb-2">
                            <span className="font-bold text-sm text-slate-900">Late Check-out / Extend Stay</span>
                            <button type="button" onClick={() => setLateCheckoutOpen(false)}>
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        </div>
                        <div className="space-y-2">
                            {[
                                {
                                    id: 'late_checkout_2h',
                                    title: '2-Hour Late Check-out',
                                    fee: `₹${branch?.late_checkout_2h_fee ?? 500}`,
                                },
                                {
                                    id: 'late_checkout_4h',
                                    title: '4-Hour Late Check-out',
                                    fee: `₹${branch?.late_checkout_4h_fee ?? 1000}`,
                                },
                                {
                                    id: 'extend_stay',
                                    title: 'Extend Stay (+1 Night)',
                                    fee: 'Room Tariff',
                                },
                            ].map((opt) => (
                                <label
                                    key={opt.id}
                                    className={`flex items-center justify-between p-2.5 border rounded cursor-pointer ${
                                        lateChoice === opt.id ? 'border-slate-900 bg-slate-50 font-semibold' : 'border-slate-200'
                                    }`}
                                >
                                    <span className="flex items-center gap-2">
                                        <input
                                            type="radio"
                                            checked={lateChoice === opt.id}
                                            onChange={() => setLateChoice(opt.id as any)}
                                        />
                                        {opt.title}
                                    </span>
                                    <span className="font-mono text-slate-700">{opt.fee}</span>
                                </label>
                            ))}
                        </div>
                        <textarea
                            placeholder="Optional note for Front Desk..."
                            value={lateNotes}
                            onChange={(e) => setLateNotes(e.target.value)}
                            className="w-full px-2.5 py-2 border border-slate-300 rounded"
                            rows={2}
                        />
                        <button type="submit" className="w-full py-2.5 bg-slate-900 text-white font-bold rounded">
                            Send Request to Front Desk
                        </button>
                    </form>
                </div>
            )}

            {/* Cab & Local Sightseeing Modal */}
            {cabModalOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
                    <form onSubmit={submitCabRequest} className="bg-white w-full max-w-sm rounded-md border border-slate-200 shadow-xl p-4 space-y-3 text-xs">
                        <div className="flex items-center justify-between border-b pb-2">
                            <span className="font-bold text-sm text-slate-900">Book Cab / Travel Desk</span>
                            <button type="button" onClick={() => setCabModalOpen(false)}>
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Service Type</label>
                            <select value={cabType} onChange={(e) => setCabType(e.target.value)} className="w-full px-2.5 py-2 border rounded">
                                <option value="Airport / Station Transfer">Airport / Station Transfer</option>
                                <option value="Local Hourly Rental">Local Hourly Rental (Sightseeing)</option>
                                <option value="Outstation Cab">Outstation Cab</option>
                            </select>
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Pickup Time</label>
                            <input
                                type="time"
                                value={cabPickupTime}
                                onChange={(e) => setCabPickupTime(e.target.value)}
                                className="w-full px-2.5 py-2 border rounded"
                                required
                            />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Destination / Drop Location</label>
                            <input
                                type="text"
                                placeholder="e.g., Jaipur Airport T2"
                                value={cabDestination}
                                onChange={(e) => setCabDestination(e.target.value)}
                                className="w-full px-2.5 py-2 border rounded"
                            />
                        </div>
                        <button type="submit" className="w-full py-2.5 bg-slate-900 text-white font-bold rounded">
                            Request Cab from Travel Desk
                        </button>
                    </form>
                </div>
            )}

            {/* Urgent / Medical Assistance Confirmation Modal */}
            {urgentConfirmOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-sm rounded-md border border-rose-300 shadow-xl p-4 space-y-3 text-xs">
                        <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
                            <AlertTriangle className="w-5 h-5" /> Urgent / Medical Assistance
                        </div>
                        <p className="text-slate-600">
                            This will immediately trigger a high-priority alert banner on the Front Desk & Duty Manager screen for Room {room.room_number}.
                        </p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setUrgentConfirmOpen(false)}
                                className="flex-1 py-2 border border-slate-300 rounded font-semibold"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={triggerUrgentAlert}
                                className="flex-1 py-2 bg-rose-600 text-white rounded font-bold"
                            >
                                Send Urgent Alert
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* iOS Safari Add to Home Screen Guide */}
            {showIosGuide && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end justify-center p-4">
                    <div className="bg-white w-full max-w-md rounded-lg border border-slate-200 shadow-xl p-4 space-y-3 text-xs">
                        <div className="flex items-center justify-between border-b pb-2">
                            <span className="font-bold text-sm text-slate-900">Save {branch?.name} to Home Screen</span>
                            <button onClick={() => setShowIosGuide(false)}>
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        </div>
                        <div className="space-y-2 text-slate-700">
                            <p className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold">1</span>
                                Tap the <Share className="w-4 h-4 inline text-sky-600" /> <strong>Share</strong> icon in Safari&apos;s bottom bar.
                            </p>
                            <p className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold">2</span>
                                Scroll down and tap <strong>Add to Home Screen</strong>.
                            </p>
                        </div>
                        <button onClick={() => setShowIosGuide(false)} className="w-full py-2 bg-slate-900 text-white font-bold rounded">
                            Got It
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
