<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('branches', function (Blueprint $table) {
            $table->string('instagram_url')->nullable();
            $table->string('facebook_url')->nullable();
            $table->string('youtube_url')->nullable();
            $table->string('website_url')->nullable();
        });

        Schema::table('guest_feedbacks', function (Blueprint $table) {
            $table->string('room_number', 20)->nullable();
            $table->json('issue_tags')->nullable();
            $table->string('resolution_status', 30)->default('NEEDS_FOLLOWUP'); // NEEDS_FOLLOWUP, RESOLVED
            $table->text('manager_note')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('guest_feedbacks', function (Blueprint $table) {
            $table->dropColumn(['room_number', 'issue_tags', 'resolution_status', 'manager_note']);
        });

        Schema::table('branches', function (Blueprint $table) {
            $table->dropColumn(['instagram_url', 'facebook_url', 'youtube_url', 'website_url']);
        });
    }
};
