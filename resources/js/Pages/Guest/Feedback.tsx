import React from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { Star } from 'lucide-react';

export default function Feedback({ booking, branch }: any) {
    const { props } = usePage<{ flash?: { success?: string } }>();
    const form = useForm({ rating: 5, comment: '' });

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <Head title={`Feedback — ${branch.name}`} />
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-md shadow-sm overflow-hidden">
                <div className="bg-slate-900 text-white px-5 py-4 text-center">
                    <div className="text-[11px] uppercase tracking-wider text-amber-400 font-bold">{branch.name}</div>
                    <h1 className="text-base font-bold mt-1">How was your stay, {booking.guest?.name}?</h1>
                </div>

                <div className="p-6 space-y-4 text-xs">
                    {props.flash?.success ? (
                        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-center font-semibold">
                            {props.flash.success}
                        </div>
                    ) : (
                        <form onSubmit={(e) => { e.preventDefault(); form.post(`/g/feedback/${booking.feedback_token}`); }} className="space-y-4">
                            <div className="flex justify-center gap-2">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        type="button"
                                        key={star}
                                        onClick={() => form.setData('rating', star)}
                                        className="p-1"
                                    >
                                        <Star className={`w-8 h-8 ${star <= form.data.rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}`} />
                                    </button>
                                ))}
                            </div>
                            <textarea
                                placeholder="Share your experience with us..."
                                value={form.data.comment}
                                onChange={(e) => form.setData('comment', e.target.value)}
                                className="w-full px-3 py-2 border rounded"
                                rows={3}
                            />
                            <button type="submit" className="w-full py-2.5 bg-slate-900 text-white font-semibold rounded">
                                Submit Feedback
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
