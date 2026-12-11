import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { StatusBadge } from '@/Components/StatusBadge';
import { Bell, Check, Coffee, Receipt, ShoppingBag, Sparkles, Wifi } from 'lucide-react';

export default function RoomPortal({ room, branch, verified, hasActiveGuest, guestName, menuItems, amenities, requests, liveBill }: any) {
    const { props } = usePage<{ flash?: { success?: string } }>();
    const [tab, setTab] = useState<'amenities' | 'food' | 'bill'>('food');
    const [cart, setCart] = useState<Record<number, number>>({});
    const [copiedWifi, setCopiedWifi] = useState(false);

    const pinForm = useForm({ pin: '' });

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
        return { name: item.name, qty, price: item.price };
    });
    const cartTotal = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);

    const submitFoodOrder = () => {
        if (cartItems.length === 0) return;
        router.post(`/g/room/${room.id}/request`, { type: 'food', items: cartItems }, { onSuccess: () => setCart({}) });
    };

    const requestAmenity = (name: string) => {
        router.post(`/g/room/${room.id}/request`, { type: 'amenity', items: [{ name, qty: 1, price: 0 }] });
    };

    const callStaff = (type: 'housekeeping' | 'bell_desk') => {
        router.post(`/g/room/${room.id}/request`, {
            type,
            items: [{ name: type === 'housekeeping' ? 'Room Cleaning Request' : 'Bell Desk Assistance', qty: 1, price: 0 }],
        });
    };

    return (
        <div className="min-h-screen bg-slate-100 flex justify-center">
            <Head title={`Room ${room.room_number} — ${branch?.name}`} />
            <div className="w-full max-w-md bg-white min-h-screen shadow-sm flex flex-col">
                <div className="bg-slate-900 text-white px-5 py-4">
                    <div className="text-[11px] uppercase tracking-wider text-amber-400 font-bold">{branch?.name}</div>
                    <div className="text-lg font-bold">Room {room.room_number} · Guest Concierge</div>
                    {verified && <div className="text-xs text-slate-300 mt-0.5">Namaste, {guestName}</div>}
                </div>

                {props.flash?.success && (
                    <div className="m-4 mb-0 px-3 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded">
                        {props.flash.success}
                    </div>
                )}

                {!hasActiveGuest ? (
                    <div className="p-6 text-center text-sm text-slate-600 my-auto">
                        No active check-in found for Room {room.room_number}. Please contact Reception ({branch?.phone}).
                    </div>
                ) : !verified ? (
                    <form
                        onSubmit={(e) => { e.preventDefault(); pinForm.post(`/g/room/${room.id}/verify`); }}
                        className="p-6 space-y-4 my-auto"
                    >
                        <div className="text-center space-y-1">
                            <h2 className="text-base font-bold text-slate-900">Verify Your Stay</h2>
                            <p className="text-xs text-slate-500">Enter the last 4 digits of your registered mobile number to unlock Room {room.room_number} services.</p>
                        </div>
                        <input
                            type="password"
                            maxLength={4}
                            placeholder="••••"
                            value={pinForm.data.pin}
                            onChange={(e) => pinForm.setData('pin', e.target.value)}
                            className="w-full text-center text-2xl tracking-[0.5em] font-mono py-3 border border-slate-300 rounded"
                            required
                        />
                        {pinForm.errors.pin && <div className="text-xs text-rose-600 text-center">{pinForm.errors.pin}</div>}
                        <button type="submit" className="w-full py-3 bg-slate-900 text-white text-sm font-semibold rounded">
                            Unlock Room Portal
                        </button>
                    </form>
                ) : (
                    <div className="flex-1 flex flex-col">
                        {/* Wi-Fi & Quick Staff Bar */}
                        <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-2.5 text-xs">
                            <div className="flex items-center justify-between bg-white p-2.5 rounded border border-slate-200">
                                <div className="flex items-center gap-2">
                                    <Wifi className="w-4 h-4 text-sky-600" />
                                    <div>
                                        <div className="font-bold text-slate-900">{branch?.wifi_ssid || 'Hotel Wi-Fi'}</div>
                                        <div className="font-mono text-slate-500">Pass: {branch?.wifi_password || '—'}</div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        navigator.clipboard?.writeText(branch?.wifi_password ?? '');
                                        setCopiedWifi(true);
                                        setTimeout(() => setCopiedWifi(false), 2000);
                                    }}
                                    className="px-2.5 py-1 bg-slate-900 text-white rounded font-semibold"
                                >
                                    {copiedWifi ? <Check className="w-3.5 h-3.5" /> : 'Copy'}
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <button onClick={() => callStaff('housekeeping')} className="py-2 px-3 bg-white border border-slate-300 rounded font-semibold flex items-center justify-center gap-1.5">
                                    <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Clean Room
                                </button>
                                <button onClick={() => callStaff('bell_desk')} className="py-2 px-3 bg-white border border-slate-300 rounded font-semibold flex items-center justify-center gap-1.5">
                                    <Bell className="w-3.5 h-3.5 text-slate-700" /> Call Staff
                                </button>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="grid grid-cols-3 border-b border-slate-200 text-xs font-semibold">
                            <button onClick={() => setTab('food')} className={`py-2.5 flex items-center justify-center gap-1 ${tab === 'food' ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-500'}`}>
                                <ShoppingBag className="w-3.5 h-3.5" /> Order Food
                            </button>
                            <button onClick={() => setTab('amenities')} className={`py-2.5 flex items-center justify-center gap-1 ${tab === 'amenities' ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-500'}`}>
                                <Coffee className="w-3.5 h-3.5" /> Free Items
                            </button>
                            <button onClick={() => setTab('bill')} className={`py-2.5 flex items-center justify-center gap-1 ${tab === 'bill' ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-500'}`}>
                                <Receipt className="w-3.5 h-3.5" /> Live Bill
                            </button>
                        </div>

                        <div className="p-4 flex-1 overflow-y-auto space-y-3 text-xs">
                            {tab === 'food' && (
                                <>
                                    {menuItems.map((m: any) => (
                                        <div key={m.id} className="p-3 border border-slate-200 rounded flex items-center justify-between">
                                            <div>
                                                <div className="font-bold text-slate-900">
                                                    <span className={`inline-block w-2 h-2 rounded-full mr-1.5 ${m.is_veg ? 'bg-emerald-600' : 'bg-rose-600'}`} />
                                                    {m.name}
                                                </div>
                                                <div className="text-slate-500">{m.category} · ₹{m.price}</div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => addToCart(m.id, -1)} className="w-6 h-6 border rounded font-bold">-</button>
                                                <span className="w-4 text-center font-bold">{cart[m.id] ?? 0}</span>
                                                <button onClick={() => addToCart(m.id, 1)} className="w-6 h-6 bg-slate-900 text-white rounded font-bold">+</button>
                                            </div>
                                        </div>
                                    ))}
                                    {cartItems.length > 0 && (
                                        <button onClick={submitFoodOrder} className="w-full py-3 bg-slate-900 text-white font-bold rounded sticky bottom-2">
                                            Place Order (₹{cartTotal}) — Add to Room Bill
                                        </button>
                                    )}
                                </>
                            )}

                            {tab === 'amenities' && (
                                <div className="space-y-2">
                                    {amenities.map((a: any) => (
                                        <div key={a.id} className="p-3 border border-slate-200 rounded flex items-center justify-between">
                                            <span className="font-semibold text-slate-900">{a.name}</span>
                                            <button onClick={() => requestAmenity(a.name)} className="px-3 py-1 bg-slate-900 text-white rounded font-semibold">
                                                Request
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {tab === 'bill' && liveBill && (
                                <div className="space-y-3">
                                    <div className="p-3 bg-slate-50 border border-slate-200 rounded flex justify-between font-bold text-sm">
                                        <span>Balance Due</span>
                                        <span className="font-mono text-rose-600">₹{liveBill.balance}</span>
                                    </div>
                                    <div className="divide-y divide-slate-100 border border-slate-200 rounded">
                                        {liveBill.charges.map((c: any) => (
                                            <div key={c.id} className="p-2.5 flex justify-between">
                                                <span>{c.description}</span>
                                                <span className="font-mono font-semibold">₹{c.total_amount}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {requests.length > 0 && (
                                <div className="pt-4 border-t border-slate-200 space-y-2">
                                    <div className="font-bold text-slate-700 uppercase text-[11px]">Live Request Status</div>
                                    {requests.slice(0, 4).map((r: any) => (
                                        <div key={r.id} className="p-2 bg-slate-50 border border-slate-200 rounded flex items-center justify-between">
                                            <span>{r.type.toUpperCase()} {r.kot_number ? `(${r.kot_number})` : ''}</span>
                                            <StatusBadge status={r.status} />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
