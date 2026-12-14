import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import SuperAdminLayout from '@/Layouts/SuperAdminLayout';
import { Copy, ExternalLink, FileDown, MessageCircle } from 'lucide-react';

export default function SuperAdminBrochure({ brochure }: any) {
    const form = useForm({
        sales_phone: brochure?.sales_phone ?? '+91 98290 11223',
        sales_email: brochure?.sales_email ?? 'sales@inroomer.in',
        website_url: brochure?.website_url ?? 'https://inroomer.in',
        promo_headline: brochure?.promo_headline ?? 'Start Your 14-Day Free Trial — Zero Setup Fee',
        show_pricing: brochure?.show_pricing ?? true,
        custom_pdf: null as File | null,
    });

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const publicUrl = `${origin}/brochure`;
    const whatsappPitchUrl = `https://wa.me/?text=${encodeURIComponent(
        `Namaste! Meet inroomer — Complete Indian Hotel PMS, GST Billing & No-App Room QR Concierge. View our product brochure & plans here: ${publicUrl}`
    )}`;

    return (
        <SuperAdminLayout title="Sales Brochure & Pitch Kit">
            <Head title="Sales Brochure & Pitch Kit" />

            {/* Quick Share Actions */}
            <div className="bg-white border border-slate-200 rounded p-4 mb-5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                    <div className="font-bold text-sm text-slate-900">Shareable inroomer Product Brochure</div>
                    <div className="text-slate-500 font-mono">{publicUrl}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <a
                        href="/brochure?print=1"
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 bg-slate-900 text-white font-semibold rounded inline-flex items-center gap-1.5"
                    >
                        <FileDown className="w-4 h-4" /> Download / Print PDF Brochure
                    </a>
                    <button
                        type="button"
                        onClick={() => {
                            navigator.clipboard?.writeText(publicUrl);
                            alert('Public brochure link copied!');
                        }}
                        className="px-3.5 py-2 border border-slate-300 bg-white text-slate-700 font-semibold rounded inline-flex items-center gap-1.5"
                    >
                        <Copy className="w-4 h-4" /> Copy Public Link
                    </button>
                    <a
                        href={whatsappPitchUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 bg-emerald-600 text-white font-semibold rounded inline-flex items-center gap-1.5"
                    >
                        <MessageCircle className="w-4 h-4" /> Share on WhatsApp
                    </a>
                    <a
                        href="/brochure"
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 bg-violet-600 text-white font-semibold rounded inline-flex items-center gap-1.5"
                    >
                        <ExternalLink className="w-4 h-4" /> Preview Live Page
                    </a>
                </div>
            </div>

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    form.post('/superadmin/brochure', { forceFormData: true });
                }}
                className="bg-white border border-slate-200 rounded p-5 max-w-2xl space-y-4 text-xs"
            >
                <div className="font-bold text-sm text-slate-900">Customize Dynamic Brochure &amp; Official PDF</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="block font-semibold mb-1">Sales Contact Phone / WhatsApp</label>
                        <input value={form.data.sales_phone} onChange={(e) => form.setData('sales_phone', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                    </div>
                    <div>
                        <label className="block font-semibold mb-1">Sales Email</label>
                        <input type="email" value={form.data.sales_email} onChange={(e) => form.setData('sales_email', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block font-semibold mb-1">Website URL</label>
                        <input value={form.data.website_url} onChange={(e) => form.setData('website_url', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block font-semibold mb-1">Custom Promo Headline / Free Trial Offer</label>
                        <input value={form.data.promo_headline} onChange={(e) => form.setData('promo_headline', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                    </div>
                </div>

                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input type="checkbox" checked={form.data.show_pricing} onChange={(e) => form.setData('show_pricing', e.target.checked)} />
                    Display live Subscription Plan pricing inside the public brochure
                </label>

                <div className="border-t pt-3 space-y-1.5">
                    <label className="block font-semibold">Upload Official Custom PDF Brochure (Optional)</label>
                    <input type="file" accept="application/pdf" onChange={(e) => form.setData('custom_pdf', e.target.files?.[0] ?? null)} />
                    {brochure?.custom_pdf_path && (
                        <div className="text-emerald-700 font-semibold">
                            Uploaded PDF: <a href={brochure.custom_pdf_path} target="_blank" rel="noreferrer" className="underline">Download Custom PDF</a>
                        </div>
                    )}
                </div>

                <button type="submit" disabled={form.processing} className="px-4 py-2 bg-violet-600 text-white font-semibold rounded">
                    Save Brochure Settings
                </button>
            </form>
        </SuperAdminLayout>
    );
}
