<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GuestDevice extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'push_subscription_json' => 'array',
        'is_pwa_installed' => 'boolean',
        'promo_opt_in' => 'boolean',
        'last_active_at' => 'datetime',
    ];

    public function guest(): BelongsTo
    {
        return $this->belongsTo(Guest::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }
}
