import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { Bell, CalendarCheck, Gift, Receipt, Sparkles, Tag } from 'lucide-react';

export default function HotelHome({ branch, pastBooking, offers = [], promoOptIn: initialOptIn = true }: any) {
    const [promoOptIn, setPromoOptIn] = useState<boolean>(initialOptIn);
    const [savingOptIn, setSavingOptIn] = useState(false);

    const togglePromoOptIn = async () => {
        const next = !promoOptIn;
        setPromoOptIn(next);
        setSavingOptIn(true);
        try {
            const csrf = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content;
            await fetch('/g/pwa/promo-opt-in', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
                },
                body: JSON.stringify({
                    booking_id: pastBooking?.id ?? null,
                    promo_opt_in: next,
                }),
            });
        } finally {
            setSavingOptIn(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex justify-center">
            <Head title={`${branch.name} — Loyalty & Direct Booking`}>
                <link rel="manifest" href={`/api/manifest/${branch.code}`} />
                <meta name="theme-color" content={branch.brand_color || '#0f172a'} />
            </Head>
            <div className="w-full max-w-md bg-white min-h-screen shadow-sm flex flex-col">
                <div className="bg-slate-900 text-white px-5 py-6">
                    <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
                        Returning Guest · Loyalty Mode
                    </div>
                    <h1 className="text-xl font-bold mt-1">{branch.name}</h1>
                    <p className="text-xs text-slate-300 mt-1">
                        {pastBooking?.guest?.name
                            ? `Welcome back, ${pastBooking.guest.name}! Thank you for staying with us.`
                            : `Welcome to ${branch.name}. Book direct for exclusive member rates.`}
                    </p>
                </div>

                <div className="p-4 space-y-4 text-xs flex-1">
                    {/* Book Direct & Save CTA */}
                    <div className="bg-amber-50 border border-amber-200 rounded p-4 space-y-2.5">
                        <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                            <Sparkles className="w-4 h-4 text-amber-600" />
                            Book Direct &amp; Save
                        </div>
                        <p className="text-slate-600">
                            Skip OTA commissions and get priority early check-in + complimentary welcome tea on your next visit.
                        </p>
                        <Link
                            href={`/g/book/${branch.code}`}
                            className="block w-full py-2.5 bg-slate-900 text-white text-center font-bold rounded"
                        >
                            Book Next Stay Direct →
                        </Link>
                    </div>

                    {/* Past Stay Summary */}
                    {pastBooking && (
                        <div className="border border-slate-200 rounded p-3.5 space-y-2">
                            <div className="flex items-center justify-between font-bold text-slate-900">
                                <span className="flex items-center gap-1.5">
                                    <CalendarCheck className="w-4 h-4 text-emerald-600" />
                                    Your Recent Stay ({pastBooking.booking_number})
                                </span>
                                <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                    Checked Out
                                </span>
                            </div>
                            <div className="text-slate-500 font-mono text-[11px]">
                                {pastBooking.check_in_date} → {pastBooking.check_out_date}
                            </div>
                            {pastBooking.invoice?.share_token && (
                                <a
                                    href={`/g/invoice/${pastBooking.invoice.share_token}`}
                                    className="inline-flex items-center gap-1.5 text-slate-900 font-semibold underline pt-1"
                                >
                                    <Receipt className="w-3.5 h-3.5" /> View GST Tax Invoice
                                </a>
                            )}
                        </div>
                    )}

                    {/* Active Hotel Offers */}
                    <div className="space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                            <Gift className="w-3.5 h-3.5 text-amber-600" /> Active Hotel Offers
                        </div>
                        {offers.length === 0 ? (
                            <div className="p-4 border border-slate-200 rounded text-center text-slate-400">
                                No active seasonal offers right now. Stay tuned!
                            </div>
                        ) : (
                            offers.map((offer: any) => (
                                <div key={offer.id} className="p-3 border border-slate-200 rounded bg-slate-50 space-y-1.5">
                                    <div className="font-bold text-slate-900 text-sm">{offer.title}</div>
                                    <p className="text-slate-600">{offer.message}</p>
                                    <div className="flex items-center justify-between pt-1">
                                        {offer.discount_code ? (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-slate-300 rounded font-mono font-bold text-slate-900">
                                                <Tag className="w-3 h-3 text-amber-600" /> {offer.discount_code}
                                            </span>
                                        ) : <span />}
                                        {offer.valid_till && (
                                            <span className="text-[10px] text-slate-500">Valid till {offer.valid_till}</span>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Promotional Offers Opt-In/Out Toggle */}
                    <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
                        <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <Bell className="w-3.5 h-3.5 text-slate-600" /> Receive Promotional Offers
                            </div>
                            <div className="text-[11px] text-slate-500">Get exclusive seasonal discounts via push</div>
                        </div>
                        <button
                            disabled={savingOptIn}
                            onClick={togglePromoOptIn}
                            className={`w-11 h-6 rounded-full transition relative ${promoOptIn ? 'bg-emerald-600' : 'bg-slate-300'}`}
                        >
                            <span
                                className={`block w-4 h-4 bg-white rounded-full absolute top-1 transition ${
                                    promoOptIn ? 'left-6' : 'left-1'
                                }`}
                            />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
