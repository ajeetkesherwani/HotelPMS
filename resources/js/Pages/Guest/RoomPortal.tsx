import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { QRCodeSVG } from 'qrcode.react';
import { GallerySlider } from '@/Components/GallerySlider';
import { SocialLinksBar } from '@/Components/SocialLinksBar';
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
    PhoneCall,
    QrCode,
    Receipt,
    Share,
    ShoppingBag,
    Sparkles,
    Utensils,
    Wifi,
    X,
} from 'lucide-react';

type TabType = 'home' | 'food' | 'facilities' | 'info';

export default function RoomPortal({
    room,
    branch,
    verified,
    hasActiveGuest,
    checkedOutBooking = null,
    offers = [],
    promoOptIn = true,
    guestName,
    bookingId,
    checkOutDate,
    menuItems = [],
    amenities = [],
    requests = [],
    conciergeRequests = [],
    localEssentials = [],
    mealPlan = 'EP',
    facilities = [],
    galleryImages = [],
    liveBill,
}: any) {
    const { props } = usePage<{ flash?: { success?: string }; vapidPublicKey?: string }>();
    const [tab, setTab] = useState<TabType>('home');
    const [foodFilter, setFoodFilter] = useState<string>('All');
    const [cart, setCart] = useState<Record<number, number>>({});
    const [amenityCart, setAmenityCart] = useState<Record<number, number>>({});
    const [copiedWifi, setCopiedWifi] = useState(false);
    const [wifiModalOpen, setWifiModalOpen] = useState(false);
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
    const [expandedBuffetId, setExpandedBuffetId] = useState<number | null>(null);
    const [facilitySlotTarget, setFacilitySlotTarget] = useState<any>(null);
    const [slotTime, setSlotTime] = useState('18:00');
    const [slotGuests, setSlotGuests] = useState(2);

    const isBuffetIncludedInPlan = (tag?: string) => {
        if (!tag || tag === 'NONE') return false;
        if (mealPlan === 'AP') return ['BREAKFAST', 'LUNCH', 'DINNER'].includes(tag);
        if (mealPlan === 'MAP') return ['BREAKFAST', 'DINNER'].includes(tag);
        if (mealPlan === 'CP') return tag === 'BREAKFAST';
        return false;
    };

    const isServingNow = (start?: string, end?: string) => {
        if (!start || !end) return false;
        const now = new Date();
        const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        return hhmm >= start && hhmm <= end;
    };

    const buffetItems = useMemo(() => menuItems.filter((m: any) => m.item_type === 'BUFFET'), [menuItems]);
    const alaCarteItems = useMemo(() => menuItems.filter((m: any) => m.item_type !== 'BUFFET'), [menuItems]);

    const pinForm = useForm({ pin: '' });

    const [liveServiceRequests, setLiveServiceRequests] = useState<any[]>(requests);
    const [liveConciergeRequests, setLiveConciergeRequests] = useState<any[]>(conciergeRequests);
    const [liveHkPref, setLiveHkPref] = useState<string>(room.housekeeping_preference ?? 'normal');

    useEffect(() => { setLiveServiceRequests(requests); }, [requests]);
    useEffect(() => { setLiveConciergeRequests(conciergeRequests); }, [conciergeRequests]);
    useEffect(() => { setLiveHkPref(room.housekeeping_preference ?? 'normal'); }, [room.housekeeping_preference]);

    useEffect(() => {
        const handler = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };
        window.addEventListener('beforeinstallprompt', handler);
        return () => window.removeEventListener('beforeinstallprompt', handler);
    }, []);

    useEffect(() => {
        if (!verified) return;
        const poll = async () => {
            try {
                const res = await fetch(`/g/room/${room.id}/realtime-status`);
                if (!res.ok) return;
                const data = await res.json();
                if (Array.isArray(data.serviceRequests)) {
                    for (const sr of data.serviceRequests) {
                        const prev = statusMapRef.current[`sr_${sr.id}`];
                        if (prev && prev !== sr.status) {
                            const msg = sr.status === 'on_the_way'
                                ? `Your ${sr.type} order is on the way!`
                                : sr.status === 'in_progress'
                                ? `Your ${sr.type} request is being prepared.`
                                : sr.status === 'delivered' || sr.status === 'done'
                                ? `Your ${sr.type} order has been delivered.`
                                : null;
                            if (msg) {
                                setLiveToast(msg);
                                setTimeout(() => setLiveToast(null), 5000);
                            }
                        }
                        statusMapRef.current[`sr_${sr.id}`] = sr.status;
                    }
                    setLiveServiceRequests(data.serviceRequests);
                }
                if (Array.isArray(data.conciergeRequests)) {
                    setLiveConciergeRequests(data.conciergeRequests);
                }
                if (data.housekeeping_preference) {
                    setLiveHkPref(data.housekeeping_preference);
                }
            } catch {
                // ignore
            }
        };
        poll();
        const timer = setInterval(poll, 10000);
        return () => clearInterval(timer);
    }, [verified, room.id]);

    const enableGuestPush = async () => {
        const key = props.vapidPublicKey;
        if (!key) return;
        const ok = await registerAndSubscribePush(
            `/g/room/${room.id}/push-subscribe`,
            key,
            { booking_id: bookingId, promo_opt_in: true }
        );
        if (ok) {
            localStorage.setItem(`atithi_guest_push_${room.id}`, '1');
            setPushEnabled(true);
            setLiveToast('Live room alerts enabled!');
            setTimeout(() => setLiveToast(null), 4000);
        }
    };

    const handleInstallApp = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            await deferredPrompt.userChoice;
            setDeferredPrompt(null);
            const csrf = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content;
            fetch('/g/pwa/installed', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}) },
                body: JSON.stringify({ booking_id: bookingId }),
            }).catch(() => {});
            setPwaBannerDismissed(true);
        } else if (isIosSafari()) {
            setShowIosGuide(true);
        }
    };

    const categories = useMemo(
        () => ['All', ...Array.from(new Set(alaCarteItems.map((m: any) => m.category)))],
        [alaCarteItems]
    );

    const filteredMenu = useMemo(
        () => (foodFilter === 'All' ? alaCarteItems : alaCarteItems.filter((m: any) => m.category === foodFilter)),
        [alaCarteItems, foodFilter]
    );

    const addToCart = (id: number, delta: number) => {
        setCart((prev) => {
            const next = Math.max(0, (prev[id] ?? 0) + delta);
            const copy = { ...prev, [id]: next };
            if (next === 0) delete copy[id];
            return copy;
        });
    };

    const cartItems = Object.entries(cart).map(([id, qty]) => {
        const item = menuItems.find((m: any) => m.id === Number(id));
        return item ? { name: item.name, qty, price: item.price } : null;
    }).filter(Boolean) as { name: string; qty: number; price: number }[];
    const cartTotal = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);
    const totalCartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);

    const addAmenityQty = (id: number, delta: number) => {
        setAmenityCart((prev) => {
            const next = Math.max(0, (prev[id] ?? 0) + delta);
            const copy = { ...prev, [id]: next };
            if (next === 0) delete copy[id];
            return copy;
        });
    };

    const amenityOrderItems = Object.entries(amenityCart).map(([id, qty]) => {
        const item = amenities.find((a: any) => a.id === Number(id));
        return item ? { name: item.name, qty, price: item.is_free ? 0 : Number(item.price || 0) } : null;
    }).filter(Boolean) as { name: string; qty: number; price: number }[];
    const totalAmenityCount = amenityOrderItems.reduce((sum, i) => sum + i.qty, 0);

    const submitFoodOrder = () => {
        if (cartItems.length === 0) return;
        router.post(`/g/room/${room.id}/request`, { type: 'food', items: cartItems }, { onSuccess: () => setCart({}) });
    };

    const submitAmenityOrder = () => {
        if (amenityOrderItems.length === 0) return;
        router.post(`/g/room/${room.id}/request`, { type: 'amenity', items: amenityOrderItems }, { onSuccess: () => setAmenityCart({}) });
    };

    const toggleHousekeepingPref = (pref: 'dnd' | 'clean_requested') => {
        const next = liveHkPref === pref ? 'normal' : pref;
        setLiveHkPref(next);
        router.post(`/g/room/${room.id}/housekeeping-preference`, { preference: next }, { preserveScroll: true });
    };

    const submitLateCheckout = () => {
        router.post(`/g/room/${room.id}/concierge`, { request_type: lateChoice, notes: lateNotes }, {
            onSuccess: () => { setLateCheckoutOpen(false); setLateNotes(''); },
        });
    };

    const submitCabRequest = () => {
        router.post(`/g/room/${room.id}/concierge`, {
            request_type: 'cab',
            notes: `${cabType} · Pickup: ${cabPickupTime}${cabDestination ? ` · To: ${cabDestination}` : ''}`,
        }, { onSuccess: () => { setCabModalOpen(false); setCabDestination(''); } });
    };

    const triggerUrgentAlert = () => {
        router.post(`/g/room/${room.id}/concierge`, {
            request_type: 'urgent_assistance',
            notes: 'Guest pressed Urgent / Medical Assistance button from Room QR.',
        }, { onSuccess: () => setUrgentConfirmOpen(false) });
    };

    const activeServiceRequests = useMemo(
        () => liveServiceRequests.filter((r: any) => r.status !== 'done'),
        [liveServiceRequests]
    );
    const trackedRequest = activeServiceRequests[0] ?? null;

    const wifiQrString = `WIFI:T:WPA;S:${branch?.wifi_ssid ?? ''};P:${branch?.wifi_password ?? ''};;`;

    const greeting = useMemo(() => {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 12) return 'Good Morning';
        if (hour >= 12 && hour < 17) return 'Good Afternoon';
        return 'Good Evening';
    }, []);

    const stepperSteps = [
        { key: 'new', label: 'Received' },
        { key: 'in_progress', label: 'Preparing' },
        { key: 'on_the_way', label: 'On the Way' },
    ];
    const activeStepIndex = trackedRequest
        ? Math.max(0, stepperSteps.findIndex((s) => s.key === trackedRequest.status))
        : -1;

    const getAmenityIcon = (name: string) => {
        const lower = name.toLowerCase();
        if (lower.includes('water') || lower.includes('bottle')) return Droplets;
        if (lower.includes('towel') || lower.includes('bath')) return Bath;
        if (lower.includes('pillow') || lower.includes('bed')) return BedDouble;
        if (lower.includes('tea') || lower.includes('coffee')) return Coffee;
        return Sparkles;
    };

    const heroCoverUrl =
        galleryImages[0]?.image_url ||
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop';

    if (!hasActiveGuest && checkedOutBooking) {
        return <HotelHome branch={branch} pastBooking={checkedOutBooking} offers={offers} promoOptIn={promoOptIn} galleryImages={galleryImages} />;
    }

    return (
        <div className="min-h-screen bg-[#EFECE6] flex justify-center font-guest text-[#1C1917]">
            <Head title={`Room ${room.room_number} — ${branch?.name}`}>
                {branch?.code && <link rel="manifest" href={`/api/manifest/${branch.code}`} />}
                <meta name="theme-color" content="#1C1917" />
            </Head>

            <div className="w-full max-w-md bg-[#FAF8F5] min-h-screen flex flex-col relative pb-28 border-x border-[#E6E0D6]">
                {/* 1. Immersive Full-Bleed Hero Header */}
                <div className="relative h-[38vh] min-h-[260px] w-full overflow-hidden bg-[#1C1917]">
                    <img
                        src={heroCoverUrl}
                        alt={branch?.name}
                        className="absolute inset-0 w-full h-full object-cover opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#1C1917]/55 via-[#1C1917]/25 to-[#FAF8F5]" />

                    {/* Top Floating Frosted Bar */}
                    <div className="relative z-10 px-4 pt-4 flex items-center justify-between gap-2">
                        <div className="backdrop-blur-md bg-[#FAF8F5]/85 border border-[#E6E0D6] rounded-full pl-2 pr-3.5 py-1 flex items-center gap-2">
                            {branch?.logo_path ? (
                                <img src={branch.logo_path} alt="" className="w-6 h-6 rounded-full object-cover" />
                            ) : (
                                <div className="w-6 h-6 rounded-full bg-[#1C1917] text-[#FAF8F5] flex items-center justify-center font-editorial text-xs font-bold">
                                    {(branch?.name || 'H').charAt(0)}
                                </div>
                            )}
                            <span className="text-[11px] font-semibold tracking-wide text-[#1C1917] truncate max-w-[140px]">
                                {branch?.name}
                            </span>
                        </div>

                        {verified && (
                            <button
                                type="button"
                                onClick={() => setWifiModalOpen(true)}
                                className="backdrop-blur-md bg-[#FAF8F5]/85 border border-[#E6E0D6] rounded-full px-3 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#1C1917] active:scale-[0.98] transition"
                            >
                                <Wifi className="w-3.5 h-3.5 text-[#B45309]" />
                                <span>Room {room.room_number} • Wi-Fi</span>
                            </button>
                        )}
                    </div>

                    {/* Bottom-Aligned Editorial Greeting */}
                    <div className="absolute bottom-4 left-5 right-5 z-10">
                        <div className="text-[10px] uppercase tracking-[0.22em] font-semibold text-[#57534E]">
                            In-Room Digital Concierge · Room {room.room_number}
                        </div>
                        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-tight mt-0.5">
                            {verified ? `${greeting}, ${guestName?.split(' ')[0]}` : `Welcome to Room ${room.room_number}`}
                        </h1>
                        {verified && checkOutDate && (
                            <div className="text-xs text-[#57534E] mt-1">
                                Check-out: <span className="font-medium text-[#1C1917]">{checkOutDate}, {branch?.checkout_time || '11:00 AM'}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Live Toast */}
                {liveToast && (
                    <div className="mx-4 mt-3 px-4 py-2.5 bg-[#1C1917] text-[#FAF8F5] text-xs font-medium rounded-xl flex items-center justify-between border border-[#B45309]/40">
                        <span>{liveToast}</span>
                        <button onClick={() => setLiveToast(null)} className="text-[#F59E0B] font-bold">✕</button>
                    </div>
                )}

                {props.flash?.success && (
                    <div className="mx-4 mt-3 px-4 py-2.5 bg-[#3F6212]/10 border border-[#3F6212]/30 text-[#3F6212] text-xs font-semibold rounded-xl">
                        {props.flash.success}
                    </div>
                )}

                {/* 2. Live Service Tracker (Dynamic Dark Espresso Pill Card) */}
                {verified && trackedRequest && (
                    <div className="mx-4 mt-3 bg-[#1C1917] text-[#FAF8F5] rounded-2xl p-4 space-y-3 border border-[#E6E0D6]/20">
                        <div className="flex items-center justify-between text-xs">
                            <div>
                                <div className="text-[10px] uppercase tracking-[0.18em] text-[#F59E0B] font-semibold">
                                    Live Service Tracker
                                </div>
                                <div className="font-semibold mt-0.5">
                                    {trackedRequest.type.replace('_', ' ').toUpperCase()}
                                    {trackedRequest.kot_number ? ` · ${trackedRequest.kot_number}` : ''}
                                </div>
                            </div>
                            <div className="text-right text-[11px] text-[#E6E0D6]">
                                <div>ETA ~{trackedRequest.sla_target_minutes || 20}m</div>
                                {trackedRequest.assignee?.name && (
                                    <div className="text-[#F59E0B] font-medium">{trackedRequest.assignee.name}</div>
                                )}
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            {stepperSteps.map((step, idx) => {
                                const done = idx <= activeStepIndex;
                                return (
                                    <div key={step.key} className="space-y-1.5">
                                        <div className={`h-1.5 rounded-full transition-all ${done ? 'bg-[#B45309] shadow-[0_0_8px_rgba(180,83,9,0.7)]' : 'bg-white/15'}`} />
                                        <div className={`text-[10px] font-medium ${done ? 'text-[#FAF8F5]' : 'text-white/40'}`}>
                                            {step.label}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Unverified PIN Gate */}
                {!hasActiveGuest ? (
                    <div className="p-8 text-center text-sm text-[#57534E] my-auto space-y-2">
                        <div className="font-editorial text-xl text-[#1C1917]">Room {room.room_number}</div>
                        <p>No active check-in found. Please contact Reception ({branch?.phone}).</p>
                    </div>
                ) : !verified ? (
                    <form
                        onSubmit={(e) => { e.preventDefault(); pinForm.post(`/g/room/${room.id}/verify`); }}
                        className="p-6 space-y-5 my-auto"
                    >
                        <div className="bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl p-6 space-y-4 text-center">
                            <div className="text-[10px] uppercase tracking-[0.2em] text-[#B45309] font-semibold">Private Access</div>
                            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">Verify Your Stay</h2>
                            <p className="text-xs text-[#57534E] leading-relaxed">
                                Enter the last 4 digits of your registered mobile number to unlock Room {room.room_number}.
                            </p>
                            <input
                                type="password"
                                inputMode="numeric"
                                maxLength={4}
                                placeholder="• • • •"
                                value={pinForm.data.pin}
                                onChange={(e) => pinForm.setData('pin', e.target.value)}
                                className="w-full text-center text-2xl tracking-[0.5em] py-3.5 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#B45309]"
                                required
                            />
                            {pinForm.errors.pin && <div className="text-xs text-[#991B1B] font-medium">{pinForm.errors.pin}</div>}
                            <button type="submit" className="w-full py-3.5 bg-[#B45309] text-[#FAF8F5] text-sm font-semibold rounded-full active:scale-[0.98] transition">
                                Unlock Concierge
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="flex-1 flex flex-col">
                        <div className="px-4 py-4 space-y-6 flex-1">
                            {/* HOME TAB */}
                            {tab === 'home' && (
                                <>
                                    {/* Push & PWA Install Banners */}
                                    {!pushEnabled && props.vapidPublicKey && (
                                        <div className="bg-[#F3EFEA] border border-[#E6E0D6] rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                                            <div className="text-xs">
                                                <div className="font-semibold text-[#1C1917]">Live Order Updates</div>
                                                <div className="text-[11px] text-[#57534E]">Instant alerts when your order is on the way</div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={enableGuestPush}
                                                className="px-3.5 py-1.5 bg-[#1C1917] text-[#FAF8F5] text-[11px] font-semibold rounded-full shrink-0 active:scale-[0.98]"
                                            >
                                                <Bell className="w-3 h-3 inline mr-1" /> Enable
                                            </button>
                                        </div>
                                    )}

                                    {!pwaBannerDismissed && (deferredPrompt || isIosSafari()) && (
                                        <div className="bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
                                            <div className="text-xs">
                                                <div className="font-semibold text-[#1C1917]">Save {branch?.name}</div>
                                                <div className="text-[11px] text-[#57534E]">Add to Home Screen for 1-tap access</div>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <button onClick={handleInstallApp} className="px-3 py-1.5 bg-[#B45309] text-[#FAF8F5] text-[11px] font-semibold rounded-full active:scale-[0.98]">
                                                    <Download className="w-3 h-3 inline mr-1" /> Install
                                                </button>
                                                <button onClick={() => setPwaBannerDismissed(true)} className="p-1 text-[#57534E]">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* 3. Tactile Bedside Room Mood Switch */}
                                    <div className="bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#57534E]">
                                                Room Status Switch
                                            </span>
                                            <span className="text-[11px] font-medium text-[#57534E]">
                                                {liveHkPref === 'dnd' ? 'Privacy Active' : liveHkPref === 'clean_requested' ? 'Cleaning Requested' : 'Standard'}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2.5 bg-[#F3EFEA] p-1.5 rounded-xl border border-[#E6E0D6]">
                                            <button
                                                type="button"
                                                onClick={() => toggleHousekeepingPref('dnd')}
                                                className={`py-3 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition active:scale-[0.98] ${
                                                    liveHkPref === 'dnd'
                                                        ? 'bg-[#991B1B] text-[#FAF8F5]'
                                                        : 'bg-transparent text-[#57534E]'
                                                }`}
                                            >
                                                <BellOff className="w-4 h-4" />
                                                Do Not Disturb
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => toggleHousekeepingPref('clean_requested')}
                                                className={`py-3 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition active:scale-[0.98] ${
                                                    liveHkPref === 'clean_requested'
                                                        ? 'bg-[#3F6212] text-[#FAF8F5]'
                                                        : 'bg-transparent text-[#57534E]'
                                                }`}
                                            >
                                                <Sparkles className="w-4 h-4" />
                                                Refresh My Room
                                            </button>
                                        </div>
                                    </div>

                                    {/* Horizontal Snap-Scroll 1-Tap Essentials */}
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">1-Tap Essentials</h2>
                                            <span className="text-[11px] text-[#3F6212] font-semibold">Complimentary</span>
                                        </div>
                                        <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1">
                                            {amenities.map((a: any) => {
                                                const Icon = getAmenityIcon(a.name);
                                                const qty = amenityCart[a.id] ?? 0;
                                                return (
                                                    <div
                                                        key={a.id}
                                                        className="min-w-[146px] snap-start bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl p-3.5 flex flex-col justify-between gap-3 shrink-0"
                                                    >
                                                        <div className="flex items-start justify-between">
                                                            <div className="w-8 h-8 rounded-full bg-[#F3EFEA] flex items-center justify-center text-[#1C1917]">
                                                                <Icon className="w-4 h-4" strokeWidth={1.6} />
                                                            </div>
                                                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#3F6212]/10 text-[#3F6212]">
                                                                {a.is_free ? 'Free' : `₹${a.price}`}
                                                            </span>
                                                        </div>
                                                        <div className="text-xs font-semibold text-[#1C1917] leading-snug">{a.name}</div>
                                                        <div className="flex items-center justify-between bg-[#FAF8F5] border border-[#E6E0D6] rounded-full px-1.5 py-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => addAmenityQty(a.id, -1)}
                                                                className="w-6 h-6 rounded-full font-bold text-[#57534E] active:scale-[0.95]"
                                                            >
                                                                -
                                                            </button>
                                                            <span className="text-xs font-semibold">{qty}</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => addAmenityQty(a.id, 1)}
                                                                className="w-6 h-6 rounded-full bg-[#1C1917] text-[#FAF8F5] font-bold active:scale-[0.95]"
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
                                                type="button"
                                                onClick={submitAmenityOrder}
                                                className="w-full py-3 bg-[#B45309] text-[#FAF8F5] text-xs font-semibold rounded-full active:scale-[0.98] transition"
                                            >
                                                Send {totalAmenityCount} Selected Essential{totalAmenityCount > 1 ? 's' : ''}
                                            </button>
                                        )}
                                    </div>

                                    {/* Concierge Services Strip */}
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setLateCheckoutOpen(true)}
                                            className="p-4 bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl text-left space-y-1.5 active:scale-[0.98] transition"
                                        >
                                            <Clock className="w-5 h-5 text-[#B45309]" strokeWidth={1.6} />
                                            <div className="font-semibold text-xs text-[#1C1917]">Late Check-out</div>
                                            <div className="text-[11px] text-[#57534E]">Request +2h, +4h or extend</div>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCabModalOpen(true)}
                                            className="p-4 bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl text-left space-y-1.5 active:scale-[0.98] transition"
                                        >
                                            <Car className="w-5 h-5 text-[#1C1917]" strokeWidth={1.6} />
                                            <div className="font-semibold text-xs text-[#1C1917]">Travel &amp; Cab Desk</div>
                                            <div className="text-[11px] text-[#57534E]">Airport or city transfer</div>
                                        </button>
                                    </div>

                                    {/* Property Lookbook Slider */}
                                    {galleryImages.length > 0 && (
                                        <div className="space-y-2.5">
                                            <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">Property Lookbook</h2>
                                            <GallerySlider images={galleryImages} />
                                        </div>
                                    )}
                                </>
                            )}

                            {/* 4. EDITORIAL DINING & LIVE BUFFET TAB */}
                            {tab === 'food' && (
                                <div className="space-y-5">
                                    {buffetItems.length > 0 && (
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">Today&apos;s Buffet &amp; Spreads</h2>
                                                <span className="text-[11px] font-medium text-[#57534E]">Plan: {mealPlan}</span>
                                            </div>
                                            {buffetItems.map((b: any) => {
                                                const servingNow = isServingNow(b.serving_start_time, b.serving_end_time);
                                                const included = isBuffetIncludedInPlan(b.meal_plan_tag);
                                                const expanded = expandedBuffetId === b.id;
                                                return (
                                                    <div key={b.id} className="bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl p-4 space-y-3">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div>
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <span className="font-editorial text-lg font-semibold text-[#1C1917]">{b.name}</span>
                                                                    {servingNow && (
                                                                        <span className="px-2 py-0.5 bg-[#3F6212] text-[#FAF8F5] text-[10px] font-semibold tracking-wider uppercase rounded-full">
                                                                            LIVE NOW
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="text-[11px] text-[#57534E] mt-0.5">
                                                                    {b.serving_start_time} – {b.serving_end_time}
                                                                    {b.meal_plan_tag && b.meal_plan_tag !== 'NONE' ? ` · ${b.meal_plan_tag}` : ''}
                                                                </div>
                                                            </div>
                                                            {included ? (
                                                                <span className="px-2.5 py-1 bg-[#3F6212]/10 text-[#3F6212] border border-[#3F6212]/25 rounded-full text-[10px] font-semibold text-right shrink-0">
                                                                    Included in Plan (₹0)
                                                                </span>
                                                            ) : (
                                                                <div className="text-right shrink-0">
                                                                    <div className="font-semibold text-sm text-[#1C1917]">₹{b.price}</div>
                                                                    {b.child_price && <div className="text-[10px] text-[#57534E]">Child ₹{b.child_price}</div>}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center justify-between">
                                                            <button
                                                                type="button"
                                                                onClick={() => setExpandedBuffetId(expanded ? null : b.id)}
                                                                className="text-xs font-semibold text-[#B45309] flex items-center gap-1"
                                                            >
                                                                {expanded ? 'Hide Included Spread' : 'View Included Spread'}
                                                                {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                                            </button>
                                                            {!included && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => addToCart(b.id, 1)}
                                                                    className="px-3.5 py-1.5 bg-[#1C1917] text-[#FAF8F5] text-xs font-semibold rounded-full active:scale-[0.98]"
                                                                >
                                                                    Add ({cart[b.id] ?? 0})
                                                                </button>
                                                            )}
                                                        </div>

                                                        {expanded && Array.isArray(b.included_items) && b.included_items.length > 0 && (
                                                            <div className="pt-2.5 border-t border-[#E6E0D6] flex flex-wrap gap-1.5">
                                                                {b.included_items.map((dish: string, idx: number) => (
                                                                    <span key={idx} className="px-2.5 py-1 bg-[#F3EFEA] border border-[#E6E0D6] rounded-full text-[11px] text-[#1C1917]">
                                                                        {dish}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    <div className="space-y-3">
                                        <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">In-Room Dining</h2>
                                        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                                            {categories.map((cat: any) => (
                                                <button
                                                    key={cat}
                                                    onClick={() => setFoodFilter(cat)}
                                                    className={`px-3.5 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap transition active:scale-[0.98] ${
                                                        foodFilter === cat
                                                            ? 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]'
                                                            : 'bg-[#FFFFFF] text-[#57534E] border-[#E6E0D6]'
                                                    }`}
                                                >
                                                    {cat}
                                                </button>
                                            ))}
                                        </div>

                                        <div className="bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl divide-y divide-[#E6E0D6]">
                                            {filteredMenu.map((m: any) => {
                                                const qty = cart[m.id] ?? 0;
                                                return (
                                                    <div key={m.id} className="p-4 flex items-center justify-between gap-3">
                                                        <div className="space-y-0.5">
                                                            <div className="font-semibold text-sm text-[#1C1917] flex items-center gap-2">
                                                                <span className={`w-2 h-2 rounded-full ${m.is_veg ? 'bg-[#3F6212]' : 'bg-[#991B1B]'}`} />
                                                                {m.name}
                                                            </div>
                                                            {m.description && <div className="text-[11px] text-[#57534E]">{m.description}</div>}
                                                            <div className="text-xs font-semibold text-[#1C1917] pt-0.5">₹{m.price}</div>
                                                        </div>
                                                        {qty === 0 ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => addToCart(m.id, 1)}
                                                                className="px-3.5 py-1.5 border border-[#1C1917] text-[#1C1917] hover:bg-[#1C1917] hover:text-[#FAF8F5] text-xs font-semibold rounded-full active:scale-[0.98] transition shrink-0"
                                                            >
                                                                Add +
                                                            </button>
                                                        ) : (
                                                            <div className="flex items-center gap-2 bg-[#F3EFEA] border border-[#E6E0D6] rounded-full px-2 py-1 shrink-0">
                                                                <button onClick={() => addToCart(m.id, -1)} className="w-5 h-5 font-bold">-</button>
                                                                <span className="text-xs font-bold w-4 text-center">{qty}</span>
                                                                <button onClick={() => addToCart(m.id, 1)} className="w-5 h-5 font-bold">+</button>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {cartItems.length > 0 && (
                                        <button
                                            onClick={submitFoodOrder}
                                            className="w-full py-3.5 bg-[#B45309] text-[#FAF8F5] text-xs font-semibold rounded-full active:scale-[0.98] transition"
                                        >
                                            <ShoppingBag className="w-4 h-4 inline mr-1.5" />
                                            Place Order ({totalCartCount} items · ₹{cartTotal})
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* 5. FACILITIES & LOOKBOOK TAB */}
                            {tab === 'facilities' && (
                                <div className="space-y-5">
                                    <div>
                                        <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">Hotel Facilities</h2>
                                        <p className="text-xs text-[#57534E]">Curated wellness, leisure &amp; dining spaces</p>
                                    </div>

                                    <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2">
                                        {facilities.length === 0 ? (
                                            <div className="w-full p-6 bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl text-center text-xs text-[#57534E]">
                                                No facilities are currently listed for this property.
                                            </div>
                                        ) : facilities.map((fac: any) => (
                                            <div
                                                key={fac.id}
                                                className="min-w-[230px] max-w-[230px] aspect-[4/5] snap-start relative rounded-2xl overflow-hidden border border-[#E6E0D6] bg-[#1C1917] shrink-0 flex flex-col justify-between"
                                            >
                                                {fac.image_url && (
                                                    <img src={fac.image_url} alt={fac.name} className="absolute inset-0 w-full h-full object-cover" />
                                                )}
                                                <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917] via-[#1C1917]/35 to-transparent" />

                                                <div className="relative z-10 p-3 flex justify-end">
                                                    <span className={`px-2.5 py-1 text-[10px] font-semibold rounded-full backdrop-blur-md ${
                                                        fac.access_type === 'FREE_FOR_GUESTS'
                                                            ? 'bg-[#3F6212]/90 text-[#FAF8F5]'
                                                            : 'bg-[#B45309]/90 text-[#FAF8F5]'
                                                    }`}>
                                                        {fac.access_type === 'FREE_FOR_GUESTS' ? 'Complimentary' : fac.price_label || 'Paid'}
                                                    </span>
                                                </div>

                                                <div className="relative z-10 p-4 text-[#FAF8F5] space-y-1.5">
                                                    <div className="font-editorial text-lg font-semibold leading-snug">{fac.name}</div>
                                                    <div className="text-[11px] text-[#E6E0D6]">{fac.open_time} – {fac.close_time}</div>
                                                    {fac.rules && <div className="text-[10px] text-[#F59E0B] line-clamp-2">{fac.rules}</div>}
                                                    {fac.action_type === 'REQUEST_SLOT_OR_TABLE' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setFacilitySlotTarget(fac)}
                                                            className="mt-1 w-full py-2 bg-[#FAF8F5] text-[#1C1917] text-[11px] font-semibold rounded-full active:scale-[0.98]"
                                                        >
                                                            Reserve Slot / Table
                                                        </button>
                                                    )}
                                                    {fac.action_type === 'OPEN_BAR_MENU' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setTab('food')}
                                                            className="mt-1 w-full py-2 bg-[#B45309] text-[#FAF8F5] text-[11px] font-semibold rounded-full active:scale-[0.98]"
                                                        >
                                                            View Dining Menu
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {galleryImages.length > 0 && (
                                        <div className="space-y-2.5 pt-2">
                                            <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">Property Lookbook</h3>
                                            <GallerySlider images={galleryImages} />
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* LOCAL INFO & ASSISTANCE TAB */}
                            {tab === 'info' && (
                                <div className="space-y-4">
                                    <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">Concierge &amp; Local Guide</h2>
                                    <div className="grid grid-cols-1 gap-2.5">
                                        {branch?.phone && (
                                            <a
                                                href={`tel:${branch.phone}`}
                                                className="p-4 bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl flex items-center justify-between active:scale-[0.98]"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-full bg-[#F3EFEA] flex items-center justify-center text-[#1C1917]">
                                                        <PhoneCall className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <div className="font-semibold text-xs text-[#1C1917]">Call Reception Desk</div>
                                                        <div className="text-[11px] text-[#57534E]">{branch.phone}</div>
                                                    </div>
                                                </div>
                                                <span className="text-xs font-semibold text-[#B45309]">Call →</span>
                                            </a>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => setUrgentConfirmOpen(true)}
                                            className="p-4 bg-[#991B1B]/10 border border-[#991B1B]/30 rounded-2xl flex items-center justify-between text-left active:scale-[0.98]"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-[#991B1B] text-[#FAF8F5] flex items-center justify-center">
                                                    <AlertTriangle className="w-4 h-4" />
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-xs text-[#991B1B]">Urgent / Medical Assistance</div>
                                                    <div className="text-[11px] text-[#991B1B]/80">Immediate alert to Front Desk &amp; Duty Manager</div>
                                                </div>
                                            </div>
                                            <span className="px-2.5 py-1 bg-[#991B1B] text-[#FAF8F5] text-[10px] font-bold rounded-full">SOS</span>
                                        </button>
                                    </div>

                                    <div className="space-y-2.5 pt-2">
                                        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#57534E]">
                                            Nearby Essentials
                                        </div>
                                        {localEssentials.map((spot: any, idx: number) => (
                                            <div key={idx} className="p-3.5 bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl flex items-start gap-3">
                                                <MapPin className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                                                <div className="flex-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-semibold text-xs text-[#1C1917]">{spot.name}</span>
                                                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F3EFEA] text-[#57534E]">
                                                            {spot.category}
                                                        </span>
                                                    </div>
                                                    <div className="text-[11px] text-[#57534E] mt-0.5">
                                                        {spot.distance} · {spot.note}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <SocialLinksBar branch={branch} />

                        {/* 6. Floating Frosted Glass Bottom Navigation Dock */}
                        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-30 pointer-events-none">
                            <div className="pointer-events-auto backdrop-blur-md bg-[#1C1917]/95 text-[#FAF8F5] rounded-full px-2 py-1.5 border border-white/10 shadow-xl grid grid-cols-4 items-center text-[11px] font-medium">
                                <button
                                    type="button"
                                    onClick={() => setTab('home')}
                                    className={`py-2 rounded-full flex flex-col items-center gap-0.5 transition active:scale-[0.96] ${
                                        tab === 'home' ? 'bg-[#B45309] text-[#FAF8F5]' : 'text-[#E6E0D6]'
                                    }`}
                                >
                                    <BedDouble className="w-4 h-4" />
                                    <span>Home</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTab('food')}
                                    className={`py-2 rounded-full flex flex-col items-center gap-0.5 transition active:scale-[0.96] ${
                                        tab === 'food' ? 'bg-[#B45309] text-[#FAF8F5]' : 'text-[#E6E0D6]'
                                    }`}
                                >
                                    <Utensils className="w-4 h-4" />
                                    <span>Dining</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTab('facilities')}
                                    className={`py-2 rounded-full flex flex-col items-center gap-0.5 transition active:scale-[0.96] ${
                                        tab === 'facilities' ? 'bg-[#B45309] text-[#FAF8F5]' : 'text-[#E6E0D6]'
                                    }`}
                                >
                                    <Compass className="w-4 h-4" />
                                    <span>Facilities</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setFolioModalOpen(true)}
                                    className="py-2 rounded-full flex flex-col items-center gap-0.5 text-[#F59E0B] active:scale-[0.96] transition"
                                >
                                    <Receipt className="w-4 h-4" />
                                    <span className="font-semibold">₹{Number(liveBill?.balance ?? 0).toLocaleString('en-IN')}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Wi-Fi & QR Modal */}
            {wifiModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#1C1917]/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#FAF8F5] w-full max-w-sm rounded-2xl border border-[#E6E0D6] p-5 space-y-4 text-xs">
                        <div className="flex items-center justify-between border-b border-[#E6E0D6] pb-3">
                            <span className="font-editorial text-lg font-semibold text-[#1C1917]">In-Room Wi-Fi</span>
                            <button onClick={() => setWifiModalOpen(false)}><X className="w-4 h-4 text-[#57534E]" /></button>
                        </div>
                        <div className="bg-[#FFFFFF] border border-[#E6E0D6] rounded-xl p-4 flex flex-col items-center gap-3">
                            <QRCodeSVG value={wifiQrString} size={150} />
                            <div className="text-center">
                                <div className="font-semibold text-sm text-[#1C1917]">{branch?.wifi_ssid || 'Hotel Wi-Fi'}</div>
                                <div className="text-[#57534E] mt-0.5">Password: <span className="font-semibold text-[#1C1917]">{branch?.wifi_password || '—'}</span></div>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    navigator.clipboard?.writeText(branch?.wifi_password ?? '');
                                    setCopiedWifi(true);
                                    setTimeout(() => setCopiedWifi(false), 2000);
                                }}
                                className="w-full py-2.5 bg-[#1C1917] text-[#FAF8F5] font-semibold rounded-full active:scale-[0.98]"
                            >
                                {copiedWifi ? <><Check className="w-3.5 h-3.5 inline mr-1" /> Copied</> : 'Copy Password'}
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={() => { setWifiModalOpen(false); setTab('info'); }}
                            className="w-full py-2 text-[#B45309] font-semibold"
                        >
                            Need Help? Open Concierge &amp; Local Info →
                        </button>
                    </div>
                </div>
            )}

            {/* Itemized Folio Breakdown Modal */}
            {folioModalOpen && liveBill && (
                <div className="fixed inset-0 z-50 bg-[#1C1917]/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <div className="bg-[#FAF8F5] w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-[#E6E0D6] max-h-[80vh] flex flex-col">
                        <div className="px-5 py-4 border-b border-[#E6E0D6] flex items-center justify-between">
                            <span className="font-editorial text-lg font-semibold text-[#1C1917]">Itemized Room Folio</span>
                            <button onClick={() => setFolioModalOpen(false)}><X className="w-5 h-5 text-[#57534E]" /></button>
                        </div>
                        <div className="p-5 overflow-y-auto space-y-2.5 text-xs flex-1">
                            {(liveBill.charges ?? []).map((c: any) => (
                                <div key={c.id} className="flex justify-between py-2 border-b border-[#E6E0D6]">
                                    <span>{c.description}</span>
                                    <span className="font-semibold">₹{Number(c.total_amount).toLocaleString('en-IN')}</span>
                                </div>
                            ))}
                        </div>
                        <div className="p-5 bg-[#F3EFEA] border-t border-[#E6E0D6] text-xs space-y-1.5">
                            <div className="flex justify-between text-[#57534E]"><span>Total Charges</span><span>₹{Number(liveBill.total).toLocaleString('en-IN')}</span></div>
                            <div className="flex justify-between text-[#3F6212]"><span>Paid / Advance</span><span>-₹{Number(liveBill.paid).toLocaleString('en-IN')}</span></div>
                            <div className="flex justify-between font-bold text-base text-[#1C1917] pt-2 border-t border-[#E6E0D6]">
                                <span>Balance Due</span>
                                <span>₹{Number(liveBill.balance).toLocaleString('en-IN')}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Late Check-out / Extend Modal */}
            {lateCheckoutOpen && (
                <div className="fixed inset-0 z-50 bg-[#1C1917]/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#FAF8F5] w-full max-w-sm rounded-2xl border border-[#E6E0D6] p-5 space-y-4 text-xs">
                        <div className="flex items-center justify-between border-b border-[#E6E0D6] pb-3">
                            <span className="font-editorial text-lg font-semibold text-[#1C1917]">Late Check-out / Extend</span>
                            <button onClick={() => setLateCheckoutOpen(false)}><X className="w-4 h-4 text-[#57534E]" /></button>
                        </div>
                        <div className="space-y-2">
                            {[
                                { key: 'late_checkout_2h', label: '+2 Hours Late Check-out', fee: branch?.late_checkout_2h_fee ?? 500 },
                                { key: 'late_checkout_4h', label: '+4 Hours Late Check-out', fee: branch?.late_checkout_4h_fee ?? 1000 },
                                { key: 'extend_stay', label: 'Extend Stay (+1 Night)', fee: null },
                            ].map((opt) => (
                                <label
                                    key={opt.key}
                                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                                        lateChoice === opt.key ? 'border-[#B45309] bg-[#FFFFFF]' : 'border-[#E6E0D6] bg-[#FFFFFF]'
                                    }`}
                                >
                                    <span className="flex items-center gap-2 font-semibold text-[#1C1917]">
                                        <input type="radio" checked={lateChoice === opt.key} onChange={() => setLateChoice(opt.key as any)} />
                                        {opt.label}
                                    </span>
                                    <span className="font-semibold text-[#B45309]">{opt.fee !== null ? `₹${opt.fee}` : 'Tariff'}</span>
                                </label>
                            ))}
                        </div>
                        <input
                            placeholder="Optional notes..."
                            value={lateNotes}
                            onChange={(e) => setLateNotes(e.target.value)}
                            className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E6E0D6] rounded-xl"
                        />
                        <button onClick={submitLateCheckout} className="w-full py-3 bg-[#B45309] text-[#FAF8F5] font-semibold rounded-full active:scale-[0.98]">
                            Send Request to Front Desk
                        </button>
                    </div>
                </div>
            )}

            {/* Cab Booking Modal */}
            {cabModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#1C1917]/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#FAF8F5] w-full max-w-sm rounded-2xl border border-[#E6E0D6] p-5 space-y-3 text-xs">
                        <div className="flex items-center justify-between border-b border-[#E6E0D6] pb-3">
                            <span className="font-editorial text-lg font-semibold text-[#1C1917]">Book Cab / Travel Desk</span>
                            <button onClick={() => setCabModalOpen(false)}><X className="w-4 h-4 text-[#57534E]" /></button>
                        </div>
                        <select value={cabType} onChange={(e) => setCabType(e.target.value)} className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E6E0D6] rounded-xl">
                            <option value="Airport / Station Transfer">Airport / Railway Station Transfer</option>
                            <option value="Local Sightseeing (4h/8h)">Local City Sightseeing</option>
                            <option value="Outstation Cab">Outstation Cab</option>
                        </select>
                        <input type="time" value={cabPickupTime} onChange={(e) => setCabPickupTime(e.target.value)} className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E6E0D6] rounded-xl" />
                        <input placeholder="Drop location / Flight #" value={cabDestination} onChange={(e) => setCabDestination(e.target.value)} className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E6E0D6] rounded-xl" />
                        <button onClick={submitCabRequest} className="w-full py-3 bg-[#1C1917] text-[#FAF8F5] font-semibold rounded-full active:scale-[0.98]">
                            Request Cab Arrangement
                        </button>
                    </div>
                </div>
            )}

            {/* Urgent / SOS Modal */}
            {urgentConfirmOpen && (
                <div className="fixed inset-0 z-50 bg-[#1C1917]/65 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#FAF8F5] w-full max-w-sm rounded-2xl border border-[#991B1B]/40 p-5 space-y-4 text-xs">
                        <div className="font-editorial text-lg font-semibold text-[#991B1B]">Send Urgent Assistance Alert?</div>
                        <p className="text-[#57534E]">This immediately alerts Reception and the Duty Manager for Room {room.room_number}.</p>
                        <div className="flex gap-2">
                            <button onClick={() => setUrgentConfirmOpen(false)} className="flex-1 py-2.5 border border-[#E6E0D6] bg-[#FFFFFF] rounded-full font-semibold">Cancel</button>
                            <button onClick={triggerUrgentAlert} className="flex-1 py-2.5 bg-[#991B1B] text-[#FAF8F5] rounded-full font-semibold">Send SOS Alert</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Facility Slot Modal */}
            {facilitySlotTarget && (
                <div className="fixed inset-0 z-50 bg-[#1C1917]/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-[#FAF8F5] w-full max-w-sm rounded-2xl border border-[#E6E0D6] p-5 space-y-3 text-xs">
                        <div className="flex items-center justify-between border-b border-[#E6E0D6] pb-3">
                            <span className="font-editorial text-lg font-semibold text-[#1C1917]">Reserve: {facilitySlotTarget.name}</span>
                            <button onClick={() => setFacilitySlotTarget(null)}><X className="w-4 h-4 text-[#57534E]" /></button>
                        </div>
                        <input type="time" value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E6E0D6] rounded-xl" />
                        <input type="number" min="1" max="15" value={slotGuests} onChange={(e) => setSlotGuests(Number(e.target.value))} className="w-full px-3 py-2 bg-[#FFFFFF] border border-[#E6E0D6] rounded-xl" />
                        <button
                            type="button"
                            onClick={() => {
                                router.post(`/g/room/${room.id}/concierge`, {
                                    request_type: 'cab',
                                    notes: `Facility Reservation: ${facilitySlotTarget.name} at ${slotTime} for ${slotGuests} guest(s)`,
                                }, { onSuccess: () => setFacilitySlotTarget(null) });
                            }}
                            className="w-full py-3 bg-[#B45309] text-[#FAF8F5] font-semibold rounded-full active:scale-[0.98]"
                        >
                            Confirm Reservation Request
                        </button>
                    </div>
                </div>
            )}

            {/* iOS Safari Add to Home Screen Guide */}
            {showIosGuide && (
                <div className="fixed inset-0 z-50 bg-[#1C1917]/60 backdrop-blur-sm flex items-end justify-center p-4">
                    <div className="bg-[#FAF8F5] w-full max-w-md rounded-2xl border border-[#E6E0D6] p-5 space-y-3 text-xs">
                        <div className="flex items-center justify-between border-b border-[#E6E0D6] pb-2">
                            <span className="font-editorial text-base font-semibold text-[#1C1917]">Save {branch?.name}</span>
                            <button onClick={() => setShowIosGuide(false)}><X className="w-4 h-4 text-[#57534E]" /></button>
                        </div>
                        <p className="text-[#57534E]">
                            Tap <Share className="w-3.5 h-3.5 inline text-[#B45309]" /> <strong>Share</strong> in Safari, then choose <strong>Add to Home Screen</strong>.
                        </p>
                        <button onClick={() => setShowIosGuide(false)} className="w-full py-2.5 bg-[#1C1917] text-[#FAF8F5] font-semibold rounded-full">
                            Got It
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
