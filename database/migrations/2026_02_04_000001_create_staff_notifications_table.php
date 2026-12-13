<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->json('target_roles');
            $table->string('event_type', 40); // FOOD_ORDER, HOUSEKEEPING_REQUEST, DND_TOGGLE, CLEANING_DUE, NEW_BOOKING, PRE_CHECKIN, CONCIERGE_APPROVAL, DISCOUNT_APPROVAL, EMERGENCY_SOS
            $table->string('title', 150);
            $table->text('message')->nullable();
            $table->string('room_number', 20)->nullable();
            $table->string('guest_name', 120)->nullable();
            $table->string('entity_type', 40); // service_request, room, booking, concierge, approval
            $table->unsignedBigInteger('entity_id');
            $table->string('redirect_url', 255);
            $table->boolean('is_ringing')->default(true);
            $table->boolean('is_acknowledged')->default(false);
            $table->foreignId('acknowledged_by_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('acknowledged_at')->nullable();
            $table->timestamps();

            $table->index(['organization_id', 'branch_id', 'is_acknowledged']);
            $table->index(['entity_type', 'entity_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_notifications');
    }
};
