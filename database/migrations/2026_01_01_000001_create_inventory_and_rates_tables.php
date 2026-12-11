<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('room_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('code', 20);
            $table->decimal('base_rate', 10, 2);
            $table->decimal('weekend_rate', 10, 2);
            $table->decimal('extra_bed_charge', 10, 2)->default(500);
            $table->unsignedInteger('max_occupancy')->default(3);
            $table->json('meal_plans')->nullable(); // {"EP":0,"CP":350,"MAP":850,"AP":1400}
            $table->json('amenities')->nullable(); // ["AC", "Wi-Fi", "TV", ...]
            $table->string('ical_import_url')->nullable();
            $table->string('ical_export_token')->nullable();
            $table->timestamps();
        });

        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignId('room_category_id')->constrained()->cascadeOnDelete();
            $table->string('room_number', 20);
            $table->integer('floor')->default(1);
            $table->string('status')->default('available'); // available, occupied, reserved, dirty, maintenance
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['branch_id', 'room_number']);
        });

        Schema::create('rate_overrides', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignId('room_category_id')->constrained()->cascadeOnDelete();
            $table->string('name'); // Diwali Peak, Wedding Season
            $table->date('start_date');
            $table->date('end_date');
            $table->decimal('rate', 10, 2);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('pricing_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignId('room_category_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name');
            $table->unsignedInteger('min_occupancy_percent')->default(80);
            $table->decimal('adjustment_percent', 5, 2)->default(15.00);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pricing_rules');
        Schema::dropIfExists('rate_overrides');
        Schema::dropIfExists('rooms');
        Schema::dropIfExists('room_categories');
    }
};
