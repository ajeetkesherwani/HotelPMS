import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { UpiQrCode } from '@/Components/UpiQrCode';
import { MessageCircle, Printer } from 'lucide-react';

export default function PrintInvoice({ invoice, isPublic }: { invoice: any; isPublic?: boolean }) {
    const branch = invoice.branch;
    const booking = invoice.booking;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const whatsappReviewLink = booking?.feedback_token
        ? `https://wa.me/91${(booking?.guest?.mobile ?? '').replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(
            `Namaste ${booking?.guest?.name}! Thank you for staying at ${branch?.name}. Your GST Invoice (${invoice.invoice_number}): ${origin}/g/invoice/${invoice.share_token} | Rate your stay: ${origin}/review/${booking.feedback_token}`
        )}`
        : null;

    return (
        <div className="min-h-screen bg-slate-100 p-4 print:bg-white print:p-0">
            <Head title={`Invoice ${invoice.invoice_number}`} />

            <div className="max-w-3xl mx-auto mb-3 flex flex-wrap justify-between gap-2 no-print">
                {!isPublic ? (
                    <Link href="/billing" className="px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-semibold text-slate-700">
                        ← Back to Bills
                    </Link>
                ) : <div />}
                <div className="flex items-center gap-2">
                    {!isPublic && whatsappReviewLink && (
                        <a href={whatsappReviewLink} target="_blank" rel="noreferrer" className="px-3.5 py-1.5 bg-emerald-600 text-white rounded text-xs font-semibold flex items-center gap-1.5">
                            <MessageCircle className="w-4 h-4" /> Send Checkout Bill &amp; Review Link
                        </a>
                    )}
                    <button onClick={() => window.print()} className="px-4 py-1.5 bg-slate-900 text-white rounded text-xs font-semibold flex items-center gap-1.5">
                        <Printer className="w-4 h-4" /> Print Tax Invoice
                    </button>
                </div>
            </div>

            <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded p-8 text-xs space-y-6 print:border-0">
                <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                    <div>
                        {branch?.logo_path && <img src={branch.logo_path} alt="Logo" className="h-12 mb-2" />}
                        <h1 className="text-lg font-bold text-slate-900">{branch?.name}</h1>
                        <p className="text-slate-600">{branch?.address}, {branch?.city}, {branch?.state}</p>
                        <p className="text-slate-600">Phone: {branch?.phone} · Email: {branch?.email}</p>
                        <p className="font-mono font-bold text-slate-800 mt-1">GSTIN: {branch?.gstin || 'UNREGISTERED'}</p>
                    </div>
                    <div className="text-right">
                        <div className="text-sm font-bold uppercase tracking-wider text-slate-900">
                            {invoice.type === 'tax_invoice' ? 'TAX INVOICE' : 'PROFORMA BILL'}
                        </div>
                        <div className="font-mono font-bold text-base mt-1">{invoice.invoice_number}</div>
                        <div className="text-slate-500">Booking: {booking?.booking_number}</div>
                        <div className="text-slate-500">Date: {new Date(invoice.issued_at).toLocaleDateString('en-IN')}</div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded border border-slate-200">
                    <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400">Billed To</div>
                        <div className="font-bold text-slate-900 text-sm">{booking?.company_name || booking?.guest?.name}</div>
                        {booking?.company_gstin && <div className="font-mono">Company GSTIN: {booking.company_gstin}</div>}
                        <div>Mobile: {booking?.guest?.mobile}</div>
                    </div>
                    <div className="text-right">
                        <div className="text-[10px] uppercase font-bold text-slate-400">Stay Details</div>
                        <div>Room(s): {booking?.booking_rooms?.map((br: any) => br.room?.room_number).join(', ')}</div>
                        <div>{booking?.check_in_date} to {booking?.check_out_date}</div>
                    </div>
                </div>

                <table className="w-full text-left border border-slate-200">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                        <tr>
                            <th className="px-3 py-2">Particulars</th>
                            <th className="px-3 py-2 text-right">Qty</th>
                            <th className="px-3 py-2 text-right">Taxable ₹</th>
                            <th className="px-3 py-2 text-right">GST ₹</th>
                            <th className="px-3 py-2 text-right">Total ₹</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {booking?.folio_charges?.map((c: any) => (
                            <tr key={c.id}>
                                <td className="px-3 py-2">{c.description}</td>
                                <td className="px-3 py-2 text-right font-mono">{c.quantity}</td>
                                <td className="px-3 py-2 text-right font-mono">{c.amount.toFixed(2)}</td>
                                <td className="px-3 py-2 text-right font-mono">{c.gst_amount.toFixed(2)} ({c.gst_rate}%)</td>
                                <td className="px-3 py-2 text-right font-mono font-semibold">{c.total_amount.toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="flex flex-wrap justify-between items-start gap-6">
                    <div>
                        {invoice.balance_due > 0 && branch?.upi_id && (
                            <UpiQrCode upiId={branch.upi_id} upiName={branch.upi_name} amount={invoice.balance_due} note={invoice.invoice_number} size={110} />
                        )}
                    </div>
                    <div className="w-64 space-y-1.5 font-mono">
                        <div className="flex justify-between"><span>Room Subtotal</span><span>₹{invoice.room_subtotal.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span>F&B Subtotal</span><span>₹{invoice.fb_subtotal.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span>Other / Laundry</span><span>₹{invoice.other_subtotal.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span>CGST</span><span>₹{invoice.cgst_amount.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span>SGST</span><span>₹{invoice.sgst_amount.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span>Service Charge</span><span>₹{invoice.service_charge_amount.toFixed(2)}</span></div>
                        {invoice.discount_amount > 0 && (
                            <div className="flex justify-between text-emerald-700"><span>Discount</span><span>-₹{invoice.discount_amount.toFixed(2)}</span></div>
                        )}
                        <div className="flex justify-between font-bold text-sm border-t pt-1.5"><span>Grand Total</span><span>₹{invoice.grand_total.toFixed(2)}</span></div>
                        <div className="flex justify-between text-emerald-700"><span>Paid</span><span>₹{invoice.paid_amount.toFixed(2)}</span></div>
                        <div className="flex justify-between font-bold text-rose-600 border-t pt-1"><span>Balance Due</span><span>₹{invoice.balance_due.toFixed(2)}</span></div>
                    </div>
                </div>
            </div>
        </div>
    );
}
