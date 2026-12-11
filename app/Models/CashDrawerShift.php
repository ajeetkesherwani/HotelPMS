<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CashDrawerShift extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'opening_cash' => 'float',
        'expected_cash' => 'float',
        'closing_cash' => 'float',
        'variance' => 'float',
        'opened_at' => 'datetime',
        'closed_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
