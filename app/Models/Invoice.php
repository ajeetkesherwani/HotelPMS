<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Invoice extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'room_subtotal' => 'float',
        'fb_subtotal' => 'float',
        'other_subtotal' => 'float',
        'discount_amount' => 'float',
        'cgst_amount' => 'float',
        'sgst_amount' => 'float',
        'service_charge_amount' => 'float',
        'grand_total' => 'float',
        'paid_amount' => 'float',
        'balance_due' => 'float',
        'issued_at' => 'datetime',
    ];

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }
}
