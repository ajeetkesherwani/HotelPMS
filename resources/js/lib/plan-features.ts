export type PlanFeatureKey =
    | 'otaSync'
    | 'smartPricing'
    | 'pwaPushMarketing'
    | 'customRingtones'
    | 'formCExport';

export interface PlanFeatureMeta {
    key: PlanFeatureKey;
    title: string;
    tagline: string;
    description: string;
    category: string;
}

export const PLAN_FEATURES_METADATA: Record<PlanFeatureKey, PlanFeatureMeta> = {
    otaSync: {
        key: 'otaSync',
        title: 'OTA Calendar Sync (Airbnb, Booking.com, Agoda)',
        tagline: 'Prevent double bookings with live iCal sync',
        description:
            'Two-way iCal calendar syncing across major OTAs to keep room availability updated automatically and prevent double bookings.',
        category: 'Distribution',
    },
    smartPricing: {
        key: 'smartPricing',
        title: 'Automated Smart Pricing & Yield Rules',
        tagline: 'Dynamic occupancy & festival rate automation',
        description:
            'Automatically increase or adjust room rates when occupancy hits target thresholds (e.g., +15% above 80% occupancy) alongside festival rate calendars.',
        category: 'Revenue',
    },
    pwaPushMarketing: {
        key: 'pwaPushMarketing',
        title: 'Branded Guest PWA & Repeat-Booking Push Campaigns',
        tagline: 'Win repeat stays with zero OTA commissions',
        description:
            "Guests save your hotel's QR concierge app to their phone home screen, letting you send direct discount push notifications after checkout to win repeat stays without OTA commissions.",
        category: 'Guest Retention',
    },
    customRingtones: {
        key: 'customRingtones',
        title: 'Custom Ringtones & 3-Tier Escalation Alerts',
        tagline: '0m ring, 5m reminder & 15m reception escalation',
        description:
            'Distinct audio alerts for Food Orders, Housekeeping, Bookings, and SOS—with custom MP3 upload support and automatic 5-min / 15-min reception escalation.',
        category: 'Operations',
    },
    formCExport: {
        key: 'formCExport',
        title: 'Foreign Guest Form C & Police Register Export',
        tagline: '1-click statutory compliance exports',
        description:
            'One-click compliant Form C data export for foreign nationals alongside printable/Excel Police Guest Registers with ID attachments.',
        category: 'Compliance',
    },
};

export const PLAN_FEATURE_LIST: PlanFeatureMeta[] = Object.values(PLAN_FEATURES_METADATA);
