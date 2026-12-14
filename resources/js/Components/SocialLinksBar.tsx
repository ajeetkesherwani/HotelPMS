import React from 'react';
import { Globe } from 'lucide-react';

interface BranchSocial {
    instagram_url?: string | null;
    facebook_url?: string | null;
    youtube_url?: string | null;
    website_url?: string | null;
    google_review_url?: string | null;
}

const InstagramIcon = () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
);

const FacebookIcon = () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
        <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V5c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1V11H7.5v3h2.8v8h3.2z" />
    </svg>
);

const YouTubeIcon = () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
    </svg>
);

const GoogleMapsIcon = () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
    </svg>
);

export function SocialLinksBar({ branch }: { branch?: BranchSocial | null }) {
    if (!branch) return null;

    const links = [
        { key: 'instagram', label: 'Instagram', url: branch.instagram_url, icon: <InstagramIcon />, cls: 'bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 text-white border-transparent' },
        { key: 'facebook', label: 'Facebook', url: branch.facebook_url, icon: <FacebookIcon />, cls: 'bg-[#1877F2] text-white border-[#1877F2]' },
        { key: 'youtube', label: 'YouTube', url: branch.youtube_url, icon: <YouTubeIcon />, cls: 'bg-[#FF0000] text-white border-[#FF0000]' },
        { key: 'google', label: 'Google Maps', url: branch.google_review_url, icon: <GoogleMapsIcon />, cls: 'bg-[#3F6212] text-white border-[#3F6212]' },
        { key: 'website', label: 'Website', url: branch.website_url, icon: <Globe className="w-4 h-4" />, cls: 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]' },
    ].filter((item) => Boolean(item.url && item.url.trim().length > 0));

    if (links.length === 0) return null;

    return (
        <div className="bg-[#F3EFEA] border-t border-[#E6E0D6] px-5 py-5 text-center space-y-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#57534E]">
                Connect &amp; Follow Us
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
                {links.map((l) => (
                    <a
                        key={l.key}
                        href={l.url!}
                        target="_blank"
                        rel="noreferrer"
                        title={l.label}
                        aria-label={l.label}
                        className={`w-10 h-10 inline-flex items-center justify-center rounded-full border active:scale-[0.98] transition ${l.cls}`}
                    >
                        {l.icon}
                    </a>
                ))}
            </div>
        </div>
    );
}
