import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { GallerySlider } from '@/Components/GallerySlider';
import { SocialLinksBar } from '@/Components/SocialLinksBar';
import { Bell, CalendarCheck, Gift, Receipt, Sparkles, Tag } from 'lucide-react';

export default function HotelHome({ branch, pastBooking, offers = [], promoOptIn: initialOptIn = true, galleryImages = [] }: any) {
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
        <div className="min-h-screen bg-[#EFECE6] flex justify-center font-guest text-[#1C1917]">
            <Head title={`${branch.name} — Loyalty & Direct Booking`}>
                <link rel="manifest" href={`/api/manifest/${branch.code}`} />
                <meta name="theme-color" content="#1C1917" />
            </Head>
            <div className="w-full max-w-md bg-[#FAF8F5] min-h-screen border-x border-[#E6E0D6] flex flex-col">
                <div className="bg-[#1C1917] text-[#FAF8F5] px-6 py-7 space-y-1.5">
                    <div className="text-[10px] uppercase tracking-[0.22em] text-[#F59E0B] font-semibold">
                        Returning Guest · Loyalty Mode
                    </div>
                    <h1 className="font-editorial text-2xl font-semibold">{branch.name}</h1>
                    <p className="text-xs text-[#E6E0D6] leading-relaxed">
                        {pastBooking?.guest?.name
                            ? `Welcome back, ${pastBooking.guest.name}. We look forward to hosting you again.`
                            : `Welcome to ${branch.name}. Book direct for exclusive member privileges.`}
                    </p>
                </div>

                <div className="p-5 space-y-5 text-xs flex-1">
                    {/* Book Direct & Save CTA */}
                    <div className="bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl p-5 space-y-3">
                        <div className="flex items-center gap-2 font-editorial text-lg font-semibold text-[#1C1917]">
                            <Sparkles className="w-4 h-4 text-[#B45309]" />
                            Book Direct &amp; Save
                        </div>
                        <p className="text-[#57534E] leading-relaxed">
                            Enjoy priority early check-in, complimentary welcome refreshments, and zero OTA fees on your next stay.
                        </p>
                        <Link
                            href={`/g/book/${branch.code}`}
                            className="block w-full py-3 bg-[#B45309] text-[#FAF8F5] text-center font-semibold rounded-full active:scale-[0.98] transition"
                        >
                            Book Next Stay Direct →
                        </Link>
                    </div>

                    {galleryImages.length > 0 && (
                        <div className="space-y-2.5">
                            <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">Property Lookbook</h2>
                            <GallerySlider images={galleryImages} />
                        </div>
                    )}

                    {/* Past Stay Summary */}
                    {pastBooking && (
                        <div className="bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl p-4 space-y-2.5">
                            <div className="flex items-center justify-between font-semibold text-[#1C1917]">
                                <span className="flex items-center gap-1.5">
                                    <CalendarCheck className="w-4 h-4 text-[#3F6212]" />
                                    Recent Stay ({pastBooking.booking_number})
                                </span>
                                <span className="text-[10px] uppercase px-2.5 py-0.5 rounded-full bg-[#F3EFEA] text-[#57534E]">
                                    Checked Out
                                </span>
                            </div>
                            <div className="text-[#57534E] text-[11px]">
                                {pastBooking.check_in_date} → {pastBooking.check_out_date}
                            </div>
                            {pastBooking.invoice?.share_token && (
                                <a
                                    href={`/g/invoice/${pastBooking.invoice.share_token}`}
                                    className="inline-flex items-center gap-1.5 text-[#B45309] font-semibold underline"
                                >
                                    <Receipt className="w-3.5 h-3.5" /> View GST Tax Invoice
                                </a>
                            )}
                        </div>
                    )}

                    {/* Active Hotel Offers */}
                    <div className="space-y-2.5">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#57534E] flex items-center gap-1.5">
                            <Gift className="w-3.5 h-3.5 text-[#B45309]" /> Exclusive Offers
                        </div>
                        {offers.length === 0 ? (
                            <div className="p-4 bg-[#FFFFFF] border border-[#E6E0D6] rounded-2xl text-[#57534E]">
                                No seasonal offers active right now. Stay tuned for festival specials!
                            </div>
                        ) : (
                            offers.map((offer: any) => (
                                <div key={offer.id} className="bg-[#F3EFEA] border border-[#E6E0D6] rounded-2xl p-4 space-y-1.5">
                                    <div className="font-editorial text-base font-semibold text-[#1C1917]">{offer.title}</div>
                                    <div className="text-[#57534E]">{offer.message}</div>
                                    <div className="flex items-center justify-between pt-1">
                                        {offer.discount_code ? (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFFFFF] border border-[#E6E0D6] rounded-full font-semibold text-[#1C1917]">
                                                <Tag className="w-3 h-3 text-[#B45309]" /> {offer.discount_code}
                                            </span>
                                        ) : <span />}
                                        {offer.valid_till && (
                                            <span className="text-[10px] text-[#57534E]">Valid till {offer.valid_till}</span>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Promotional Offers Opt-In/Out Toggle */}
                    <div className="border-t border-[#E6E0D6] pt-4 flex items-center justify-between">
                        <div>
                            <div className="font-semibold text-[#1C1917] flex items-center gap-1.5">
                                <Bell className="w-3.5 h-3.5 text-[#57534E]" /> Receive Promotional Offers
                            </div>
                            <div className="text-[11px] text-[#57534E]">Seasonal privileges via push</div>
                        </div>
                        <button
                            disabled={savingOptIn}
                            onClick={togglePromoOptIn}
                            className={`w-11 h-6 rounded-full transition relative ${promoOptIn ? 'bg-[#3F6212]' : 'bg-[#E6E0D6]'}`}
                        >
                            <span
                                className={`block w-4 h-4 bg-[#FAF8F5] rounded-full absolute top-1 transition ${
                                    promoOptIn ? 'left-6' : 'left-1'
                                }`}
                            />
                        </button>
                    </div>
                </div>
                <SocialLinksBar branch={branch} />
            </div>
        </div>
    );
}
