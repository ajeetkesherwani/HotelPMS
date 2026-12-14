<?php

namespace App\Http\Middleware;

use App\Models\ApprovalRequest;
use App\Models\Branch;
use App\Models\NotificationSoundSetting;
use App\Models\ServiceRequest;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();
        $organization = $user ? TenantContext::organization($request) : null;
        $branches = $user ? Branch::where('organization_id', $user->organization_id)->get() : collect();
        $activeBranchId = $user ? TenantContext::activeBranchId($request) : null;
        $activeBranch = $user ? TenantContext::activeBranch($request) : null;
        $branchIds = $user ? TenantContext::branchIdsScope($request) : [];

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'mobile' => $user->mobile,
                    'role' => $user->role,
                    'is_super_admin' => (bool) $user->is_super_admin,
                    'can_apply_discount' => $user->can_apply_discount,
                    'max_discount_percent' => $user->max_discount_percent,
                    'locale' => $user->locale,
                    'branch_id' => $user->branch_id,
                ] : null,
            ],
            'tenant' => [
                'organization' => $organization,
                'branches' => $branches,
                'activeBranchId' => $activeBranchId,
                'activeBranch' => $activeBranch,
            ],
            'badges' => $user ? [
                'pendingApprovals' => ApprovalRequest::where('organization_id', $user->organization_id)
                    ->whereIn('branch_id', $branchIds)
                    ->where('status', 'pending')
                    ->count(),
                'newServiceRequests' => ServiceRequest::where('organization_id', $user->organization_id)
                    ->whereIn('branch_id', $branchIds)
                    ->whereIn('status', ['new', 'on_the_way'])
                    ->count(),
                'myOpenTasksCount' => ServiceRequest::where('assigned_to', $user->id)->whereNotIn('status', ['done'])->count()
                    + \App\Models\MaintenanceTicket::where('assigned_to', $user->id)->whereNotIn('status', ['fixed'])->count(),
            ] : ['pendingApprovals' => 0, 'newServiceRequests' => 0, 'myOpenTasksCount' => 0],
            'locale' => $request->session()->get('locale', $user?->locale ?? 'en'),
            'vapidPublicKey' => config('services.webpush.public_key'),
            'soundSettings' => $user ? NotificationSoundSetting::forBranch($user->organization_id, $activeBranch?->id ?? $user->branch_id) : null,
            'impersonation' => $request->session()->has('impersonating_from_admin_id') ? [
                'active' => true,
                'organization_name' => $organization?->name,
            ] : null,
            'announcements' => $user && ! $user->is_super_admin
                ? \App\Models\PlatformAnnouncement::where('is_active', true)->latest('id')->get()
                : [],
            'planEnforcement' => $user && ! $user->is_super_admin
                ? \App\Services\PlanEnforcementService::getUsageAndLimits($user->organization_id)
                : null,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
