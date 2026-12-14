<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Branch extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'weekend_days' => 'array',
        'local_essentials' => 'array',
        'late_checkout_2h_fee' => 'float',
        'late_checkout_4h_fee' => 'float',
        'fb_gst_rate' => 'float',
        'fb_service_charge_rate' => 'float',
        'laundry_gst_rate' => 'float',
        'is_active' => 'boolean',
        'auto_assign_tasks' => 'boolean',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function roomCategories(): HasMany
    {
        return $this->hasMany(RoomCategory::class);
    }

    public function rooms(): HasMany
    {
        return $this->hasMany(Room::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }
}
