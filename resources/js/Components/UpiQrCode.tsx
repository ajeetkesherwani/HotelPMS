import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface Props {
    upiId?: string | null;
    upiName?: string | null;
    amount?: number;
    note?: string;
    size?: number;
}

export function UpiQrCode({ upiId, upiName, amount, note, size = 140 }: Props) {
    if (!upiId) {
        return (
            <div className="p-3 border border-dashed border-slate-300 rounded text-xs text-slate-500 text-center">
                Configure UPI ID in QR Studio to show scannable UPI QR.
            </div>
        );
    }

    const params = new URLSearchParams({
        pa: upiId,
        pn: upiName || 'Hotel Payment',
        cu: 'INR',
    });
    if (amount && amount > 0) params.set('am', amount.toFixed(2));
    if (note) params.set('tn', note);

    const upiUrl = `upi://pay?${params.toString()}`;

    return (
        <div className="inline-flex flex-col items-center p-3 bg-white border border-slate-200 rounded">
            <QRCodeSVG value={upiUrl} size={size} level="M" />
            <div className="mt-2 text-[11px] font-mono text-slate-700">{upiId}</div>
            {amount && amount > 0 ? (
                <div className="text-xs font-semibold text-slate-900">₹{amount.toLocaleString('en-IN')}</div>
            ) : null}
        </div>
    );
}
