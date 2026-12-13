<?php

namespace App\Services;

use App\Models\GuestDevice;
use App\Models\MarketingCampaign;
use App\Models\PushSubscription;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;

class WebPushService
{
    public function notifyStaffRoles(int $organizationId, int $branchId, array $roles, array $payload): int
    {
        $subs = PushSubscription::where('organization_id', $organizationId)
            ->where(function ($q) use ($branchId) {
                $q->where('branch_id', $branchId)->orWhereNull('branch_id');
            })
            ->whereIn('role', $roles)
            ->get();

        return $this->sendToSubscriptions($subs, $payload);
    }

    public function notifyGuestBooking(int $bookingId, array $payload): int
    {
        $devices = GuestDevice::where('booking_id', $bookingId)->get();

        return $this->sendToSubscriptions($devices, $payload);
    }

    public function sendMarketingBroadcast(MarketingCampaign $campaign): int
    {
        $query = GuestDevice::where('organization_id', $campaign->organization_id)
            ->where('promo_opt_in', true);

        if ($campaign->target_audience === 'checked_out_30d') {
            $cutoff = now()->subDays(30)->toDateString();
            $query->whereHas('booking', function ($q) use ($cutoff) {
                $q->where('status', 'checked_out')
                    ->whereDate('check_out_date', '<=', $cutoff);
            });
        }

        $devices = $query->get();

        $body = $campaign->message;
        if ($campaign->discount_code) {
            $body .= " Use code: {$campaign->discount_code}";
        }

        $sent = $this->sendToSubscriptions($devices, [
            'title' => $campaign->title,
            'body' => $body,
            'url' => $campaign->branch ? "/g/book/{$campaign->branch->code}" : '/',
            'tag' => "campaign-{$campaign->id}",
            'vibrate' => [200, 100, 200],
        ]);

        $campaign->update([
            'sent_count' => $sent,
            'sent_at' => now(),
        ]);

        return $sent;
    }

    private function sendToSubscriptions(iterable $records, array $payload): int
    {
        $publicKey = config('services.webpush.public_key');
        $privateKey = config('services.webpush.private_key');
        $subject = config('services.webpush.subject', 'mailto:admin@atithipms.in');

        if (! $publicKey || ! $privateKey) {
            return 0;
        }

        $items = collect($records);
        if ($items->isEmpty()) {
            return 0;
        }

        try {
            $webPush = new WebPush([
                'VAPID' => [
                    'subject' => $subject,
                    'publicKey' => $publicKey,
                    'privateKey' => $privateKey,
                ],
            ]);

            $recordMap = [];
            foreach ($items as $record) {
                if (empty($record->endpoint) || empty($record->p256dh) || empty($record->auth)) {
                    continue;
                }
                $recordMap[$record->endpoint] = $record;
                $webPush->queueNotification(
                    Subscription::create([
                        'endpoint' => $record->endpoint,
                        'publicKey' => $record->p256dh,
                        'authToken' => $record->auth,
                    ]),
                    json_encode($payload)
                );
            }

            $sent = 0;
            foreach ($webPush->flush() as $report) {
                $endpoint = $report->getRequest()->getUri()->__toString();
                if ($report->isSuccess()) {
                    $sent++;
                } elseif ($report->isSubscriptionExpired() && isset($recordMap[$endpoint])) {
                    $recordMap[$endpoint]->delete();
                }
            }

            return $sent;
        } catch (\Throwable $e) {
            report($e);

            return 0;
        }
    }
}
