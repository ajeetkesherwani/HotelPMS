export function urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

export function detectDeviceType(): 'iOS' | 'Android' | 'Desktop' {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
    if (/Android/i.test(ua)) return 'Android';
    return 'Desktop';
}

export function isIosSafari(): boolean {
    const ua = navigator.userAgent || '';
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const isStandalone = (window.navigator as any).standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    return isIos && !isStandalone;
}

export async function registerAndSubscribePush(
    vapidPublicKey: string,
    postUrl: string,
    extraPayload: Record<string, unknown> = {}
): Promise<PushSubscription | null> {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !vapidPublicKey) {
        return null;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
        return null;
    }

    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    let sub = await registration.pushManager.getSubscription();
    if (!sub) {
        sub = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
        });
    }

    const json = sub.toJSON();
    const csrf = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content;

    await fetch(postUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
        },
        body: JSON.stringify({
            endpoint: json.endpoint,
            keys: json.keys,
            device_type: detectDeviceType(),
            ...extraPayload,
        }),
    });

    return sub;
}

let sharedAudioCtx: AudioContext | null = null;

export function unlockAudioContext() {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume();
    }
}

export function playAlertSound(urgent = false) {
    try {
        unlockAudioContext();
        if (!sharedAudioCtx) return;
        const ctx = sharedAudioCtx;
        const now = ctx.currentTime;

        const notes = urgent ? [880, 660, 880, 660] : [587.33, 880];
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = urgent ? 'sawtooth' : 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.16);
            gain.gain.setValueAtTime(0.15, now + idx * 0.16);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.14);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.16);
            osc.stop(now + idx * 0.16 + 0.15);
        });
    } catch {
        // Ignore audio errors if blocked by browser
    }
}
