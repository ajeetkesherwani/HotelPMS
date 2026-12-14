<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\Organization;
use App\Models\OrganizationSubscription;
use App\Models\PlatformAnnouncement;
use App\Models\Room;
use App\Models\SaasInvoice;
use App\Models\SubscriptionPlan;
use App\Models\SuperAdminAuditLog;
use App\Models\User;
use App\Services\PlanEnforcementService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class SuperAdminController extends Controller
{
    public function index()
    {
        $subs = OrganizationSubscription::with('plan')->get();
        $activePaying = $subs->where('status', 'ACTIVE');
        $mrr = $activePaying->sum(function ($sub) {
            if (! $sub->plan) return 0;
            return $sub->billing_cycle === 'YEARLY'
                ? round($sub->plan->yearly_price_inr / 12, 2)
                : $sub->plan->monthly_price_inr;
        });

        $activeTrials = $subs->where('status', 'TRIALING')->count();
        $expiring7d = $subs->filter(fn ($s) => $s->current_period_end && $s->current_period_end->between(now(), now()->addDays(7)))->count();
        $totalActiveRooms = Room::where('is_active', true)->count();

        $planDistribution = SubscriptionPlan::withCount('subscriptions')->get()->map(fn ($p) => [
            'name' => $p->name,
            'count' => $p->subscriptions_count,
        ]);

        $revenueTrend = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = Carbon::today()->subMonths($i);
            $ym = $month->format('Y-m');
            $sum = SaasInvoice::where('status', 'PAID')
                ->where('paid_at', 'like', "{$ym}%")
                ->sum('total_inr');
            $revenueTrend[] = ['month' => $month->format('M Y'), 'revenue' => round((float) $sum, 2)];
        }

        $auditLogs = SuperAdminAuditLog::with(['admin:id,name', 'targetOrganization:id,name'])
            ->latest('id')
            ->take(10)
            ->get();

        return Inertia::render('SuperAdmin/Overview', [
            'kpis' => [
                'mrr' => round($mrr, 2),
                'activePayingHotels' => $activePaying->count(),
                'activeTrials' => $activeTrials,
                'expiring7d' => $expiring7d,
                'totalActiveRooms' => $totalActiveRooms,
                'totalHotels' => Organization::count(),
            ],
            'planDistribution' => $planDistribution,
            'revenueTrend' => $revenueTrend,
            'auditLogs' => $auditLogs,
        ]);
    }

    public function tenants()
    {
        $orgs = Organization::with(['subscription.plan', 'branches'])
            ->withCount(['branches', 'users'])
            ->latest('id')
            ->get()
            ->map(function (Organization $org) {
                $owner = User::where('organization_id', $org->id)->where('role', 'owner')->where('is_super_admin', false)->first();
                $roomsCount = Room::where('organization_id', $org->id)->count();
                return [
                    'id' => $org->id,
                    'name' => $org->name,
                    'owner_name' => $org->owner_name,
                    'email' => $owner?->email ?? $org->email,
                    'phone' => $org->phone,
                    'branches_count' => $org->branches_count,
                    'rooms_count' => $roomsCount,
                    'subscription' => $org->subscription,
                ];
            });

        $plans = SubscriptionPlan::where('is_active', true)->get();

        return Inertia::render('SuperAdmin/Tenants', [
            'tenants' => $orgs,
            'plans' => $plans,
        ]);
    }

    public function deployHotel(Request $request)
    {
        $data = $request->validate([
            'hotel_name' => ['required', 'string', 'max:150'],
            'owner_name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'unique:users,email'],
            'mobile' => ['required', 'string', 'max:20'],
            'password' => ['required', 'string', 'min:6'],
            'city' => ['required', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:255'],
            'gstin' => ['nullable', 'string', 'max:20'],
            'plan_id' => ['required', 'exists:subscription_plans,id'],
            'status' => ['required', 'in:TRIALING,ACTIVE'],
            'billing_cycle' => ['required', 'in:MONTHLY,YEARLY'],
        ]);

        $plan = SubscriptionPlan::findOrFail($data['plan_id']);

        $org = DB::transaction(function () use ($request, $data, $plan) {
            $org = Organization::create([
                'name' => $data['hotel_name'],
                'owner_name' => $data['owner_name'],
                'email' => $data['email'],
                'phone' => $data['mobile'],
                'subscription_plan' => $plan->slug,
                'plan_valid_until' => $data['status'] === 'TRIALING' ? now()->addDays($plan->trial_days) : now()->addMonth(),
                'max_rooms' => $plan->max_rooms,
                'max_branches' => $plan->max_branches,
                'ota_sync_enabled' => (bool) ($plan->features['otaSync'] ?? false),
                'multi_branch_enabled' => $plan->max_branches > 1,
                'is_active' => true,
            ]);

            $branch = Branch::create([
                'organization_id' => $org->id,
                'name' => $data['hotel_name'],
                'code' => strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $data['city']), 0, 3) ?: 'HTL') . '-' . random_int(10, 99),
                'email' => $data['email'],
                'phone' => $data['mobile'],
                'address' => $data['address'] ?? $data['city'],
                'city' => $data['city'],
                'state' => 'India',
                'gstin' => $data['gstin'] ?? null,
                'weekend_days' => ['Sat', 'Sun'],
            ]);

            User::create([
                'organization_id' => $org->id,
                'branch_id' => $branch->id,
                'name' => $data['owner_name'],
                'email' => $data['email'],
                'mobile' => $data['mobile'],
                'password' => Hash::make($data['password']),
                'role' => 'owner',
                'can_apply_discount' => true,
                'max_discount_percent' => 100,
                'is_login_enabled' => true,
            ]);

            $end = $data['status'] === 'TRIALING'
                ? now()->addDays($plan->trial_days)
                : ($data['billing_cycle'] === 'YEARLY' ? now()->addYear() : now()->addMonth());

            OrganizationSubscription::create([
                'organization_id' => $org->id,
                'plan_id' => $plan->id,
                'billing_cycle' => $data['billing_cycle'],
                'status' => $data['status'],
                'current_period_start' => now(),
                'current_period_end' => $end,
                'auto_renew' => true,
            ]);

            if ($data['status'] === 'ACTIVE') {
                $base = $data['billing_cycle'] === 'YEARLY' ? $plan->yearly_price_inr : $plan->monthly_price_inr;
                $gst = round($base * 0.18, 2);
                SaasInvoice::create([
                    'organization_id' => $org->id,
                    'invoice_number' => 'SAAS-' . date('Y') . '-' . random_int(1000, 9999),
                    'amount_inr' => $base,
                    'gst_amount_inr' => $gst,
                    'total_inr' => $base + $gst,
                    'payment_method' => 'UPI_MANUAL',
                    'status' => 'PAID',
                    'paid_at' => now(),
                    'notes' => "Initial {$plan->name} deployment",
                ]);
            }

            SuperAdminAuditLog::create([
                'admin_user_id' => $request->user()->id,
                'target_organization_id' => $org->id,
                'action' => 'DEPLOYED_HOTEL',
                'metadata' => ['hotel_name' => $data['hotel_name'], 'plan' => $plan->name, 'status' => $data['status']],
            ]);

            return $org;
        });

        return back()->with('success', "Hotel '{$org->name}' deployed! Owner login: {$data['email']}");
    }

    public function changePlan(Request $request, Organization $organization)
    {
        $data = $request->validate([
            'plan_id' => ['required', 'exists:subscription_plans,id'],
        ]);
        $plan = SubscriptionPlan::findOrFail($data['plan_id']);

        OrganizationSubscription::updateOrCreate(
            ['organization_id' => $organization->id],
            ['plan_id' => $plan->id]
        );
        $organization->update([
            'subscription_plan' => $plan->slug,
            'max_rooms' => $plan->max_rooms,
            'max_branches' => $plan->max_branches,
        ]);

        SuperAdminAuditLog::create([
            'admin_user_id' => $request->user()->id,
            'target_organization_id' => $organization->id,
            'action' => 'CHANGED_PLAN',
            'metadata' => ['plan' => $plan->name],
        ]);

        return back()->with('success', "{$organization->name} moved to {$plan->name}.");
    }

    public function extendTrial(Request $request, Organization $organization)
    {
        $days = (int) $request->validate(['days' => ['required', 'integer', 'min:1', 'max:365']])['days'];
        $sub = OrganizationSubscription::where('organization_id', $organization->id)->firstOrFail();
        $newEnd = ($sub->current_period_end && $sub->current_period_end->isFuture() ? $sub->current_period_end : now())->addDays($days);
        $sub->update(['current_period_end' => $newEnd]);
        $organization->update(['plan_valid_until' => $newEnd->toDateString()]);

        SuperAdminAuditLog::create([
            'admin_user_id' => $request->user()->id,
            'target_organization_id' => $organization->id,
            'action' => 'EXTENDED_TRIAL',
            'metadata' => ['days' => $days],
        ]);

        return back()->with('success', "Added {$days} bonus days to {$organization->name}.");
    }

    public function recordPayment(Request $request, Organization $organization)
    {
        $data = $request->validate([
            'amount_inr' => ['required', 'numeric', 'min:1'],
            'payment_method' => ['required', 'in:RAZORPAY,BANK_TRANSFER,UPI_MANUAL'],
            'notes' => ['nullable', 'string', 'max:255'],
        ]);

        $gst = round($data['amount_inr'] * 0.18, 2);
        SaasInvoice::create([
            'organization_id' => $organization->id,
            'invoice_number' => 'SAAS-' . date('Y') . '-' . random_int(1000, 9999),
            'amount_inr' => $data['amount_inr'],
            'gst_amount_inr' => $gst,
            'total_inr' => $data['amount_inr'] + $gst,
            'payment_method' => $data['payment_method'],
            'status' => 'PAID',
            'paid_at' => now(),
            'notes' => $data['notes'] ?? 'Offline B2B payment recorded by Super Admin',
        ]);

        $sub = OrganizationSubscription::where('organization_id', $organization->id)->first();
        if ($sub) {
            $sub->update([
                'status' => 'ACTIVE',
                'current_period_start' => now(),
                'current_period_end' => now()->addMonth(),
            ]);
        }

        SuperAdminAuditLog::create([
            'admin_user_id' => $request->user()->id,
            'target_organization_id' => $organization->id,
            'action' => 'RECORDED_B2B_PAYMENT',
            'metadata' => ['amount_inr' => $data['amount_inr']],
        ]);

        return back()->with('success', "Recorded ₹{$data['amount_inr']} payment and activated {$organization->name}.");
    }

    public function toggleSuspend(Request $request, Organization $organization)
    {
        $sub = OrganizationSubscription::where('organization_id', $organization->id)->firstOrFail();
        $nextStatus = $sub->status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
        $sub->update(['status' => $nextStatus]);
        $organization->update(['is_active' => $nextStatus !== 'SUSPENDED']);

        SuperAdminAuditLog::create([
            'admin_user_id' => $request->user()->id,
            'target_organization_id' => $organization->id,
            'action' => $nextStatus === 'SUSPENDED' ? 'SUSPENDED_ACCOUNT' : 'REACTIVATED_ACCOUNT',
        ]);

        return back()->with('success', "{$organization->name} status changed to {$nextStatus}.");
    }

    public function impersonate(Request $request, Organization $organization)
    {
        $owner = User::where('organization_id', $organization->id)
            ->where('role', 'owner')
            ->where('is_super_admin', false)
            ->firstOrFail();

        SuperAdminAuditLog::create([
            'admin_user_id' => $request->user()->id,
            'target_organization_id' => $organization->id,
            'action' => 'IMPERSONATED_OWNER',
            'metadata' => ['owner_email' => $owner->email],
        ]);

        $request->session()->put('impersonating_from_admin_id', $request->user()->id);
        Auth::login($owner);
        if ($owner->branch_id) {
            $request->session()->put('active_branch_id', $owner->branch_id);
        }

        return redirect()->route('room-board.index')->with('success', "Viewing as {$organization->name}.");
    }

    public function exitImpersonation(Request $request)
    {
        $adminId = $request->session()->pull('impersonating_from_admin_id');
        if ($adminId) {
            $admin = User::where('is_super_admin', true)->find($adminId);
            if ($admin) {
                Auth::login($admin);
                return redirect()->route('superadmin.tenants')->with('success', 'Exited impersonation.');
            }
        }

        return redirect()->route('room-board.index');
    }

    public function plans()
    {
        return Inertia::render('SuperAdmin/Plans', [
            'plans' => SubscriptionPlan::withCount('subscriptions')->get(),
        ]);
    }

    public function storePlan(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'slug' => ['required', 'string', 'max:60', 'unique:subscription_plans,slug'],
            'monthly_price_inr' => ['required', 'numeric', 'min:0'],
            'yearly_price_inr' => ['required', 'numeric', 'min:0'],
            'trial_days' => ['required', 'integer', 'min:0', 'max:90'],
            'max_branches' => ['required', 'integer', 'min:1'],
            'max_rooms' => ['required', 'integer', 'min:1'],
            'max_staff' => ['required', 'integer', 'min:1'],
            'features' => ['required', 'array'],
        ]);

        SubscriptionPlan::create([
            ...$data,
            'is_active' => true,
            'is_public' => true,
        ]);

        return back()->with('success', 'Subscription plan created.');
    }

    public function updatePlan(Request $request, SubscriptionPlan $plan)
    {
        $data = $request->validate([
            'monthly_price_inr' => ['required', 'numeric', 'min:0'],
            'yearly_price_inr' => ['required', 'numeric', 'min:0'],
            'max_branches' => ['required', 'integer', 'min:1'],
            'max_rooms' => ['required', 'integer', 'min:1'],
            'max_staff' => ['required', 'integer', 'min:1'],
            'features' => ['required', 'array'],
            'is_active' => ['boolean'],
        ]);

        $plan->update($data);

        return back()->with('success', "{$plan->name} updated.");
    }

    public function billing()
    {
        $invoices = SaasInvoice::with('organization:id,name')->latest('id')->get();
        $overdue = OrganizationSubscription::with(['organization:id,name,phone,email', 'plan:id,name'])
            ->where(function ($q) {
                $q->whereIn('status', ['PAST_DUE', 'SUSPENDED'])
                    ->orWhere('current_period_end', '<=', now()->addDays(7));
            })
            ->get();

        return Inertia::render('SuperAdmin/Billing', [
            'invoices' => $invoices,
            'overdue' => $overdue,
        ]);
    }

    public function announcements()
    {
        return Inertia::render('SuperAdmin/Announcements', [
            'announcements' => PlatformAnnouncement::latest('id')->get(),
        ]);
    }

    public function storeAnnouncement(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'message' => ['required', 'string', 'max:500'],
            'type' => ['required', 'in:info,warning,feature'],
        ]);

        PlatformAnnouncement::create([
            ...$data,
            'is_active' => true,
            'created_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Platform announcement published to all hotels.');
    }

    public function toggleAnnouncement(PlatformAnnouncement $announcement)
    {
        $announcement->update(['is_active' => ! $announcement->is_active]);

        return back()->with('success', 'Announcement status updated.');
    }

    public function ownerSubscription(Request $request)
    {
        $user = $request->user();
        $info = PlanEnforcementService::getUsageAndLimits($user->organization_id);
        $plans = SubscriptionPlan::where('is_active', true)->where('is_public', true)->get();
        $invoices = SaasInvoice::where('organization_id', $user->organization_id)->latest('id')->get();

        return Inertia::render('Subscription/Index', [
            'info' => $info,
            'plans' => $plans,
            'invoices' => $invoices,
        ]);
    }

    public function ownerUpgrade(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'plan_id' => ['required', 'exists:subscription_plans,id'],
            'billing_cycle' => ['required', 'in:MONTHLY,YEARLY'],
            'payment_method' => ['required', 'in:RAZORPAY,UPI_MANUAL,BANK_TRANSFER'],
        ]);

        $plan = SubscriptionPlan::findOrFail($data['plan_id']);
        $org = Organization::findOrFail($user->organization_id);
        $base = $data['billing_cycle'] === 'YEARLY' ? $plan->yearly_price_inr : $plan->monthly_price_inr;
        $gst = round($base * 0.18, 2);
        $end = $data['billing_cycle'] === 'YEARLY' ? now()->addYear() : now()->addMonth();

        DB::transaction(function () use ($org, $plan, $data, $base, $gst, $end) {
            OrganizationSubscription::updateOrCreate(
                ['organization_id' => $org->id],
                [
                    'plan_id' => $plan->id,
                    'billing_cycle' => $data['billing_cycle'],
                    'status' => 'ACTIVE',
                    'current_period_start' => now(),
                    'current_period_end' => $end,
                    'auto_renew' => true,
                ]
            );

            $org->update([
                'subscription_plan' => $plan->slug,
                'plan_valid_until' => $end->toDateString(),
                'max_rooms' => $plan->max_rooms,
                'max_branches' => $plan->max_branches,
                'ota_sync_enabled' => (bool) ($plan->features['otaSync'] ?? false),
                'multi_branch_enabled' => $plan->max_branches > 1,
                'is_active' => true,
            ]);

            SaasInvoice::create([
                'organization_id' => $org->id,
                'invoice_number' => 'SAAS-' . date('Y') . '-' . random_int(1000, 9999),
                'amount_inr' => $base,
                'gst_amount_inr' => $gst,
                'total_inr' => $base + $gst,
                'payment_method' => $data['payment_method'],
                'status' => 'PAID',
                'paid_at' => now(),
                'notes' => "Self-service {$plan->name} ({$data['billing_cycle']})",
            ]);
        });

        return back()->with('success', "Upgraded to {$plan->name} ({$data['billing_cycle']})!");
    }

    public function brochure()
    {
        return Inertia::render('SuperAdmin/Brochure', [
            'brochure' => \App\Models\BrochureSetting::current(),
            'plans' => SubscriptionPlan::where('is_active', true)->where('is_public', true)->get(),
        ]);
    }

    public function updateBrochure(Request $request)
    {
        $brochure = \App\Models\BrochureSetting::current();

        $data = $request->validate([
            'sales_phone' => ['required', 'string', 'max:30'],
            'sales_email' => ['required', 'email', 'max:120'],
            'website_url' => ['required', 'string', 'max:200'],
            'promo_headline' => ['required', 'string', 'max:200'],
            'show_pricing' => ['boolean'],
            'custom_pdf' => ['nullable', 'file', 'mimes:pdf', 'max:10240'],
        ]);

        if ($request->hasFile('custom_pdf')) {
            $data['custom_pdf_path'] = '/storage/' . $request->file('custom_pdf')->store('brochures', 'public');
        }
        unset($data['custom_pdf']);

        $brochure->update($data);

        return back()->with('success', 'Sales Brochure & Pitch Kit updated.');
    }

    public function publicBrochure()
    {
        $brochure = \App\Models\BrochureSetting::current();
        $plans = $brochure->show_pricing
            ? SubscriptionPlan::where('is_active', true)->where('is_public', true)->get()
            : collect();

        return Inertia::render('Public/Brochure', [
            'brochure' => $brochure,
            'plans' => $plans,
        ]);
    }
}
