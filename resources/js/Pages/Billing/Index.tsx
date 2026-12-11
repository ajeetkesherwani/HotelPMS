import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { useTranslation } from '@/i18n/translations';
import { Copy, MessageCircle, Printer } from 'lucide-react';

export default function BillingIndex({ invoices }: { invoices: any[] }) {
    const { t } = useTranslation();
    const [filter, setFilter] = useState<'all' | 'tax_invoice' | 'proforma' | 'pending_balance'>('all');

    const filtered = invoices.filter((inv) => {
        if (filter === 'tax_invoice') return inv.type === 'tax_invoice';
        if (filter === 'proforma') return inv.type === 'proforma';
        if (filter === 'pending_balance') return inv.balance_due > 0;
        return true;
    });

    const copyShareLink = (token: string) => {
        navigator.clipboard?.writeText(`${window.location.origin}/g/invoice/${token}`);
        alert('Public invoice link copied!');
    };

    const whatsappUrl = (inv: any) => {
        const link = `${window.location.origin}/g/invoice/${inv.share_token}`;
        const msg = `Namaste ${inv.booking?.guest?.name}! Here is your GST Invoice ${inv.invoice_number} (Total: ₹${inv.grand_total}) from ${inv.branch?.name}: ${link}`;
        return `https://wa.me/91${(inv.booking?.guest?.mobile ?? '').replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(msg)}`;
    };

    return (
        <AppLayout title={t('billing')}>
            <Head title={t('billing')} />

            <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded w-fit mb-4">
                {[
                    ['all', 'All Bills'],
                    ['tax_invoice', 'Final Tax Invoices'],
                    ['proforma', 'Proforma / Running'],
                    ['pending_balance', 'Pending Balance'],
                ].map(([key, label]) => (
                    <button
                        key={key}
                        onClick={() => setFilter(key as any)}
                        className={`px-3 py-1 text-xs font-semibold rounded ${filter === key ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                        <tr>
                            <th className="px-4 py-2.5">Invoice #</th>
                            <th className="px-4 py-2.5">Guest / Company</th>
                            <th className="px-4 py-2.5">Total</th>
                            <th className="px-4 py-2.5">Balance Due</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filtered.map((inv) => (
                            <tr key={inv.id}>
                                <td className="px-4 py-2.5 font-mono font-semibold">{inv.invoice_number}</td>
                                <td className="px-4 py-2.5">
                                    <div className="font-semibold text-slate-900">{inv.booking?.company_name || inv.booking?.guest?.name}</div>
                                    <div className="text-slate-500">{inv.booking?.booking_number}</div>
                                </td>
                                <td className="px-4 py-2.5 font-mono font-bold">₹{inv.grand_total.toLocaleString('en-IN')}</td>
                                <td className="px-4 py-2.5 font-mono font-bold text-rose-600">₹{inv.balance_due.toLocaleString('en-IN')}</td>
                                <td className="px-4 py-2.5"><StatusBadge status={inv.status} /></td>
                                <td className="px-4 py-2.5 text-right space-x-1.5">
                                    <Link href={`/invoices/${inv.id}`} className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded font-semibold text-slate-700">
                                        <Printer className="w-3 h-3" /> View/Print
                                    </Link>
                                    <a href={whatsappUrl(inv)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 text-white rounded font-semibold">
                                        <MessageCircle className="w-3 h-3" /> WhatsApp
                                    </a>
                                    <button onClick={() => copyShareLink(inv.share_token)} className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded font-semibold text-slate-700">
                                        <Copy className="w-3 h-3" /> Link
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </AppLayout>
    );
}
