import React, { useEffect, useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { SocialLinksBar } from '@/Components/SocialLinksBar';
import { ExternalLink, Star } from 'lucide-react';

const ISSUE_CHIPS = [
    'Cleanliness',
    'Food & Room Service',
    'Staff Behavior',
    'AC / Maintenance',
    'Check-in Delay',
];

export default function Feedback({ booking, branch, existingFeedback }: any) {
    const { props } = usePage<{ flash?: { success?: string } }>();
    const [submitted, setSubmitted] = useState<boolean>(Boolean(existingFeedback));
    const [countdown, setCountdown] = useState<number>(2);

    const form = useForm({
        rating: existingFeedback?.rating ?? 5,
        issue_tags: (existingFeedback?.issue_tags ?? []) as string[],
        comment: existingFeedback?.comment ?? '',
    });

    const isLow = form.data.rating <= 3;
    const isGoogleRoute = submitted && form.data.rating >= 4 && Boolean(branch?.google_review_url);

    useEffect(() => {
        if (!isGoogleRoute) return;
        if (countdown <= 0) {
            window.location.href = branch.google_review_url;
            return;
        }
        const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
        return () => clearTimeout(timer);
    }, [isGoogleRoute, countdown, branch?.google_review_url]);

    const toggleTag = (tag: string) => {
        const has = form.data.issue_tags.includes(tag);
        form.setData('issue_tags', has ? form.data.issue_tags.filter((t) => t !== tag) : [...form.data.issue_tags, tag]);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/review/${booking.feedback_token}`, {
            onSuccess: () => {
                setSubmitted(true);
                setCountdown(2);
            },
        });
    };

    return (
        <div className="min-h-screen bg-[#EFECE6] flex items-center justify-center p-4 font-guest text-[#1C1917]">
            <Head title={`Rate Your Stay — ${branch.name}`} />
            <div className="w-full max-w-md bg-[#FAF8F5] border border-[#E6E0D6] rounded-2xl overflow-hidden">
                <div className="bg-[#1C1917] text-[#FAF8F5] px-6 py-7 text-center space-y-2">
                    {branch.logo_path && (
                        <img src={branch.logo_path} alt={branch.name} className="h-11 mx-auto rounded-full bg-[#FAF8F5] p-1" />
                    )}
                    <div className="text-[10px] uppercase tracking-[0.22em] text-[#F59E0B] font-semibold">{branch.name}</div>
                    <h1 className="font-editorial text-2xl font-semibold leading-snug">
                        How was your stay, {booking.guest?.name?.split(' ')[0]}?
                    </h1>
                </div>

                <div className="p-6 space-y-5 text-xs">
                    {submitted && form.data.rating >= 4 ? (
                        <div className="p-5 bg-[#3F6212]/10 border border-[#3F6212]/25 text-[#3F6212] rounded-2xl text-center space-y-3">
                            <div className="font-editorial text-xl font-semibold text-[#1C1917]">
                                Thank you for the {form.data.rating}-Star Rating
                            </div>
                            {branch?.google_review_url ? (
                                <>
                                    <p className="text-[#57534E]">
                                        Redirecting to Google Maps in <strong>{countdown}s</strong> to share your experience...
                                    </p>
                                    <a
                                        href={branch.google_review_url}
                                        className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#3F6212] text-[#FAF8F5] font-semibold rounded-full active:scale-[0.98]"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5" /> Open Google Maps
                                    </a>
                                </>
                            ) : (
                                <p className="text-[#57534E]">We truly appreciate your kind words.</p>
                            )}
                        </div>
                    ) : submitted && isLow ? (
                        <div className="p-5 bg-[#F3EFEA] border border-[#E6E0D6] rounded-2xl text-center space-y-2">
                            <div className="font-editorial text-lg font-semibold text-[#1C1917]">Thank you for your candor</div>
                            <p className="text-[#57534E] leading-relaxed">
                                {props.flash?.success || 'Our General Manager has been alerted and will review this privately.'}
                            </p>
                        </div>
                    ) : (
                        <form onSubmit={submit} className="space-y-5">
                            <div className="flex justify-center gap-2.5 py-2">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        type="button"
                                        key={star}
                                        onClick={() => form.setData('rating', star)}
                                        className="p-1 active:scale-[0.92] transition"
                                    >
                                        <Star
                                            className={`w-9 h-9 transition ${
                                                star <= form.data.rating ? 'text-[#B45309] fill-[#B45309]' : 'text-[#E6E0D6]'
                                            }`}
                                        />
                                    </button>
                                ))}
                            </div>

                            {isLow && (
                                <div className="bg-[#FFFFFF] border border-[#991B1B]/25 rounded-2xl p-4 space-y-3">
                                    <div className="font-semibold text-[#991B1B]">
                                        We&apos;re sorry your stay wasn&apos;t 5-star. Tell our manager what went wrong:
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {ISSUE_CHIPS.map((tag) => {
                                            const active = form.data.issue_tags.includes(tag);
                                            return (
                                                <button
                                                    type="button"
                                                    key={tag}
                                                    onClick={() => toggleTag(tag)}
                                                    className={`px-3 py-1 rounded-full border text-[11px] font-medium transition active:scale-[0.98] ${
                                                        active
                                                            ? 'bg-[#991B1B] text-[#FAF8F5] border-[#991B1B]'
                                                            : 'bg-[#FAF8F5] text-[#57534E] border-[#E6E0D6]'
                                                    }`}
                                                >
                                                    {tag}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <textarea
                                        placeholder="Share details so we can make it right..."
                                        value={form.data.comment}
                                        onChange={(e) => form.setData('comment', e.target.value)}
                                        className="w-full px-3 py-2.5 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#B45309]"
                                        rows={3}
                                    />
                                </div>
                            )}

                            {!isLow && (
                                <textarea
                                    placeholder="Share a favorite moment from your stay (optional)..."
                                    value={form.data.comment}
                                    onChange={(e) => form.setData('comment', e.target.value)}
                                    className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E6E0D6] rounded-xl focus:outline-none focus:border-[#B45309]"
                                    rows={2}
                                />
                            )}

                            <button
                                type="submit"
                                disabled={form.processing}
                                className="w-full py-3.5 bg-[#B45309] text-[#FAF8F5] font-semibold rounded-full active:scale-[0.98] transition"
                            >
                                {isLow ? 'Send Privately to Manager' : 'Submit Rating'}
                            </button>
                        </form>
                    )}
                </div>

                <SocialLinksBar branch={branch} />
            </div>
        </div>
    );
}
