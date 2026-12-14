<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SaasInvoice extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'amount_inr' => 'float',
        'gst_amount_inr' => 'float',
        'total_inr' => 'float',
        'paid_at' => 'datetime',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }
}
