<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffNotification extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'target_roles' => 'array',
        'is_ringing' => 'boolean',
        'is_acknowledged' => 'boolean',
        'acknowledged_at' => 'datetime',
    ];

    public static function emit(array $attributes): self
    {
        return self::create([
            'is_ringing' => true,
            'is_acknowledged' => false,
            ...$attributes,
        ]);
    }

    public static function acknowledgeEntity(string $entityType, int $entityId, ?int $userId = null): void
    {
        self::where('entity_type', $entityType)
            ->where('entity_id', $entityId)
            ->where('is_acknowledged', false)
            ->update([
                'is_acknowledged' => true,
                'is_ringing' => false,
                'acknowledged_by_id' => $userId,
                'acknowledged_at' => now(),
            ]);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function acknowledgedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'acknowledged_by_id');
    }
}
