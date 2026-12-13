<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('rooms', function (Blueprint $table) {
            $table->string('housekeeping_preference', 30)->default('normal')->after('status'); // normal, dnd, clean_requested
        });

        Schema::table('branches', function (Blueprint $table) {
            $table->decimal('late_checkout_2h_fee', 10, 2)->default(500)->after('checkout_time');
            $table->decimal('late_checkout_4h_fee', 10, 2)->default(1000)->after('late_checkout_2h_fee');
            $table->json('local_essentials')->nullable()->after('laundry_gst_rate');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->string('expected_arrival_time', 20)->nullable()->after('notes');
            $table->string('welcome_meal_request', 255)->nullable()->after('expected_arrival_time');
        });

        Schema::create('concierge_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->foreignId('booking_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('room_id')->constrained()->cascadeOnDelete();
            $table->string('request_type', 40); // late_checkout_2h, late_checkout_4h, extend_stay, cab, emergency
            $table->string('status', 30)->default('pending'); // pending, approved, rejected, acknowledged, resolved
            $table->boolean('is_urgent')->default(false);
            $table->decimal('fee_amount', 10, 2)->default(0);
            $table->json('details')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('handled_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('concierge_requests');

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn(['expected_arrival_time', 'welcome_meal_request']);
        });

        Schema::table('branches', function (Blueprint $table) {
            $table->dropColumn(['late_checkout_2h_fee', 'late_checkout_4h_fee', 'local_essentials']);
        });

        Schema::table('rooms', function (Blueprint $table) {
            $table->dropColumn('housekeeping_preference');
        });
    }
};
