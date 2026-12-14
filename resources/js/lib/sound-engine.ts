export type SoundEventType =
    | 'FOOD_ORDER'
    | 'HOUSEKEEPING_REQUEST'
    | 'NEW_BOOKING'
    | 'CONCIERGE_APPROVAL'
    | 'EMERGENCY_SOS'
    | 'STAFF_REMINDER'
    | 'RECEPTION_ESCALATION';

export type BuiltInSoundKey =
    | 'brass-bell'
    | 'double-chime'
    | 'kitchen-ding'
    | 'soft-drop'
    | 'marimba-alert'
    | 'urgent-pulse'
    | 'custom';

export type RepeatMode = 'once' | 'repeat_30s' | 'continuous';

export interface EventSoundConfig {
    enabled: boolean;
    sound: BuiltInSoundKey;
    volume: number; // 0-100
    repeat_mode: RepeatMode;
    custom_audio_url?: string | null;
}

export interface HotelSoundSettings {
    master_enabled: boolean;
    quiet_hours_enabled: boolean;
    quiet_hours_start: string;
    quiet_hours_end: string;
    event_configs: Record<SoundEventType, EventSoundConfig>;
}

export const SOUND_LIBRARY: { key: BuiltInSoundKey; label: string; description: string }[] = [
    { key: 'brass-bell', label: 'Brass Bell', description: 'Classic Reception Desk Ding' },
    { key: 'double-chime', label: 'Double Chime', description: 'Pleasant Two-Tone Chime' },
    { key: 'kitchen-ding', label: 'Kitchen Ding', description: 'Sharp Metal Kitchen Bell' },
    { key: 'soft-drop', label: 'Soft Drop', description: 'Gentle Minimalist Pop/Drop' },
    { key: 'marimba-alert', label: 'Marimba Alert', description: 'Warm Ascending Notes' },
    { key: 'urgent-pulse', label: 'Urgent Pulse', description: 'High-Priority Triple Alarm for SOS' },
];

export const EVENT_CHANNELS: { key: SoundEventType; label: string; description: string }[] = [
    { key: 'FOOD_ORDER', label: 'Food Order', description: 'New room service / kitchen order' },
    { key: 'HOUSEKEEPING_REQUEST', label: 'Housekeeping Request', description: 'Free amenities, room cleaning, or DND toggle' },
    { key: 'NEW_BOOKING', label: 'New Booking', description: 'New QR self-booking or online pre-check-in' },
    { key: 'CONCIERGE_APPROVAL', label: 'Concierge & Approval', description: 'Late check-out, cab booking, or discount approval' },
    { key: 'EMERGENCY_SOS', label: 'Emergency SOS', description: 'Urgent / medical assistance from Guest Room QR' },
    { key: 'STAFF_REMINDER', label: 'Staff Reminder (+5m)', description: 'Second louder ringtone when assigned task is unstarted' },
    { key: 'RECEPTION_ESCALATION', label: 'Reception Escalation (+15m)', description: 'Urgent alarm at Front Desk & Owner for unstarted tasks' },
];

class SoundEngine {
    private ctx: AudioContext | null = null;
    private settings: HotelSoundSettings | null = null;
    private activeLoops: Map<string, number> = new Map();
    private activeAudio: HTMLAudioElement | null = null;

    public setSettings(settings: HotelSoundSettings | null | undefined) {
        if (settings) {
            this.settings = settings;
        }
    }

    public isLocalMuted(): boolean {
        return localStorage.getItem('atithi_local_muted') === '1';
    }

    public setLocalMuted(muted: boolean) {
        localStorage.setItem('atithi_local_muted', muted ? '1' : '0');
        if (muted) {
            this.stopAllLoops();
        }
    }

    public getLocalVolume(): number {
        const raw = localStorage.getItem('atithi_local_volume');
        const num = raw !== null ? Number(raw) : 100;
        return Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : 100;
    }

    public setLocalVolume(vol: number) {
        localStorage.setItem('atithi_local_volume', String(Math.max(0, Math.min(100, vol))));
    }

    public isAudioUnlocked(): boolean {
        return Boolean(this.ctx && this.ctx.state === 'running');
    }

    public async unlock(): Promise<boolean> {
        try {
            const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioCtx) return false;
            if (!this.ctx) {
                this.ctx = new AudioCtx();
            }
            if (this.ctx.state === 'suspended') {
                await this.ctx.resume();
            }
            return this.ctx.state === 'running';
        } catch {
            return false;
        }
    }

    public isInQuietHours(settings?: HotelSoundSettings | null): boolean {
        const s = settings ?? this.settings;
        if (!s || !s.quiet_hours_enabled) return false;
        const now = new Date();
        const cur = now.getHours() * 60 + now.getMinutes();
        const [sh, sm] = (s.quiet_hours_start || '23:00').split(':').map(Number);
        const [eh, em] = (s.quiet_hours_end || '06:30').split(':').map(Number);
        const start = sh * 60 + sm;
        const end = eh * 60 + em;
        if (start <= end) {
            return cur >= start && cur < end;
        }
        return cur >= start || cur < end;
    }

    public shouldPlayEvent(eventType: SoundEventType): boolean {
        if (this.isLocalMuted()) return false;
        if (!this.settings) return true;
        if (!this.settings.master_enabled) return false;
        const cfg = this.settings.event_configs?.[eventType];
        if (!cfg || !cfg.enabled) return false;
        if (eventType !== 'EMERGENCY_SOS' && this.isInQuietHours(this.settings)) {
            if (eventType === 'HOUSEKEEPING_REQUEST' || eventType === 'NEW_BOOKING') {
                return false;
            }
        }
        return true;
    }

    public async play(eventType: SoundEventType, override?: Partial<EventSoundConfig>): Promise<void> {
        if (!override && !this.shouldPlayEvent(eventType)) return;

        const cfg = {
            ...(this.settings?.event_configs?.[eventType] ?? {
                enabled: true,
                sound: 'double-chime' as BuiltInSoundKey,
                volume: 80,
                repeat_mode: 'once' as RepeatMode,
                custom_audio_url: null,
            }),
            ...override,
        };

        const effectiveVol = Math.max(0, Math.min(1, (cfg.volume / 100) * (this.getLocalVolume() / 100)));
        if (effectiveVol <= 0) return;

        await this.preview(cfg.sound, Math.round(effectiveVol * 100), cfg.custom_audio_url);
    }

    public async preview(sound: BuiltInSoundKey, volumePct = 80, customUrl?: string | null): Promise<void> {
        const gainVal = Math.max(0.01, Math.min(1, volumePct / 100));

        if (sound === 'custom' && customUrl) {
            try {
                if (this.activeAudio) {
                    this.activeAudio.pause();
                    this.activeAudio.currentTime = 0;
                }
                const audio = new Audio(customUrl);
                audio.volume = gainVal;
                this.activeAudio = audio;
                await audio.play();
                return;
            } catch {
                // Fallback to double-chime if custom audio fails
            }
        }

        const unlocked = await this.unlock();
        if (!unlocked || !this.ctx) return;

        const ctx = this.ctx;
        const now = ctx.currentTime;

        const playTone = (freq: number, startOffset: number, duration: number, type: OscillatorType, vol = gainVal) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now + startOffset);
            gain.gain.setValueAtTime(0.001, now + startOffset);
            gain.gain.exponentialRampToValueAtTime(Math.max(0.01, vol * 0.35), now + startOffset + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + startOffset);
            osc.stop(now + startOffset + duration + 0.02);
        };

        switch (sound) {
            case 'brass-bell':
                playTone(1046.5, 0, 0.9, 'sine', gainVal);
                playTone(2093.0, 0, 0.5, 'triangle', gainVal * 0.4);
                break;
            case 'double-chime':
                playTone(587.33, 0, 0.25, 'sine', gainVal);
                playTone(880.0, 0.16, 0.45, 'sine', gainVal);
                break;
            case 'kitchen-ding':
                playTone(1567.98, 0, 0.65, 'triangle', gainVal);
                playTone(3135.96, 0, 0.35, 'sine', gainVal * 0.35);
                break;
            case 'soft-drop': {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(520, now);
                osc.frequency.exponentialRampToValueAtTime(860, now + 0.12);
                gain.gain.setValueAtTime(gainVal * 0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.2);
                break;
            }
            case 'marimba-alert':
                playTone(523.25, 0, 0.22, 'sine', gainVal);
                playTone(659.25, 0.12, 0.22, 'sine', gainVal);
                playTone(783.99, 0.24, 0.38, 'sine', gainVal);
                break;
            case 'urgent-pulse':
                playTone(880, 0, 0.18, 'sawtooth', gainVal * 0.7);
                playTone(660, 0.2, 0.18, 'sawtooth', gainVal * 0.7);
                playTone(880, 0.4, 0.18, 'sawtooth', gainVal * 0.7);
                playTone(660, 0.6, 0.25, 'sawtooth', gainVal * 0.7);
                break;
            default:
                playTone(587.33, 0, 0.25, 'sine', gainVal);
                playTone(880.0, 0.16, 0.45, 'sine', gainVal);
        }
    }

    public startLoop(loopKey: string, eventType: SoundEventType) {
        if (this.activeLoops.has(loopKey)) return;
        if (!this.shouldPlayEvent(eventType)) return;

        const cfg = this.settings?.event_configs?.[eventType];
        const repeatMode: RepeatMode = cfg?.repeat_mode ?? (eventType === 'EMERGENCY_SOS' ? 'continuous' : 'once');

        this.play(eventType);

        if (repeatMode === 'once') return;

        const intervalMs = repeatMode === 'continuous' ? 3500 : 30000;
        const id = window.setInterval(() => {
            if (!this.shouldPlayEvent(eventType)) {
                this.stopLoop(loopKey);
                return;
            }
            this.play(eventType);
        }, intervalMs);

        this.activeLoops.set(loopKey, id);
    }

    public stopLoop(loopKey: string) {
        const id = this.activeLoops.get(loopKey);
        if (id !== undefined) {
            clearInterval(id);
            this.activeLoops.delete(loopKey);
        }
    }

    public syncActiveLoops(activeKeys: { key: string; eventType: SoundEventType }[]) {
        const incomingSet = new Set(activeKeys.map((a) => a.key));
        for (const existingKey of Array.from(this.activeLoops.keys())) {
            if (!incomingSet.has(existingKey)) {
                this.stopLoop(existingKey);
            }
        }
        for (const item of activeKeys) {
            if (!this.activeLoops.has(item.key)) {
                this.startLoop(item.key, item.eventType);
            }
        }
    }

    public stopAllLoops() {
        for (const id of this.activeLoops.values()) {
            clearInterval(id);
        }
        this.activeLoops.clear();
    }
}

export const soundEngine = new SoundEngine();
