import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface Props {
    createdAt: string;
    completedAt?: string | null;
    slaTargetMinutes: number;
    isDone?: boolean;
}

export function SlaCountdownBadge({ createdAt, completedAt, slaTargetMinutes, isDone }: Props) {
    const [nowMs, setNowMs] = useState(() => Date.now());

    useEffect(() => {
        if (isDone) return;
        const timer = setInterval(() => setNowMs(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [isDone]);

    const startMs = new Date(createdAt).getTime();
    const targetMs = slaTargetMinutes * 60 * 1000;
    const endMs = isDone && completedAt ? new Date(completedAt).getTime() : nowMs;
    const elapsedMs = Math.max(0, endMs - startMs);
    const diffMs = targetMs - elapsedMs;

    const formatMmSs = (ms: number) => {
        const totalSec = Math.floor(Math.abs(ms) / 1000);
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    if (isDone) {
        const breached = elapsedMs > targetMs;
        const mins = Math.round(elapsedMs / 60000);
        return (
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border rounded ${
                breached ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
                <Clock className="w-3 h-3" />
                {mins}m ({breached ? 'SLA Breached' : 'On-Time'})
            </span>
        );
    }

    const isOverdue = diffMs < 0;
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-bold border rounded ${
            isOverdue
                ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                : diffMs <= 300000
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
        }`}>
            <Clock className="w-3 h-3" />
            {isOverdue ? `Overdue by ${formatMmSs(diffMs)}` : `${formatMmSs(diffMs)} left`}
        </span>
    );
}
