<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('brochure_settings', function (Blueprint $table) {
            $table->id();
            $table->string('sales_phone', 30)->default('+91 98290 11223');
            $table->string('sales_email')->default('sales@inroomer.in');
            $table->string('website_url')->default('https://inroomer.in');
            $table->string('promo_headline')->default('Start Your 14-Day Free Trial — Zero Setup Fee');
            $table->boolean('show_pricing')->default(true);
            $table->string('custom_pdf_path')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('brochure_settings');
    }
};
