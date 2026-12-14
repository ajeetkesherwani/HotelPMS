import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { useTranslation } from '@/i18n/translations';
import {
    BuiltInSoundKey,
    EVENT_CHANNELS,
    HotelSoundSettings,
    RepeatMode,
    SOUND_LIBRARY,
    SoundEventType,
    soundEngine,
} from '@/lib/sound-engine';
import { Bell, Moon, Play, Upload, Volume2 } from 'lucide-react';

export default function SettingsIndex({ organization, activeBranch, soundSettings }: any) {
    const { t } = useTranslation();
    const initialTab = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab') === 'sounds'
        ? 'sounds'
        : 'property';
    const [tab, setTab] = useState<'property' | 'sounds'>(initialTab);
    const [uploadingEvent, setUploadingEvent] = useState<string | null>(null);

    const soundForm = useForm<HotelSoundSettings>({
        master_enabled: soundSettings?.master_enabled ?? true,
        quiet_hours_enabled: soundSettings?.quiet_hours_enabled ?? false,
        quiet_hours_start: soundSettings?.quiet_hours_start ?? '23:00',
        quiet_hours_end: soundSettings?.quiet_hours_end ?? '06:30',
        event_configs: soundSettings?.event_configs ?? {},
    });

    const updateEventCfg = (eventKey: SoundEventType, patch: Record<string, any>) => {
        soundForm.setData('event_configs', {
            ...soundForm.data.event_configs,
            [eventKey]: {
                ...soundForm.data.event_configs[eventKey],
                ...patch,
            },
        });
    };

    const handleCustomUpload = async (eventKey: SoundEventType, file: File | null) => {
        if (!file) return;
        if (file.size > 512 * 1024) {
            alert('Audio file must be 500 KB or smaller.');
            return;
        }
        setUploadingEvent(eventKey);
        try {
            const fd = new FormData();
            fd.append('event_type', eventKey);
            fd.append('audio', file);
            const csrf = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content;
            const res = await fetch('/settings/sounds/upload', {
                method: 'POST',
                headers: csrf ? { 'X-CSRF-TOKEN': csrf } : {},
                body: fd,
            });
            if (res.ok) {
                const json = await res.json();
                updateEventCfg(eventKey, { sound: 'custom', custom_audio_url: json.url });
            }
        } finally {
            setUploadingEvent(null);
        }
    };

    const branchForm = useForm({
        name: activeBranch?.name ?? '',
        description: activeBranch?.description ?? '',
        email: activeBranch?.email ?? '',
        phone: activeBranch?.phone ?? '',
        address: activeBranch?.address ?? '',
        city: activeBranch?.city ?? '',
        state: activeBranch?.state ?? '',
        gstin: activeBranch?.gstin ?? '',
        checkin_time: activeBranch?.checkin_time ?? '12:00',
        checkout_time: activeBranch?.checkout_time ?? '11:00',
        late_checkout_2h_fee: activeBranch?.late_checkout_2h_fee ?? 500,
        late_checkout_4h_fee: activeBranch?.late_checkout_4h_fee ?? 1000,
        weekend_days: activeBranch?.weekend_days ?? ['Sat', 'Sun'],
        fb_gst_rate: activeBranch?.fb_gst_rate ?? 5,
        fb_service_charge_rate: activeBranch?.fb_service_charge_rate ?? 5,
        laundry_gst_rate: activeBranch?.laundry_gst_rate ?? 18,
        auto_assign_tasks: activeBranch?.auto_assign_tasks ?? false,
        sla_amenity_minutes: activeBranch?.sla_amenity_minutes ?? 10,
        sla_food_minutes: activeBranch?.sla_food_minutes ?? 30,
        sla_housekeeping_minutes: activeBranch?.sla_housekeeping_minutes ?? 25,
        sla_maintenance_minutes: activeBranch?.sla_maintenance_minutes ?? 45,
        staff_reminder_delay_minutes: activeBranch?.staff_reminder_delay_minutes ?? 5,
        reception_escalation_delay_minutes: activeBranch?.reception_escalation_delay_minutes ?? 15,
        google_review_url: activeBranch?.google_review_url ?? '',
        instagram_url: activeBranch?.instagram_url ?? '',
        facebook_url: activeBranch?.facebook_url ?? '',
        youtube_url: activeBranch?.youtube_url ?? '',
        website_url: activeBranch?.website_url ?? '',
        logo: null as File | null,
    });

    const newBranchForm = useForm({ name: '', city: '', state: '', address: '', phone: '', gstin: '' });

    const toggleWeekendDay = (day: string) => {
        const current: string[] = branchForm.data.weekend_days;
        branchForm.setData('weekend_days', current.includes(day) ? current.filter((d) => d !== day) : [...current, day]);
    };

    return (
        <AppLayout title={t('settings')}>
            <Head title={t('settings')} />

            <div className="flex flex-wrap items-center gap-1 bg-white border border-slate-200 p-1 rounded w-fit mb-4 text-xs font-semibold">
                <button
                    onClick={() => setTab('property')}
                    className={`px-3.5 py-1.5 rounded ${tab === 'property' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                >
                    Property &amp; GST Engine
                </button>
                <button
                    onClick={() => setTab('sounds')}
                    className={`px-3.5 py-1.5 rounded flex items-center gap-1.5 ${tab === 'sounds' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                >
                    <Volume2 className="w-3.5 h-3.5" /> Sounds &amp; Alerts
                </button>
                <a
                    href="/dashboard/settings/facilities"
                    className="px-3.5 py-1.5 rounded text-slate-600 hover:bg-slate-100"
                >
                    Facilities &amp; Amenities
                </a>
                <a
                    href="/dashboard/settings/gallery"
                    className="px-3.5 py-1.5 rounded text-slate-600 hover:bg-slate-100"
                >
                    Photo Gallery
                </a>
            </div>

            {tab === 'sounds' && (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        soundForm.post('/settings/sounds');
                    }}
                    className="space-y-4 text-xs"
                >
                    {/* Master Toggle & Quiet Hours */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-white border border-slate-200 rounded p-4 flex items-center justify-between">
                            <div>
                                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                                    <Bell className="w-4 h-4 text-amber-600" />
                                    Master Hotel Sound Alerts
                                </div>
                                <div className="text-slate-500 mt-0.5">
                                    Enable or disable sound alerts globally for {activeBranch?.name}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => soundForm.setData('master_enabled', !soundForm.data.master_enabled)}
                                className={`w-12 h-6 rounded-full transition relative ${
                                    soundForm.data.master_enabled ? 'bg-emerald-600' : 'bg-slate-300'
                                }`}
                            >
                                <span
                                    className={`block w-4 h-4 bg-white rounded-full absolute top-1 transition ${
                                        soundForm.data.master_enabled ? 'left-7' : 'left-1'
                                    }`}
                                />
                            </button>
                        </div>

                        <div className="bg-white border border-slate-200 rounded p-4 space-y-2.5">
                            <div className="flex items-center justify-between">
                                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                                    <Moon className="w-4 h-4 text-indigo-600" />
                                    Quiet Hours (Auto-Mute Non-Urgent)
                                </div>
                                <button
                                    type="button"
                                    onClick={() => soundForm.setData('quiet_hours_enabled', !soundForm.data.quiet_hours_enabled)}
                                    className={`w-12 h-6 rounded-full transition relative ${
                                        soundForm.data.quiet_hours_enabled ? 'bg-indigo-600' : 'bg-slate-300'
                                    }`}
                                >
                                    <span
                                        className={`block w-4 h-4 bg-white rounded-full absolute top-1 transition ${
                                            soundForm.data.quiet_hours_enabled ? 'left-7' : 'left-1'
                                        }`}
                                    />
                                </button>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="flex-1">
                                    <label className="block text-[11px] text-slate-500 mb-0.5">From</label>
                                    <input
                                        type="time"
                                        value={soundForm.data.quiet_hours_start}
                                        onChange={(e) => soundForm.setData('quiet_hours_start', e.target.value)}
                                        className="w-full px-2 py-1 border rounded"
                                    />
                                </div>
                                <div className="flex-1">
                                    <label className="block text-[11px] text-slate-500 mb-0.5">To (Emergency SOS stays active)</label>
                                    <input
                                        type="time"
                                        value={soundForm.data.quiet_hours_end}
                                        onChange={(e) => soundForm.setData('quiet_hours_end', e.target.value)}
                                        className="w-full px-2 py-1 border rounded"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Per-Event Configuration Table */}
                    <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                                <tr>
                                    <th className="px-4 py-3">Event Channel</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Ringtone / Audio</th>
                                    <th className="px-4 py-3">Volume</th>
                                    <th className="px-4 py-3">Repeat / Loop</th>
                                    <th className="px-4 py-3 text-right">Preview</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {EVENT_CHANNELS.map((ch) => {
                                    const cfg = soundForm.data.event_configs[ch.key];
                                    if (!cfg) return null;
                                    return (
                                        <tr key={ch.key}>
                                            <td className="px-4 py-3">
                                                <div className="font-bold text-slate-900">{ch.label}</div>
                                                <div className="text-[11px] text-slate-500">{ch.description}</div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <button
                                                    type="button"
                                                    onClick={() => updateEventCfg(ch.key, { enabled: !cfg.enabled })}
                                                    className={`px-2.5 py-1 rounded font-bold text-[11px] border ${
                                                        cfg.enabled
                                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                            : 'bg-slate-100 text-slate-500 border-slate-200'
                                                    }`}
                                                >
                                                    {cfg.enabled ? 'Enabled' : 'Disabled'}
                                                </button>
                                            </td>
                                            <td className="px-4 py-3 space-y-1.5">
                                                <select
                                                    value={cfg.sound}
                                                    onChange={(e) => updateEventCfg(ch.key, { sound: e.target.value as BuiltInSoundKey })}
                                                    className="w-48 px-2 py-1.5 border rounded bg-white"
                                                >
                                                    {SOUND_LIBRARY.map((s) => (
                                                        <option key={s.key} value={s.key}>
                                                            {s.label} — {s.description}
                                                        </option>
                                                    ))}
                                                    <option value="custom">Custom Uploaded Audio (.mp3/.wav)</option>
                                                </select>
                                                <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer hover:text-slate-900">
                                                    <Upload className="w-3 h-3" />
                                                    <span>
                                                        {uploadingEvent === ch.key
                                                            ? 'Uploading...'
                                                            : cfg.custom_audio_url
                                                              ? 'Replace custom audio (max 500KB)'
                                                              : 'Upload .mp3 / .wav (max 500KB)'}
                                                    </span>
                                                    <input
                                                        type="file"
                                                        accept=".mp3,.wav,audio/mpeg,audio/wav"
                                                        className="hidden"
                                                        onChange={(e) => handleCustomUpload(ch.key, e.target.files?.[0] ?? null)}
                                                    />
                                                </label>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2 w-32">
                                                    <input
                                                        type="range"
                                                        min={0}
                                                        max={100}
                                                        value={cfg.volume}
                                                        onChange={(e) => updateEventCfg(ch.key, { volume: Number(e.target.value) })}
                                                        className="w-full"
                                                    />
                                                    <span className="font-mono w-8 text-right">{cfg.volume}%</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <select
                                                    value={cfg.repeat_mode}
                                                    onChange={(e) => updateEventCfg(ch.key, { repeat_mode: e.target.value as RepeatMode })}
                                                    className="px-2 py-1.5 border rounded bg-white"
                                                >
                                                    <option value="once">Play Once</option>
                                                    <option value="repeat_30s">Repeat Every 30s Until Accepted</option>
                                                    <option value="continuous">Continuous Loop Until Acknowledged</option>
                                                </select>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => soundEngine.preview(cfg.sound, cfg.volume, cfg.custom_audio_url)}
                                                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded inline-flex items-center gap-1"
                                                >
                                                    <Play className="w-3 h-3" /> Preview
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <button
                        type="submit"
                        disabled={soundForm.processing}
                        className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded"
                    >
                        Save Sound &amp; Ringtone Settings
                    </button>
                </form>
            )}

            {tab === 'property' && <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
                {/* Hotel Settings & Tax Engine */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        branchForm.post('/settings/branch', { forceFormData: true });
                    }}
                    className="lg:col-span-2 bg-white border border-slate-200 rounded p-5 space-y-4"
                >
                    <div className="font-bold text-sm text-slate-900">Property Settings, Logo & Indian GST Engine</div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block font-semibold mb-1">Hotel Name</label>
                            <input value={branchForm.data.name} onChange={(e) => branchForm.setData('name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">GSTIN</label>
                            <input value={branchForm.data.gstin} onChange={(e) => branchForm.setData('gstin', e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono uppercase" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Reception Phone</label>
                            <input value={branchForm.data.phone} onChange={(e) => branchForm.setData('phone', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Email</label>
                            <input value={branchForm.data.email} onChange={(e) => branchForm.setData('email', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div className="col-span-2">
                            <label className="block font-semibold mb-1">Address</label>
                            <input value={branchForm.data.address} onChange={(e) => branchForm.setData('address', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Check-in Time</label>
                            <input type="time" value={branchForm.data.checkin_time} onChange={(e) => branchForm.setData('checkin_time', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Check-out Time</label>
                            <input type="time" value={branchForm.data.checkout_time} onChange={(e) => branchForm.setData('checkout_time', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">2-Hour Late Check-out Fee (₹)</label>
                            <input type="number" min="0" value={branchForm.data.late_checkout_2h_fee} onChange={(e) => branchForm.setData('late_checkout_2h_fee', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">4-Hour Late Check-out Fee (₹)</label>
                            <input type="number" min="0" value={branchForm.data.late_checkout_4h_fee} onChange={(e) => branchForm.setData('late_checkout_4h_fee', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                    </div>

                    <div>
                        <label className="block font-semibold mb-1.5">Weekend Days (Auto-applies Weekend Room Rates)</label>
                        <div className="flex flex-wrap gap-2">
                            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                                <button
                                    type="button"
                                    key={d}
                                    onClick={() => toggleWeekendDay(d)}
                                    className={`px-3 py-1 rounded border font-semibold ${
                                        branchForm.data.weekend_days.includes(d) ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600'
                                    }`}
                                >
                                    {d}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 border-t pt-3">
                        <div>
                            <label className="block font-semibold mb-1">F&B GST %</label>
                            <input type="number" step="0.5" value={branchForm.data.fb_gst_rate} onChange={(e) => branchForm.setData('fb_gst_rate', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">F&B Service Charge %</label>
                            <input type="number" step="0.5" value={branchForm.data.fb_service_charge_rate} onChange={(e) => branchForm.setData('fb_service_charge_rate', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                        <div>
                            <label className="block font-semibold mb-1">Laundry GST %</label>
                            <input type="number" step="0.5" value={branchForm.data.laundry_gst_rate} onChange={(e) => branchForm.setData('laundry_gst_rate', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                        </div>
                    </div>

                    <div className="border-t pt-3 space-y-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="font-bold text-slate-900">Staff Task Auto-Assignment &amp; SLA Targets</div>
                                <div className="text-slate-500">Automatically assign incoming Room QR requests &amp; tickets to floor/least-busy on-duty staff.</div>
                            </div>
                            <label className="flex items-center gap-2 font-semibold cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={branchForm.data.auto_assign_tasks}
                                    onChange={(e) => branchForm.setData('auto_assign_tasks', e.target.checked)}
                                />
                                Enable Auto-Assign
                            </label>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                                <label className="block font-semibold mb-1">Amenities SLA (min)</label>
                                <input type="number" min="1" value={branchForm.data.sla_amenity_minutes} onChange={(e) => branchForm.setData('sla_amenity_minutes', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Room Cleaning SLA (min)</label>
                                <input type="number" min="1" value={branchForm.data.sla_housekeeping_minutes} onChange={(e) => branchForm.setData('sla_housekeeping_minutes', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Food Delivery SLA (min)</label>
                                <input type="number" min="1" value={branchForm.data.sla_food_minutes} onChange={(e) => branchForm.setData('sla_food_minutes', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Maintenance SLA (min)</label>
                                <input type="number" min="1" value={branchForm.data.sla_maintenance_minutes} onChange={(e) => branchForm.setData('sla_maintenance_minutes', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Staff Reminder Delay (min)</label>
                                <input type="number" min="1" value={branchForm.data.staff_reminder_delay_minutes} onChange={(e) => branchForm.setData('staff_reminder_delay_minutes', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Reception Escalation Delay (min)</label>
                                <input type="number" min="1" value={branchForm.data.reception_escalation_delay_minutes} onChange={(e) => branchForm.setData('reception_escalation_delay_minutes', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                        </div>
                    </div>

                    <div className="border-t pt-3 space-y-2.5">
                        <div className="font-bold text-slate-900">Social &amp; Google Maps Review Links (Optional)</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="sm:col-span-2">
                                <label className="block font-semibold mb-1">Google Maps Review URL</label>
                                <input type="url" placeholder="https://g.page/r/..." value={branchForm.data.google_review_url} onChange={(e) => branchForm.setData('google_review_url', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Instagram URL</label>
                                <input type="url" placeholder="https://instagram.com/..." value={branchForm.data.instagram_url} onChange={(e) => branchForm.setData('instagram_url', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Facebook URL</label>
                                <input type="url" placeholder="https://facebook.com/..." value={branchForm.data.facebook_url} onChange={(e) => branchForm.setData('facebook_url', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">YouTube URL</label>
                                <input type="url" placeholder="https://youtube.com/..." value={branchForm.data.youtube_url} onChange={(e) => branchForm.setData('youtube_url', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Website URL</label>
                                <input type="url" placeholder="https://yourhotel.com" value={branchForm.data.website_url} onChange={(e) => branchForm.setData('website_url', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block font-semibold mb-1">Hotel Logo (Invoices & QR App)</label>
                        <input type="file" accept="image/*" onChange={(e) => branchForm.setData('logo', e.target.files?.[0] ?? null)} />
                    </div>

                    <button type="submit" className="px-4 py-2 bg-slate-900 text-white font-semibold rounded">{t('save_changes')}</button>
                </form>

                {/* SaaS Subscription & Add Branch */}
                <div className="space-y-4">
                    <div className="bg-white border border-slate-200 rounded p-4 space-y-3">
                        <div className="font-bold text-sm text-slate-900">Active Subscription &amp; Plan Limits</div>
                        <div className="text-slate-600 space-y-0.5">
                            <div>Current Plan: <span className="font-bold uppercase text-amber-700">{organization.subscription_plan}</span></div>
                            <div>Max Rooms: {organization.max_rooms} · Max Branches: {organization.max_branches}</div>
                            <div>Valid Until: {organization.plan_valid_until}</div>
                        </div>
                        <a
                            href="/dashboard/subscription"
                            className="block w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-center font-semibold rounded"
                        >
                            Manage / Upgrade Subscription →
                        </a>
                    </div>

                    <form onSubmit={(e) => { e.preventDefault(); newBranchForm.post('/settings/branches', { onSuccess: () => newBranchForm.reset() }); }} className="bg-white border border-slate-200 rounded p-4 space-y-2.5">
                        <div className="font-bold text-sm text-slate-900">Add New Hotel Branch</div>
                        <input placeholder="Property Name *" value={newBranchForm.data.name} onChange={(e) => newBranchForm.setData('name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <div className="grid grid-cols-2 gap-2">
                            <input placeholder="City *" value={newBranchForm.data.city} onChange={(e) => newBranchForm.setData('city', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                            <input placeholder="State *" value={newBranchForm.data.state} onChange={(e) => newBranchForm.setData('state', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                        </div>
                        <input placeholder="Address *" value={newBranchForm.data.address} onChange={(e) => newBranchForm.setData('address', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <input placeholder="Phone *" value={newBranchForm.data.phone} onChange={(e) => newBranchForm.setData('phone', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">Create Property</button>
                    </form>
                </div>
            </div>}
        </AppLayout>
    );
}
