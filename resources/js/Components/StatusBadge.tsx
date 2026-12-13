import React from 'react';

const STYLES: Record<string, string> = {
    available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    occupied: 'bg-rose-50 text-rose-700 border-rose-200',
    reserved: 'bg-amber-50 text-amber-700 border-amber-200',
    dirty: 'bg-orange-50 text-orange-700 border-orange-200',
    maintenance: 'bg-slate-100 text-slate-700 border-slate-300',
    confirmed: 'bg-amber-50 text-amber-700 border-amber-200',
    checked_in_online: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    checked_in: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    checked_out: 'bg-slate-100 text-slate-600 border-slate-200',
    pending_qr: 'bg-violet-50 text-violet-700 border-violet-200',
    new: 'bg-rose-50 text-rose-700 border-rose-200',
    on_the_way: 'bg-amber-50 text-amber-700 border-amber-200',
    delivered: 'bg-sky-50 text-sky-700 border-sky-200',
    done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    running: 'bg-sky-50 text-sky-700 border-sky-200',
    pending_balance: 'bg-rose-50 text-rose-700 border-rose-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    open: 'bg-rose-50 text-rose-700 border-rose-200',
    in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
    acknowledged: 'bg-sky-50 text-sky-700 border-sky-200',
    resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    fixed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
    const cls = STYLES[status] ?? 'bg-slate-100 text-slate-700 border-slate-200';
    return (
        <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide border rounded ${cls}`}>
            {label ?? status.replace(/_/g, ' ')}
        </span>
    );
}
