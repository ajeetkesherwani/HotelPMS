<?php

namespace App\Http\Controllers;

use App\Models\GuestDevice;
use App\Models\MarketingCampaign;
use App\Services\WebPushService;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;

class MarketingController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $campaigns = MarketingCampaign::with('branch')
            ->where('organization_id', $user->organization_id)
            ->latest('id')
            ->get();

        $subscribedCount = GuestDevice::where('organization_id', $user->organization_id)
            ->where('promo_opt_in', true)
            ->count();

        $totalDevices = GuestDevice::where('organization_id', $user->organization_id)->count();

        return Inertia::render('Marketing/Index', [
            'campaigns' => $campaigns,
            'subscribedCount' => $subscribedCount,
            'totalDevices' => $totalDevices,
        ]);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'message' => ['required', 'string', 'max:500'],
            'discount_code' => ['nullable', 'string', 'max:50'],
            'valid_till' => ['nullable', 'date'],
            'target_audience' => ['required', 'in:all_past_guests,checked_out_30d'],
        ]);

        MarketingCampaign::create([
            ...$data,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch?->id,
            'created_by' => $user->id,
        ]);

        return back()->with('success', 'Campaign created! Click "Send Push Broadcast" when ready.');
    }

    public function broadcast(Request $request, MarketingCampaign $campaign, WebPushService $push)
    {
        abort_unless($campaign->organization_id === $request->user()->organization_id, 403);

        $sent = $push->sendMarketingBroadcast($campaign);

        return back()->with('success', "Push broadcast dispatched to {$sent} subscribed guest device(s).");
    }
}
