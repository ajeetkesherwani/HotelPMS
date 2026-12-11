<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LostFound extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'found_date' => 'date:Y-m-d',
        'returned_at' => 'datetime',
    ];

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }
}
