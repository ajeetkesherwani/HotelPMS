<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AmenityItem extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'is_free' => 'boolean',
        'price' => 'float',
        'is_available' => 'boolean',
    ];
}
