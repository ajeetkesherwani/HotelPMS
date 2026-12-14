import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';

export interface GalleryImageItem {
    id: number;
    category: string;
    image_url: string;
    caption?: string | null;
    cta_label?: string | null;
    cta_route?: string | null;
}

export function GallerySlider({ images }: { images: GalleryImageItem[] }) {
    const [activeCat, setActiveCat] = useState('All');
    const [index, setIndex] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const touchStartX = useRef<number | null>(null);

    const categories = useMemo(
        () => ['All', ...Array.from(new Set(images.map((i) => i.category)))],
        [images]
    );

    const filtered = useMemo(
        () => (activeCat === 'All' ? images : images.filter((i) => i.category === activeCat)),
        [images, activeCat]
    );

    if (!images || images.length === 0) return null;

    const safeIndex = Math.min(index, Math.max(0, filtered.length - 1));
    const current = filtered[safeIndex];

    const go = (delta: number) => {
        if (filtered.length === 0) return;
        setIndex((safeIndex + delta + filtered.length) % filtered.length);
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {categories.map((c) => (
                    <button
                        key={c}
                        type="button"
                        onClick={() => { setActiveCat(c); setIndex(0); }}
                        className={`px-3.5 py-1.5 text-[11px] font-medium rounded-full whitespace-nowrap transition active:scale-[0.98] border ${
                            activeCat === c
                                ? 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]'
                                : 'bg-[#FFFFFF] text-[#57534E] border-[#E6E0D6]'
                        }`}
                    >
                        {c}
                    </button>
                ))}
            </div>

            {current && (
                <div
                    className="relative rounded-2xl overflow-hidden border border-[#E6E0D6] bg-[#1C1917] select-none"
                    onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
                    onTouchEnd={(e) => {
                        if (touchStartX.current === null) return;
                        const dx = e.changedTouches[0].clientX - touchStartX.current;
                        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                        touchStartX.current = null;
                    }}
                >
                    <img
                        src={current.image_url}
                        alt={current.caption || current.category}
                        className="w-full h-56 object-cover cursor-pointer"
                        onClick={() => setLightboxOpen(true)}
                    />
                    <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        className="absolute top-3 right-3 p-2 backdrop-blur-md bg-[#1C1917]/55 text-[#FAF8F5] rounded-full active:scale-[0.98]"
                        title="Fullscreen"
                    >
                        <Maximize2 className="w-3.5 h-3.5" />
                    </button>

                    {filtered.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={() => go(-1)}
                                className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 backdrop-blur-md bg-[#FAF8F5]/80 text-[#1C1917] rounded-full active:scale-[0.98]"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => go(1)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 backdrop-blur-md bg-[#FAF8F5]/80 text-[#1C1917] rounded-full active:scale-[0.98]"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </>
                    )}

                    <div className="bg-gradient-to-t from-[#1C1917] via-[#1C1917]/80 to-transparent p-4 text-[#FAF8F5] flex items-end justify-between gap-3">
                        <div>
                            <div className="text-[10px] uppercase tracking-[0.18em] text-[#F59E0B] font-semibold">
                                {current.category}
                            </div>
                            <div className="font-editorial text-base leading-snug mt-0.5">
                                {current.caption || current.category}
                            </div>
                        </div>
                        {current.cta_label && current.cta_route && (
                            <a
                                href={current.cta_route}
                                className="px-3 py-1.5 bg-[#B45309] text-[#FAF8F5] text-[11px] font-semibold rounded-full shrink-0 active:scale-[0.98]"
                            >
                                {current.cta_label}
                            </a>
                        )}
                    </div>
                </div>
            )}

            {lightboxOpen && current && (
                <div className="fixed inset-0 z-50 bg-[#1C1917]/95 backdrop-blur-md flex flex-col items-center justify-center p-4">
                    <button
                        type="button"
                        onClick={() => setLightboxOpen(false)}
                        className="absolute top-4 right-4 p-2.5 bg-white/10 text-[#FAF8F5] rounded-full"
                    >
                        <X className="w-5 h-5" />
                    </button>
                    <img src={current.image_url} alt={current.caption || ''} className="max-h-[80vh] max-w-full object-contain rounded-xl" />
                    {current.caption && (
                        <div className="font-editorial text-[#FAF8F5] text-lg mt-4 text-center">{current.caption}</div>
                    )}
                </div>
            )}
        </div>
    );
}
