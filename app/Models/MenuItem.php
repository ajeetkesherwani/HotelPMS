<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MenuItem extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'price' => 'float',
        'is_veg' => 'boolean',
        'is_available' => 'boolean',
    ];
}
