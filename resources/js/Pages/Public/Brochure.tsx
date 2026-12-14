import React, { useEffect } from 'react';
import { Head, Link } from '@inertiajs/react';
import { PLAN_FEATURE_LIST } from '@/lib/plan-features';
import {
    BedDouble,
    BellRing,
    Check,
    FileDown,
    LayoutGrid,
    MessageCircle,
    QrCode,
    Receipt,
    Sparkles,
    Star,
    X,
} from 'lucide-react';

export default function PublicBrochure({ brochure, plans }: { brochure: any; plans: any[] }) {
    useEffect(() => {
        if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('print') === '1') {
            setTimeout(() => window.print(), 400);
        }
    }, []);

    const capabilities = [
        {
            icon: LayoutGrid,
            title: 'Front Desk & Visual Room Board',
            desc: '1-click check-in, mobile-lookup walk-in booking, WhatsApp confirmations, and online pre-check-in with ID photo upload.',
        },
        {
            icon: QrCode,
            title: 'No-App Room QR Concierge & Buffet Ordering',
            desc: 'Guests scan in-room QR to order food & buffets (with automatic meal-plan ₹0 checks), request free amenities, toggle DND, and track orders live.',
        },
        {
            icon: BellRing,
            title: 'Staff Task Assignment & 3-Tier Escalation',
            desc: '0m instant ringtone → 5m staff reminder → 15m Front Desk escalation with live SLA countdowns and staff turnaround leaderboards.',
        },
        {
            icon: Receipt,
            title: 'GST Tax Invoicing, UPI QR & Form C',
            desc: 'Auto CGST/SGST slab calculation, dynamic UPI payment QRs, 1-click GSTR-1 CSV export, cash drawer reconciliation, and foreign guest Form C.',
        },
        {
            icon: Star,
            title: 'Smart Reputation Funnel & Repeat-Guest PWA',
            desc: '4–5★ ratings route to Google Maps; 1–3★ ratings stay private for manager recovery. Guests save your PWA to receive direct repeat-stay offers.',
        },
    ];

    const phoneDigits = String(brochure?.sales_phone ?? '').replace(/\D/g, '').slice(-10);
    const demoWhatsappUrl = `https://wa.me/91${phoneDigits}?text=${encodeURIComponent(
        'Hi inroomer team! I viewed your product brochure and would like to book a free live demo for our hotel.'
    )}`;

    return (
        <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917] font-guest pb-24 print:bg-white print:pb-0">
            <Head title="inroomer — Hotel PMS, GST Billing & QR Guest Concierge Brochure" />

            {/* Hero Section */}
            <header className="bg-[#1C1917] text-[#FAF8F5] px-6 py-12 print:py-8">
                <div className="max-w-5xl mx-auto space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-[#B45309] text-[#FAF8F5] flex items-center justify-center">
                                <BedDouble className="w-6 h-6" />
                            </div>
                            <div>
                                <div className="font-editorial text-2xl font-bold tracking-tight">inroomer</div>
                                <div className="text-[11px] uppercase tracking-[0.2em] text-[#F59E0B]">Indian Hospitality SaaS</div>
                            </div>
                        </div>
                        <div className="text-xs text-[#E6E0D6] text-right">
                            <div>Sales: {brochure?.sales_phone} · {brochure?.sales_email}</div>
                            <div className="text-[#F59E0B]">{brochure?.website_url}</div>
                        </div>
                    </div>

                    <div className="max-w-3xl space-y-3 pt-2">
                        <span className="inline-block px-3 py-1 bg-[#B45309] text-[#FAF8F5] text-xs font-semibold rounded-full">
                            {brochure?.promo_headline}
                        </span>
                        <h1 className="font-editorial text-3xl sm:text-4xl font-bold leading-tight">
                            Complete Hotel PMS, GST Billing &amp; No-App QR Guest Concierge
                        </h1>
                        <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#F59E0B] pt-1">
                            <span>• Save 15–20% OTA Commissions</span>
                            <span>• 3-Min Room QR Ordering</span>
                            <span>• 100% GST &amp; Form C Ready</span>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-6 py-10 space-y-12">
                {/* Core Capabilities Showcase */}
                <section className="space-y-5">
                    <div>
                        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#B45309]">Platform Capabilities</div>
                        <h2 className="font-editorial text-2xl font-bold text-[#1C1917]">Everything a Modern Indian Hotel Needs</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {capabilities.map((cap) => {
                            const Icon = cap.icon;
                            return (
                                <div key={cap.title} className="bg-white border border-[#E6E0D6] rounded-xl p-5 space-y-2.5">
                                    <div className="w-9 h-9 rounded-lg bg-[#F3EFEA] text-[#B45309] flex items-center justify-center">
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <div className="font-bold text-sm text-[#1C1917]">{cap.title}</div>
                                    <p className="text-xs text-[#57534E] leading-relaxed">{cap.desc}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Dynamic Plans & Pricing Strip */}
                {brochure?.show_pricing && plans.length > 0 && (
                    <section className="space-y-5 break-inside-avoid">
                        <div>
                            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#B45309]">Transparent SaaS Pricing</div>
                            <h2 className="font-editorial text-2xl font-bold text-[#1C1917]">Plans &amp; Included Capabilities</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {plans.map((p) => (
                                <div key={p.id} className="bg-white border border-[#E6E0D6] rounded-xl p-5 flex flex-col justify-between space-y-4">
                                    <div className="space-y-2">
                                        <div className="font-editorial text-xl font-bold text-[#1C1917]">{p.name}</div>
                                        <div className="text-2xl font-bold font-mono text-[#B45309]">
                                            ₹{Number(p.monthly_price_inr).toLocaleString('en-IN')}
                                            <span className="text-xs font-normal text-[#57534E]">/month</span>
                                        </div>
                                        <div className="text-xs text-[#57534E]">
                                            Up to {p.max_branches} branch(es) · {p.max_rooms} rooms · {p.max_staff} staff
                                        </div>
                                        <div className="pt-3 border-t border-[#E6E0D6] space-y-2 text-xs">
                                            {PLAN_FEATURE_LIST.map((meta) => {
                                                const on = Boolean(p.features?.[meta.key]);
                                                return (
                                                    <div key={meta.key} className="flex items-start gap-2">
                                                        {on ? <Check className="w-4 h-4 text-[#3F6212] shrink-0 mt-0.5" /> : <X className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />}
                                                        <div>
                                                            <div className={on ? 'font-semibold text-[#1C1917]' : 'text-slate-400'}>{meta.title}</div>
                                                            <div className="text-[11px] text-[#57534E]">{meta.tagline}</div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </main>

            {/* Sticky Bottom CTA Bar */}
            <div className="fixed bottom-0 inset-x-0 bg-[#1C1917]/95 backdrop-blur-md border-t border-white/10 px-4 py-3 z-30 no-print">
                <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="hidden sm:block text-[#E6E0D6] font-medium">
                        Ready to modernize your hotel operations?
                    </div>
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                        <a
                            href={demoWhatsappUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-full inline-flex items-center gap-1.5"
                        >
                            <MessageCircle className="w-4 h-4" /> Book a Free Demo
                        </a>
                        <Link
                            href="/register"
                            className="px-4 py-2 bg-[#B45309] text-white font-semibold rounded-full inline-flex items-center gap-1.5"
                        >
                            <Sparkles className="w-4 h-4" /> Start Free Trial
                        </Link>
                        {brochure?.custom_pdf_path ? (
                            <a
                                href={brochure.custom_pdf_path}
                                target="_blank"
                                rel="noreferrer"
                                className="px-4 py-2 bg-white text-[#1C1917] font-semibold rounded-full inline-flex items-center gap-1.5"
                            >
                                <FileDown className="w-4 h-4" /> Download PDF
                            </a>
                        ) : (
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="px-4 py-2 bg-white text-[#1C1917] font-semibold rounded-full inline-flex items-center gap-1.5"
                            >
                                <FileDown className="w-4 h-4" /> Save / Print PDF
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
