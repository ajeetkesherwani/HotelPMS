<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationSoundSetting extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'master_enabled' => 'boolean',
        'quiet_hours_enabled' => 'boolean',
        'event_configs' => 'array',
    ];

    public static function defaultEventConfigs(): array
    {
        return [
            'FOOD_ORDER' => [
                'enabled' => true,
                'sound' => 'kitchen-ding',
                'volume' => 85,
                'repeat_mode' => 'repeat_30s',
                'custom_audio_url' => null,
            ],
            'HOUSEKEEPING_REQUEST' => [
                'enabled' => true,
                'sound' => 'soft-drop',
                'volume' => 75,
                'repeat_mode' => 'once',
                'custom_audio_url' => null,
            ],
            'NEW_BOOKING' => [
                'enabled' => true,
                'sound' => 'brass-bell',
                'volume' => 80,
                'repeat_mode' => 'once',
                'custom_audio_url' => null,
            ],
            'CONCIERGE_APPROVAL' => [
                'enabled' => true,
                'sound' => 'marimba-alert',
                'volume' => 85,
                'repeat_mode' => 'repeat_30s',
                'custom_audio_url' => null,
            ],
            'EMERGENCY_SOS' => [
                'enabled' => true,
                'sound' => 'urgent-pulse',
                'volume' => 100,
                'repeat_mode' => 'continuous',
                'custom_audio_url' => null,
            ],
            'STAFF_REMINDER' => [
                'enabled' => true,
                'sound' => 'double-chime',
                'volume' => 95,
                'repeat_mode' => 'repeat_30s',
                'custom_audio_url' => null,
            ],
            'RECEPTION_ESCALATION' => [
                'enabled' => true,
                'sound' => 'urgent-pulse',
                'volume' => 100,
                'repeat_mode' => 'continuous',
                'custom_audio_url' => null,
            ],
        ];
    }

    public static function forBranch(int $organizationId, ?int $branchId): array
    {
        $record = $branchId
            ? self::where('organization_id', $organizationId)->where('branch_id', $branchId)->first()
            : null;

        $defaults = self::defaultEventConfigs();
        $savedConfigs = $record?->event_configs ?? [];
        $merged = [];
        foreach ($defaults as $key => $def) {
            $merged[$key] = array_merge($def, $savedConfigs[$key] ?? []);
        }

        return [
            'master_enabled' => $record ? (bool) $record->master_enabled : true,
            'quiet_hours_enabled' => $record ? (bool) $record->quiet_hours_enabled : false,
            'quiet_hours_start' => $record?->quiet_hours_start ?? '23:00',
            'quiet_hours_end' => $record?->quiet_hours_end ?? '06:30',
            'event_configs' => $merged,
        ];
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }
}
