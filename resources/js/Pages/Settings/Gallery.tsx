import React from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react';

export default function GallerySettings({ images }: { images: any[] }) {
    const form = useForm({
        category: 'Property & Lobby',
        image_url: '',
        image: null as File | null,
        caption: '',
        cta_label: '',
        cta_route: '',
    });

    return (
        <AppLayout title="Photo Gallery Manager">
            <Head title="Photo Gallery Manager" />

            <div className="flex items-center gap-2 mb-4 text-xs">
                <Link href="/settings" className="px-3 py-1.5 bg-white border border-slate-200 rounded font-semibold text-slate-700">
                    ← Back to Settings
                </Link>
                <Link href="/dashboard/settings/facilities" className="px-3 py-1.5 bg-white border border-slate-200 rounded font-semibold text-slate-700">
                    ← Facilities &amp; Amenities
                </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post('/settings/gallery', {
                            forceFormData: true,
                            onSuccess: () => form.reset('image_url', 'image', 'caption', 'cta_label', 'cta_route'),
                        });
                    }}
                    className="bg-white border border-slate-200 rounded p-4 space-y-3 h-fit"
                >
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                        <ImagePlus className="w-4 h-4 text-amber-600" /> Add Gallery Photo
                    </div>
                    <select value={form.data.category} onChange={(e) => form.setData('category', e.target.value)} className="w-full px-2.5 py-1.5 border rounded">
                        <option value="Property & Lobby">Property &amp; Lobby</option>
                        <option value="Rooms & Suites">Rooms &amp; Suites</option>
                        <option value="Dining & Bar">Dining &amp; Bar</option>
                        <option value="Pool & Spa">Pool &amp; Spa</option>
                        <option value="Events">Events</option>
                    </select>
                    <input placeholder="Photo URL (or upload file below)" value={form.data.image_url} onChange={(e) => form.setData('image_url', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                    <input type="file" accept="image/*" onChange={(e) => form.setData('image', e.target.files?.[0] ?? null)} />
                    <input placeholder="Caption (e.g. Rooftop Pool at Sunset)" value={form.data.caption} onChange={(e) => form.setData('caption', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                    <div className="grid grid-cols-2 gap-2">
                        <input placeholder="CTA Label (opt)" value={form.data.cta_label} onChange={(e) => form.setData('cta_label', e.target.value)} className="px-2.5 py-1.5 border rounded" />
                        <input placeholder="CTA Link (opt)" value={form.data.cta_route} onChange={(e) => form.setData('cta_route', e.target.value)} className="px-2.5 py-1.5 border rounded" />
                    </div>
                    <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">Add to Gallery</button>
                </form>

                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {images.map((img) => (
                        <div key={img.id} className="bg-white border border-slate-200 rounded overflow-hidden flex flex-col justify-between">
                            <div>
                                <img src={img.image_url} alt={img.caption || img.category} className="w-full h-40 object-cover" />
                                <div className="p-3 space-y-1">
                                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-bold uppercase rounded">{img.category}</span>
                                    <div className="font-semibold text-slate-900">{img.caption || 'No caption'}</div>
                                    {img.cta_label && <div className="text-amber-700 font-semibold">CTA: {img.cta_label}</div>}
                                </div>
                            </div>
                            <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                    <button onClick={() => router.post(`/settings/gallery/${img.id}/reorder`, { direction: 'up' })} className="p-1 border rounded bg-white">
                                        <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button onClick={() => router.post(`/settings/gallery/${img.id}/reorder`, { direction: 'down' })} className="p-1 border rounded bg-white">
                                        <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                                <button onClick={() => router.delete(`/settings/gallery/${img.id}`)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
