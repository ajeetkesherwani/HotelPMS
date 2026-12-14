<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BrochureSetting extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'show_pricing' => 'boolean',
    ];

    public static function current(): self
    {
        return self::firstOrCreate([], [
            'sales_phone' => '+91 98290 11223',
            'sales_email' => 'sales@inroomer.in',
            'website_url' => 'https://inroomer.in',
            'promo_headline' => 'Start Your 14-Day Free Trial — Zero Setup Fee',
            'show_pricing' => true,
        ]);
    }
}
