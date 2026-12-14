<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GuestFeedback extends Model
{
    protected $table = 'guest_feedbacks';
    protected $guarded = ['id'];

    protected $casts = [
        'issue_tags' => 'array',
        'redirected_to_google' => 'boolean',
        'submitted_at' => 'datetime',
    ];

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}
