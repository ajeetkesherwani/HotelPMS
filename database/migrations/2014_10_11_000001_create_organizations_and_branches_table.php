<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organizations', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('owner_name');
            $table->string('email')->unique();
            $table->string('phone', 20);
            $table->string('subscription_plan')->default('pro'); // free_trial, starter, pro, enterprise
            $table->date('plan_valid_until')->nullable();
            $table->unsignedInteger('max_rooms')->default(50);
            $table->unsignedInteger('max_branches')->default(5);
            $table->boolean('ota_sync_enabled')->default(true);
            $table->boolean('multi_branch_enabled')->default(true);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('branches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('code', 20);
            $table->text('description')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 20)->nullable();
            $table->string('address')->nullable();
            $table->string('city', 100)->nullable();
            $table->string('state', 100)->nullable();
            $table->string('gstin', 20)->nullable();
            $table->string('logo_path')->nullable();
            $table->string('upi_id')->nullable();
            $table->string('upi_name')->nullable();
            $table->string('wifi_ssid')->nullable();
            $table->string('wifi_password')->nullable();
            $table->string('google_review_url')->nullable();
            $table->string('checkin_time', 10)->default('12:00');
            $table->string('checkout_time', 10)->default('11:00');
            $table->json('weekend_days')->nullable(); // e.g. ["Fri", "Sat"] or ["Sat", "Sun"]
            $table->decimal('fb_gst_rate', 5, 2)->default(5.00);
            $table->decimal('fb_service_charge_rate', 5, 2)->default(5.00);
            $table->decimal('laundry_gst_rate', 5, 2)->default(18.00);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('branches');
        Schema::dropIfExists('organizations');
    }
};
