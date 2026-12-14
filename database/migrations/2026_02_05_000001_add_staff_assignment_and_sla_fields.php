<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('branches', function (Blueprint $table) {
            $table->boolean('auto_assign_tasks')->default(false);
            $table->unsignedInteger('sla_amenity_minutes')->default(10);
            $table->unsignedInteger('sla_food_minutes')->default(30);
            $table->unsignedInteger('sla_housekeeping_minutes')->default(25);
            $table->unsignedInteger('sla_maintenance_minutes')->default(45);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->integer('assigned_floor')->nullable();
            $table->string('staff_department', 30)->nullable(); // housekeeping, room_service, maintenance, front_desk
        });

        Schema::table('staff_attendances', function (Blueprint $table) {
            $table->integer('assigned_floor')->nullable();
        });

        Schema::table('service_requests', function (Blueprint $table) {
            $table->foreignId('assigned_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('assigned_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->unsignedInteger('sla_target_minutes')->default(20);
            $table->boolean('is_sla_breached')->default(false);
        });

        Schema::table('maintenance_tickets', function (Blueprint $table) {
            $table->foreignId('assigned_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('assigned_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->unsignedInteger('sla_target_minutes')->default(45);
            $table->boolean('is_sla_breached')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('maintenance_tickets', function (Blueprint $table) {
            $table->dropConstrainedForeignId('assigned_by_user_id');
            $table->dropColumn(['assigned_at', 'started_at', 'sla_target_minutes', 'is_sla_breached']);
        });

        Schema::table('service_requests', function (Blueprint $table) {
            $table->dropConstrainedForeignId('assigned_by_user_id');
            $table->dropColumn(['assigned_at', 'started_at', 'sla_target_minutes', 'is_sla_breached']);
        });

        Schema::table('staff_attendances', function (Blueprint $table) {
            $table->dropColumn('assigned_floor');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['assigned_floor', 'staff_department']);
        });

        Schema::table('branches', function (Blueprint $table) {
            $table->dropColumn([
                'auto_assign_tasks',
                'sla_amenity_minutes',
                'sla_food_minutes',
                'sla_housekeeping_minutes',
                'sla_maintenance_minutes',
            ]);
        });
    }
};
