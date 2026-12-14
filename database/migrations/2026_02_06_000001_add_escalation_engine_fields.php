<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_requests', function (Blueprint $table) {
            $table->unsignedTinyInteger('escalation_level')->default(0);
            $table->timestamp('last_alerted_at')->nullable();
            $table->boolean('is_escalated_to_reception')->default(false);
            $table->string('pass_reason')->nullable();
        });

        Schema::table('maintenance_tickets', function (Blueprint $table) {
            $table->unsignedTinyInteger('escalation_level')->default(0);
            $table->timestamp('last_alerted_at')->nullable();
            $table->boolean('is_escalated_to_reception')->default(false);
            $table->string('pass_reason')->nullable();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->unsignedInteger('escalation_count')->default(0);
        });

        Schema::table('branches', function (Blueprint $table) {
            $table->unsignedInteger('staff_reminder_delay_minutes')->default(5);
            $table->unsignedInteger('reception_escalation_delay_minutes')->default(15);
        });
    }

    public function down(): void
    {
        Schema::table('branches', function (Blueprint $table) {
            $table->dropColumn(['staff_reminder_delay_minutes', 'reception_escalation_delay_minutes']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('escalation_count');
        });

        Schema::table('maintenance_tickets', function (Blueprint $table) {
            $table->dropColumn(['escalation_level', 'last_alerted_at', 'is_escalated_to_reception', 'pass_reason']);
        });

        Schema::table('service_requests', function (Blueprint $table) {
            $table->dropColumn(['escalation_level', 'last_alerted_at', 'is_escalated_to_reception', 'pass_reason']);
        });
    }
};
