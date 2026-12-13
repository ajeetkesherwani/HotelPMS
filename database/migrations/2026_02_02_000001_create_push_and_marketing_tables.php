<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('branches', function (Blueprint $table) {
            $table->string('brand_color', 20)->default('#0f172a')->after('logo_path');
        });

        Schema::create('push_subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('role', 30);
            $table->text('endpoint');
            $table->string('p256dh', 255);
            $table->string('auth', 255);
            $table->string('device_type', 30)->default('Desktop');
            $table->timestamp('last_active_at')->nullable();
            $table->timestamps();
        });

        Schema::create('guest_devices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignId('guest_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('booking_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('room_id')->nullable()->constrained()->nullOnDelete();
            $table->text('endpoint');
            $table->string('p256dh', 255);
            $table->string('auth', 255);
            $table->json('push_subscription_json')->nullable();
            $table->string('device_type', 30)->default('Android'); // Android, iOS, Desktop
            $table->string('user_agent', 500)->nullable();
            $table->boolean('is_pwa_installed')->default(false);
            $table->boolean('promo_opt_in')->default(true);
            $table->timestamp('last_active_at')->nullable();
            $table->timestamps();
        });

        Schema::create('marketing_campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 150);
            $table->text('message');
            $table->string('discount_code', 50)->nullable();
            $table->date('valid_till')->nullable();
            $table->string('target_audience', 40)->default('all_past_guests'); // all_past_guests, checked_out_30d
            $table->unsignedInteger('sent_count')->default(0);
            $table->timestamp('sent_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('marketing_campaigns');
        Schema::dropIfExists('guest_devices');
        Schema::dropIfExists('push_subscriptions');

        Schema::table('branches', function (Blueprint $table) {
            $table->dropColumn('brand_color');
        });
    }
};
