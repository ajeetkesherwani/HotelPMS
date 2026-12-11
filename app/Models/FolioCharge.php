<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FolioCharge extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'unit_price' => 'float',
        'amount' => 'float',
        'gst_rate' => 'float',
        'gst_amount' => 'float',
        'service_charge_amount' => 'float',
        'total_amount' => 'float',
        'charged_at' => 'datetime',
    ];

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }
}
