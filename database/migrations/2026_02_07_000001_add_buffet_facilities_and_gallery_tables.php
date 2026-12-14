<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('menu_items', function (Blueprint $table) {
            $table->string('item_type', 20)->default('A_LA_CARTE'); // A_LA_CARTE, BUFFET, COMBO_THALI
            $table->decimal('child_price', 10, 2)->nullable();
            $table->string('serving_start_time', 10)->nullable();
            $table->string('serving_end_time', 10)->nullable();
            $table->json('included_items')->nullable();
            $table->string('meal_plan_tag', 20)->default('NONE'); // BREAKFAST, LUNCH, DINNER, NONE
        });

        Schema::create('hotel_facilities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('category')->default('Wellness & Leisure');
            $table->text('description')->nullable();
            $table->string('access_type', 30)->default('FREE_FOR_GUESTS'); // FREE_FOR_GUESTS, PAID, PAY_PER_ORDER
            $table->string('price_label')->nullable();
            $table->string('open_time', 10)->nullable();
            $table->string('close_time', 10)->nullable();
            $table->text('rules')->nullable();
            $table->string('action_type', 30)->default('INFO_ONLY'); // INFO_ONLY, REQUEST_SLOT_OR_TABLE, OPEN_BAR_MENU
            $table->string('image_url')->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('hotel_gallery_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->string('category')->default('Property & Lobby');
            $table->string('image_url');
            $table->string('caption')->nullable();
            $table->string('cta_label')->nullable();
            $table->string('cta_route')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hotel_gallery_images');
        Schema::dropIfExists('hotel_facilities');

        Schema::table('menu_items', function (Blueprint $table) {
            $table->dropColumn([
                'item_type',
                'child_price',
                'serving_start_time',
                'serving_end_time',
                'included_items',
                'meal_plan_tag',
            ]);
        });
    }
};
