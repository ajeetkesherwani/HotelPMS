<?php

namespace Database\Seeders;

use App\Models\Organization;
use App\Models\OrganizationSubscription;
use App\Models\PlatformAnnouncement;
use App\Models\SaasInvoice;
use App\Models\SubscriptionPlan;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SaasPlatformSeeder extends Seeder
{
    public function run(): void
    {
        $starter = SubscriptionPlan::firstOrCreate(
            ['slug' => 'starter'],
            [
                'name' => 'Starter',
                'monthly_price_inr' => 1499,
                'yearly_price_inr' => 14990,
                'trial_days' => 14,
                'max_branches' => 1,
                'max_rooms' => 20,
                'max_staff' => 10,
                'features' => [
                    'otaSync' => false,
                    'smartPricing' => false,
                    'pwaPushMarketing' => false,
                    'customRingtones' => true,
                    'formCExport' => true,
                ],
                'is_active' => true,
                'is_public' => true,
            ]
        );

        $pro = SubscriptionPlan::firstOrCreate(
            ['slug' => 'boutique-pro'],
            [
                'name' => 'Boutique Pro',
                'monthly_price_inr' => 3499,
                'yearly_price_inr' => 34990,
                'trial_days' => 14,
                'max_branches' => 5,
                'max_rooms' => 75,
                'max_staff' => 35,
                'features' => [
                    'otaSync' => true,
                    'smartPricing' => true,
                    'pwaPushMarketing' => true,
                    'customRingtones' => true,
                    'formCExport' => true,
                ],
                'is_active' => true,
                'is_public' => true,
            ]
        );

        $enterprise = SubscriptionPlan::firstOrCreate(
            ['slug' => 'enterprise'],
            [
                'name' => 'Enterprise',
                'monthly_price_inr' => 7999,
                'yearly_price_inr' => 79990,
                'trial_days' => 14,
                'max_branches' => 50,
                'max_rooms' => 500,
                'max_staff' => 200,
                'features' => [
                    'otaSync' => true,
                    'smartPricing' => true,
                    'pwaPushMarketing' => true,
                    'customRingtones' => true,
                    'formCExport' => true,
                ],
                'is_active' => true,
                'is_public' => true,
            ]
        );

        $firstOrg = Organization::first();
        if ($firstOrg) {
            $superAdmin = User::firstOrCreate(
                ['email' => 'superadmin@inroomer.in'],
                [
                    'organization_id' => $firstOrg->id,
                    'branch_id' => null,
                    'name' => 'inroomer Platform Admin',
                    'mobile' => '9999900001',
                    'password' => Hash::make('password'),
                    'role' => 'owner',
                    'is_super_admin' => true,
                    'is_login_enabled' => true,
                ]
            );

            foreach (Organization::all() as $org) {
                $plan = match ($org->subscription_plan) {
                    'starter' => $starter,
                    'enterprise' => $enterprise,
                    default => $pro,
                };

                OrganizationSubscription::firstOrCreate(
                    ['organization_id' => $org->id],
                    [
                        'plan_id' => $plan->id,
                        'billing_cycle' => 'MONTHLY',
                        'status' => $org->subscription_plan === 'free_trial' ? 'TRIALING' : 'ACTIVE',
                        'current_period_start' => now()->subDays(5),
                        'current_period_end' => $org->plan_valid_until ?? now()->addDays(25),
                        'auto_renew' => true,
                    ]
                );
            }

            if (SaasInvoice::count() === 0) {
                $base = 3499;
                $gst = round($base * 0.18, 2);
                SaasInvoice::create([
                    'organization_id' => $firstOrg->id,
                    'invoice_number' => 'SAAS-2026-0001',
                    'amount_inr' => $base,
                    'gst_amount_inr' => $gst,
                    'total_inr' => $base + $gst,
                    'payment_method' => 'RAZORPAY',
                    'status' => 'PAID',
                    'paid_at' => now()->subDays(5),
                    'notes' => 'Boutique Pro Monthly Subscription',
                ]);
            }

            if (PlatformAnnouncement::count() === 0) {
                PlatformAnnouncement::create([
                    'title' => 'New Feature: 3-Tier Task Escalation & Boutique Guest Portal Live',
                    'message' => 'Configure 5m/15m SLA escalations in Hotel Settings and showcase Buffets, Facilities & Photo Lookbook to guests.',
                    'type' => 'feature',
                    'is_active' => true,
                    'created_by' => $superAdmin->id,
                ]);
            }
        }
    }
}
