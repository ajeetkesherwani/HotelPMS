import { useEffect, useState } from 'react';

export function useHighlightItem() {
    const [highlightedId, setHighlightedId] = useState<string | null>(null);
    const [isSos, setIsSos] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        const id = params.get('highlight');
        if (!id) return;

        setHighlightedId(id);
        setIsSos(params.get('sos') === 'true');

        const scrollTimer = setTimeout(() => {
            const el = document.querySelector(`[data-highlight-id="${CSS.escape(id)}"]`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 150);

        // Clean up query parameter
        params.delete('highlight');
        params.delete('sos');
        const newSearch = params.toString();
        const nextUrl = window.location.pathname + (newSearch ? `?${newSearch}` : '') + window.location.hash;
        window.history.replaceState({}, '', nextUrl);

        const clearTimer = setTimeout(() => {
            setHighlightedId(null);
            setIsSos(false);
        }, 3500);

        return () => {
            clearTimeout(scrollTimer);
            clearTimeout(clearTimer);
        };
    }, []);

    return {
        highlightedId,
        isSos,
        highlightClass: (id: string | number) =>
            highlightedId === String(id)
                ? isSos
                    ? 'ring-4 ring-rose-500 border-rose-500 animate-pulse'
                    : 'ring-4 ring-amber-400 border-amber-500 animate-pulse'
                : '',
    };
}
