<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('mobile', 20);
            $table->string('email')->nullable();
            $table->string('id_type')->nullable(); // Aadhaar, Passport, Driving License, Voter ID
            $table->string('id_number')->nullable();
            $table->string('id_photo_path')->nullable();
            $table->string('address')->nullable();
            $table->string('city', 100)->nullable();
            $table->string('nationality', 100)->default('Indian');
            $table->string('passport_number', 50)->nullable();
            $table->string('visa_number', 50)->nullable();
            $table->date('arrival_in_india_date')->nullable();
            $table->boolean('is_foreigner')->default(false);
            $table->timestamps();

            $table->index(['branch_id', 'mobile']);
        });

        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->string('booking_number', 30)->unique();
            $table->foreignId('guest_id')->constrained()->cascadeOnDelete();
            $table->string('group_name')->nullable();
            $table->string('company_name')->nullable();
            $table->string('company_gstin', 20)->nullable();
            $table->boolean('is_group')->default(false);
            $table->string('source')->default('reservation'); // walk_in, reservation, qr_request, ota_airbnb, ota_booking, ota_agoda
            $table->string('meal_plan', 10)->default('EP'); // EP, CP, MAP, AP
            $table->date('check_in_date');
            $table->date('check_out_date');
            $table->timestamp('actual_check_in_at')->nullable();
            $table->timestamp('actual_check_out_at')->nullable();
            $table->string('status')->default('confirmed'); // pending_qr, confirmed, checked_in_online, checked_in, checked_out, cancelled
            $table->unsignedInteger('adults')->default(1);
            $table->unsignedInteger('children')->default(0);
            $table->decimal('advance_paid', 10, 2)->default(0);
            $table->decimal('discount_amount', 10, 2)->default(0);
            $table->string('discount_status')->default('none'); // none, pending, approved, rejected
            $table->text('notes')->nullable();
            $table->string('pre_checkin_token', 64)->nullable()->unique();
            $table->string('feedback_token', 64)->nullable()->unique();
            $table->json('accompanying_guests')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('booking_rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignId('booking_id')->constrained()->cascadeOnDelete();
            $table->foreignId('room_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('room_category_id')->constrained()->cascadeOnDelete();
            $table->decimal('tariff_per_night', 10, 2);
            $table->unsignedInteger('extra_beds')->default(0);
            $table->decimal('extra_bed_charge', 10, 2)->default(0);
            $table->string('status')->default('reserved'); // reserved, checked_in, checked_out, cancelled
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('booking_rooms');
        Schema::dropIfExists('bookings');
        Schema::dropIfExists('guests');
    }
};
