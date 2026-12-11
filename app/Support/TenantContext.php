<?php

namespace App\Support;

use App\Models\Branch;
use App\Models\Organization;
use Illuminate\Http\Request;

class TenantContext
{
    public static function organization(Request $request): ?Organization
    {
        $user = $request->user();
        if (! $user) {
            return null;
        }

        return Organization::find($user->organization_id);
    }

    public static function activeBranchId(Request $request): int|string|null
    {
        $user = $request->user();
        if (! $user) {
            return null;
        }

        if ($user->role === 'owner') {
            $sessionBranch = $request->session()->get('active_branch_id');
            if ($sessionBranch === 'all') {
                return 'all';
            }
            if ($sessionBranch) {
                $exists = Branch::where('organization_id', $user->organization_id)
                    ->where('id', $sessionBranch)
                    ->exists();
                if ($exists) {
                    return (int) $sessionBranch;
                }
            }
        }

        if ($user->branch_id) {
            return (int) $user->branch_id;
        }

        $first = Branch::where('organization_id', $user->organization_id)->first();
        return $first?->id;
    }

    public static function activeBranch(Request $request): ?Branch
    {
        $user = $request->user();
        if (! $user) {
            return null;
        }

        $branchId = self::activeBranchId($request);
        if ($branchId === 'all' || ! $branchId) {
            return Branch::where('organization_id', $user->organization_id)->first();
        }

        return Branch::where('organization_id', $user->organization_id)->find($branchId);
    }

    public static function branchIdsScope(Request $request): array
    {
        $user = $request->user();
        if (! $user) {
            return [];
        }

        $branchId = self::activeBranchId($request);
        if ($branchId === 'all') {
            return Branch::where('organization_id', $user->organization_id)->pluck('id')->all();
        }

        return $branchId ? [(int) $branchId] : [];
    }

    /**
     * Indian GST slab for hotel room tariff:
     * Up to ₹7,500/night -> 5% GST (2.5% CGST + 2.5% SGST)
     * Above ₹7,500/night -> 18% GST (9% CGST + 9% SGST)
     */
    public static function roomGstRate(float $tariffPerNight): float
    {
        return $tariffPerNight > 7500 ? 18.0 : 5.0;
    }
}
