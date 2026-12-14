<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\Organization;
use App\Models\OrganizationSubscription;
use App\Models\Room;
use App\Models\User;

class PlanEnforcementService
{
    public static function getSubscription(int $organizationId): ?OrganizationSubscription
    {
        return OrganizationSubscription::with('plan')
            ->where('organization_id', $organizationId)
            ->first();
    }

    public static function getUsageAndLimits(int $organizationId): array
    {
        $org = Organization::find($organizationId);
        $sub = self::getSubscription($organizationId);
        $plan = $sub?->plan;

        $branchesUsed = Branch::where('organization_id', $organizationId)->count();
        $roomsUsed = Room::where('organization_id', $organizationId)->count();
        $staffUsed = User::where('organization_id', $organizationId)->where('is_super_admin', false)->count();

        $maxBranches = $plan?->max_branches ?? $org?->max_branches ?? 1;
        $maxRooms = $plan?->max_rooms ?? $org?->max_rooms ?? 20;
        $maxStaff = $plan?->max_staff ?? 10;

        return [
            'subscription' => $sub,
            'plan' => $plan,
            'usage' => [
                'branches' => $branchesUsed,
                'rooms' => $roomsUsed,
                'staff' => $staffUsed,
            ],
            'limits' => [
                'max_branches' => $maxBranches,
                'max_rooms' => $maxRooms,
                'max_staff' => $maxStaff,
            ],
            'features' => $plan?->features ?? [
                'otaSync' => (bool) ($org?->ota_sync_enabled ?? false),
                'smartPricing' => true,
                'pwaPushMarketing' => true,
                'customRingtones' => true,
                'formCExport' => true,
            ],
            'is_suspended' => $sub ? ($sub->status === 'SUSPENDED') : false,
        ];
    }

    public static function checkQuota(int $organizationId, string $resource, int $adding = 1): ?string
    {
        $info = self::getUsageAndLimits($organizationId);
        $used = $info['usage'][$resource] ?? 0;
        $max = $info['limits']["max_{$resource}"] ?? 999;

        if (($used + $adding) > $max) {
            $planName = $info['plan']?->name ?? 'current';
            return "Plan limit reached: your {$planName} plan allows up to {$max} {$resource} (currently using {$used}). Please upgrade your plan.";
        }

        return null;
    }

    public static function hasFeature(int $organizationId, string $feature): bool
    {
        $info = self::getUsageAndLimits($organizationId);
        return (bool) ($info['features'][$feature] ?? false);
    }

    public static function isSuspended(int $organizationId): bool
    {
        $sub = self::getSubscription($organizationId);
        return $sub?->status === 'SUSPENDED';
    }
}
