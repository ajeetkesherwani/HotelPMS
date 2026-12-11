import React from 'react';
import { Head } from '@inertiajs/react';

export default function PrintKot({ serviceRequest, branch }: { serviceRequest: any; branch: any }) {
    return (
        <div className="min-h-screen bg-slate-100 flex justify-center p-4 print:bg-white print:p-0">
            <Head title={`KOT ${serviceRequest.kot_number}`} />
            <div className="w-[80mm] bg-white border border-slate-300 p-4 font-mono text-xs space-y-3 h-fit print:border-0">
                <div className="text-center border-b border-dashed border-slate-400 pb-2">
                    <div className="font-bold text-sm">{branch?.name}</div>
                    <div className="font-bold">KITCHEN ORDER TICKET</div>
                    <div>{serviceRequest.kot_number} · Room {serviceRequest.room?.room_number}</div>
                    <div className="text-[10px]">{new Date(serviceRequest.requested_at).toLocaleString('en-IN')}</div>
                </div>
                <div className="space-y-1.5">
                    {(serviceRequest.items ?? []).map((item: any, i: number) => (
                        <div key={i} className="flex justify-between">
                            <span className="font-bold">{item.qty} x {item.name}</span>
                        </div>
                    ))}
                </div>
                {serviceRequest.notes && (
                    <div className="border-t border-dashed border-slate-400 pt-2">
                        NOTE: {serviceRequest.notes}
                    </div>
                )}
                <button onClick={() => window.print()} className="w-full py-1.5 bg-slate-900 text-white rounded font-sans font-semibold no-print">
                    Print Thermal KOT
                </button>
            </div>
        </div>
    );
}
