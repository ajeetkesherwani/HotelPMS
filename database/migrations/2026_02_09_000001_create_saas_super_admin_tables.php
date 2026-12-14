<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_super_admin')->default(false);
        });

        Schema::create('subscription_plans', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->decimal('monthly_price_inr', 10, 2)->default(0);
            $table->decimal('yearly_price_inr', 10, 2)->default(0);
            $table->unsignedInteger('trial_days')->default(14);
            $table->unsignedInteger('max_branches')->default(1);
            $table->unsignedInteger('max_rooms')->default(20);
            $table->unsignedInteger('max_staff')->default(10);
            $table->json('features')->nullable();
            $table->boolean('is_active')->default(true);
            $table->boolean('is_public')->default(true);
            $table->timestamps();
        });

        Schema::create('organization_subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('plan_id')->constrained('subscription_plans')->restrictOnDelete();
            $table->string('billing_cycle', 20)->default('MONTHLY'); // MONTHLY, YEARLY
            $table->string('status', 20)->default('TRIALING'); // TRIALING, ACTIVE, PAST_DUE, SUSPENDED, CANCELLED
            $table->timestamp('current_period_start')->nullable();
            $table->timestamp('current_period_end')->nullable();
            $table->string('gateway_subscription_id')->nullable();
            $table->boolean('auto_renew')->default(true);
            $table->timestamps();
        });

        Schema::create('saas_invoices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('invoice_number', 40)->unique();
            $table->decimal('amount_inr', 10, 2);
            $table->decimal('gst_amount_inr', 10, 2)->default(0);
            $table->decimal('total_inr', 10, 2);
            $table->string('payment_method', 30)->default('UPI_MANUAL'); // RAZORPAY, BANK_TRANSFER, UPI_MANUAL
            $table->string('status', 20)->default('PAID'); // PAID, PENDING, FAILED
            $table->timestamp('paid_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('super_admin_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('target_organization_id')->nullable()->constrained('organizations')->nullOnDelete();
            $table->string('action', 60);
            $table->json('metadata')->nullable();
            $table->timestamps();
        });

        Schema::create('platform_announcements', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('message');
            $table->string('type', 20)->default('info'); // info, warning, feature
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('platform_announcements');
        Schema::dropIfExists('super_admin_audit_logs');
        Schema::dropIfExists('saas_invoices');
        Schema::dropIfExists('organization_subscriptions');
        Schema::dropIfExists('subscription_plans');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('is_super_admin');
        });
    }
};
