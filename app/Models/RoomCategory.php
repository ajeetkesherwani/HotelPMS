<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RoomCategory extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'base_rate' => 'float',
        'weekend_rate' => 'float',
        'extra_bed_charge' => 'float',
        'meal_plans' => 'array',
        'amenities' => 'array',
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function rooms(): HasMany
    {
        return $this->hasMany(Room::class);
    }

    public function rateOverrides(): HasMany
    {
        return $this->hasMany(RateOverride::class);
    }
}
