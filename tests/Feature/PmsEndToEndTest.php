<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Room;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PmsEndToEndTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_rbac_restricts_housekeeping_and_front_desk_appropriately(): void
    {
        $owner = User::where('email', 'owner@rajwadahotels.in')->firstOrFail();
        $desk = User::where('email', 'desk@rajwadahotels.in')->firstOrFail();
        $hk = User::where('email', 'hk@rajwadahotels.in')->firstOrFail();

        $this->actingAs($owner)->get('/settings')->assertStatus(200);
        $this->actingAs($owner)->get('/reports')->assertStatus(200);

        $this->actingAs($desk)->get('/room-board')->assertStatus(200);
        $this->actingAs($desk)->get('/settings')->assertRedirect('/room-board');

        $this->actingAs($hk)->get('/housekeeping')->assertStatus(200);
        $this->actingAs($hk)->get('/room-board')->assertRedirect('/housekeeping');
    }

    public function test_owner_can_switch_branches_and_all_properties(): void
    {
        $owner = User::where('email', 'owner@rajwadahotels.in')->firstOrFail();

        $this->actingAs($owner)
            ->post('/switch-branch', ['branch_id' => 'all'])
            ->assertRedirect();

        $this->assertEquals('all', session('active_branch_id'));
    }

    public function test_walkin_booking_charge_and_checkout_generates_gst_invoice_and_marks_dirty(): void
    {
        $desk = User::where('email', 'desk@rajwadahotels.in')->firstOrFail();
        $room = Room::where('room_number', '105')->firstOrFail();

        $this->actingAs($desk)->post('/bookings', [
            'room_id' => $room->id,
            'name' => 'Siddharth Jain',
            'mobile' => '9876501234',
            'check_in_date' => now()->toDateString(),
            'check_out_date' => now()->addDays(2)->toDateString(),
            'meal_plan' => 'CP',
            'adults' => 2,
            'children' => 0,
            'advance_paid' => 1000,
            'payment_mode' => 'upi',
            'is_walk_in' => true,
        ])->assertRedirect();

        $room->refresh();
        $this->assertEquals('occupied', $room->status);

        $booking = Booking::whereHas('guest', fn ($q) => $q->where('mobile', '9876501234'))->firstOrFail();

        $this->actingAs($desk)->post("/bookings/{$booking->id}/charges", [
            'category' => 'laundry',
            'description' => 'Express Laundry',
            'quantity' => 1,
            'unit_price' => 400,
        ])->assertRedirect();

        $this->actingAs($desk)->post("/bookings/{$booking->id}/check-out", [
            'payment_amount' => 5000,
            'payment_mode' => 'upi',
        ])->assertRedirect();

        $room->refresh();
        $booking->refresh();

        $this->assertEquals('dirty', $room->status);
        $this->assertEquals('checked_out', $booking->status);
        $this->assertNotNull($booking->invoice);
        $this->assertEquals('tax_invoice', $booking->invoice->type);
    }

    public function test_guest_room_qr_pin_verification_and_kot_order(): void
    {
        $room101 = Room::where('room_number', '101')->firstOrFail();

        // Wrong PIN fails
        $this->post("/g/room/{$room101->id}/verify", ['pin' => '0000'])
            ->assertSessionHasErrors('pin');

        // Correct last 4 digits of Aarav Mehta (9810112233 -> 2233)
        $this->post("/g/room/{$room101->id}/verify", ['pin' => '2233'])
            ->assertSessionHasNoErrors();

        $this->post("/g/room/{$room101->id}/request", [
            'type' => 'food',
            'items' => [['name' => 'Kulhad Masala Chai', 'qty' => 2, 'price' => 90]],
        ])->assertRedirect();

        $this->assertTrue(ServiceRequest::where('room_id', $room101->id)->where('total_amount', 180)->exists());
    }

    public function test_gstr1_and_form_c_csv_exports(): void
    {
        $owner = User::where('email', 'owner@rajwadahotels.in')->firstOrFail();

        $this->actingAs($owner)->get('/reports/gstr1')
            ->assertStatus(200)
            ->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

        $this->actingAs($owner)->get('/reports/form-c')
            ->assertStatus(200)
            ->assertSee('Elena Rostova');
    }

    public function test_staff_task_assignment_claim_sla_and_analytics(): void
    {
        $owner = User::where('email', 'owner@rajwadahotels.in')->firstOrFail();
        $hk = User::where('email', 'hk@rajwadahotels.in')->firstOrFail();

        $sr = ServiceRequest::where('status', 'new')->firstOrFail();

        // Owner assigns task to housekeeping staff
        $this->actingAs($owner)->post("/room-service/{$sr->id}/assign", [
            'assigned_to' => $hk->id,
        ])->assertRedirect();

        $sr->refresh();
        $this->assertEquals($hk->id, $sr->assigned_to);
        $this->assertNotNull($sr->assigned_at);

        // Staff claims/starts and completes task
        $this->actingAs($hk)->post("/room-service/{$sr->id}/claim")->assertRedirect();
        $sr->refresh();
        $this->assertNotNull($sr->started_at);
        $this->assertEquals('on_the_way', $sr->status);

        $this->actingAs($hk)->patch("/room-service/{$sr->id}", ['status' => 'done'])->assertRedirect();
        $sr->refresh();
        $this->assertEquals('done', $sr->status);
        $this->assertNotNull($sr->completed_at);

        // Reports page includes staffSlaAnalytics
        $this->actingAs($owner)->get('/reports?range=today&category=all')->assertStatus(200);
    }

    public function test_three_tier_escalation_engine_pass_task_and_clock_out_guard(): void
    {
        $owner = User::where('email', 'owner@rajwadahotels.in')->firstOrFail();
        $hk = User::where('email', 'hk@rajwadahotels.in')->firstOrFail();

        $sr = ServiceRequest::where('status', 'new')->firstOrFail();
        $sr->update([
            'assigned_to' => $hk->id,
            'assigned_at' => now()->subMinutes(6),
            'requested_at' => now()->subMinutes(10),
            'escalation_level' => 0,
        ]);

        // Stage 1 (+5m): Staff Reminder
        $this->get('/api/cron/check-task-escalations')->assertStatus(200)->assertJson(['ok' => true, 'reminders' => 1]);
        $sr->refresh();
        $this->assertEquals(1, $sr->escalation_level);

        // Stage 2 (+15m): Reception Escalation
        $sr->update(['requested_at' => now()->subMinutes(16)]);
        $this->get('/api/cron/check-task-escalations')->assertStatus(200)->assertJson(['ok' => true, 'escalations' => 1]);
        $sr->refresh();
        $hk->refresh();
        $this->assertEquals(2, $sr->escalation_level);
        $this->assertTrue($sr->is_escalated_to_reception);
        $this->assertEquals(1, $hk->escalation_count);

        // Shift Clock-Out Guard blocks when open tasks exist without force_handover
        $this->actingAs($hk)->post('/stock-hr/clock-out')->assertSessionHas('error');

        // Pass Task returns task to Front Desk
        $this->actingAs($hk)->post("/room-service/{$sr->id}/pass", ['reason' => 'Busy in another room'])->assertRedirect();
        $sr->refresh();
        $this->assertNull($sr->assigned_to);
        $this->assertEquals('Busy in another room', $sr->pass_reason);
    }

    public function test_buffet_facilities_and_gallery_management(): void
    {
        $owner = User::where('email', 'owner@rajwadahotels.in')->firstOrFail();

        $this->actingAs($owner)->post('/qr-studio/menu', [
            'category' => 'Breakfast',
            'name' => 'Sunrise Buffet',
            'price' => 550,
            'child_price' => 300,
            'is_veg' => true,
            'item_type' => 'BUFFET',
            'serving_start_time' => '07:00',
            'serving_end_time' => '10:30',
            'included_items' => ['Live Dosa Counter', 'Fresh Fruits'],
            'meal_plan_tag' => 'BREAKFAST',
        ])->assertRedirect();

        $this->actingAs($owner)->get('/dashboard/settings/facilities')->assertStatus(200);
        $this->actingAs($owner)->post('/settings/facilities', [
            'name' => 'Infinity Pool',
            'category' => 'Pool & Leisure',
            'access_type' => 'FREE_FOR_GUESTS',
            'action_type' => 'INFO_ONLY',
        ])->assertRedirect();

        $this->actingAs($owner)->get('/dashboard/settings/gallery')->assertStatus(200);
        $this->actingAs($owner)->post('/settings/gallery', [
            'category' => 'Pool & Spa',
            'image_url' => 'https://example.com/pool.jpg',
            'caption' => 'Sunset Pool',
        ])->assertRedirect();
    }

    public function test_smart_checkout_review_router_and_reputation_recovery(): void
    {
        $owner = User::where('email', 'owner@rajwadahotels.in')->firstOrFail();
        $booking = Booking::firstOrFail();

        // 5-star routes to Google Maps
        $this->get("/review/{$booking->feedback_token}")->assertStatus(200);
        $this->post("/review/{$booking->feedback_token}", [
            'rating' => 5,
            'comment' => 'Amazing hospitality!',
        ])->assertRedirect();

        $highFb = \App\Models\GuestFeedback::where('booking_id', $booking->id)->latest('id')->firstOrFail();
        $this->assertTrue($highFb->redirected_to_google);
        $this->assertEquals('RESOLVED', $highFb->resolution_status);

        // 2-star stays private & enters NEEDS_FOLLOWUP
        $this->post("/review/{$booking->feedback_token}", [
            'rating' => 2,
            'issue_tags' => ['Cleanliness', 'AC / Maintenance'],
            'comment' => 'AC was noisy.',
        ])->assertRedirect();

        $lowFb = \App\Models\GuestFeedback::where('booking_id', $booking->id)->latest('id')->firstOrFail();
        $this->assertFalse($lowFb->redirected_to_google);
        $this->assertEquals('NEEDS_FOLLOWUP', $lowFb->resolution_status);

        // Owner views Reputation dashboard & resolves
        $this->actingAs($owner)->get('/dashboard/reports/reviews')->assertStatus(200);
        $this->actingAs($owner)->post("/reports/reviews/{$lowFb->id}/resolve", [
            'manager_note' => 'Called guest and offered complimentary upgrade.',
        ])->assertRedirect();

        $lowFb->refresh();
        $this->assertEquals('RESOLVED', $lowFb->resolution_status);
    }

    public function test_super_admin_control_plane_impersonation_and_plan_enforcement(): void
    {
        $owner = User::where('email', 'owner@rajwadahotels.in')->firstOrFail();
        $superAdmin = User::where('email', 'superadmin@inroomer.in')->firstOrFail();

        // Owner cannot access /superadmin
        $this->actingAs($owner)->get('/superadmin')->assertRedirect('/room-board');

        // Super Admin can access /superadmin, tenants, plans, billing, announcements
        $this->actingAs($superAdmin)->get('/superadmin')->assertStatus(200);
        $this->actingAs($superAdmin)->get('/superadmin/tenants')->assertStatus(200);
        $this->actingAs($superAdmin)->get('/superadmin/plans')->assertStatus(200);
        $this->actingAs($superAdmin)->get('/superadmin/billing')->assertStatus(200);
        $this->actingAs($superAdmin)->get('/superadmin/announcements')->assertStatus(200);

        // 1-Click Deploy New Hotel
        $starterPlan = \App\Models\SubscriptionPlan::where('slug', 'starter')->firstOrFail();
        $this->actingAs($superAdmin)->post('/superadmin/tenants/deploy', [
            'hotel_name' => 'Amber Haveli',
            'owner_name' => 'Devendra Singh',
            'email' => 'amber@haveli.in',
            'mobile' => '9829099887',
            'password' => 'password',
            'city' => 'Jaipur',
            'plan_id' => $starterPlan->id,
            'status' => 'ACTIVE',
            'billing_cycle' => 'MONTHLY',
        ])->assertRedirect();

        $amberOrg = \App\Models\Organization::where('name', 'Amber Haveli')->firstOrFail();
        $this->assertTrue(\App\Models\SaasInvoice::where('organization_id', $amberOrg->id)->exists());

        // Impersonate & Exit
        $this->actingAs($superAdmin)->post("/superadmin/tenants/{$amberOrg->id}/impersonate")->assertRedirect('/room-board');
        $this->assertEquals('amber@haveli.in', auth()->user()->email);

        // Starter plan allows 1 branch, so adding a 2nd branch is blocked by quota
        $this->post('/settings/branches', [
            'name' => 'Amber Branch 2',
            'city' => 'Udaipur',
            'state' => 'Rajasthan',
            'address' => 'Lake Road',
            'phone' => '9829099888',
        ])->assertSessionHas('error');

        $this->post('/exit-impersonation')->assertRedirect('/superadmin/tenants');
        $this->assertEquals('superadmin@inroomer.in', auth()->user()->email);

        // Owner Subscription page
        $this->actingAs($owner)->get('/dashboard/subscription')->assertStatus(200);
    }

    public function test_super_admin_brochure_manager_and_public_brochure(): void
    {
        $superAdmin = User::where('email', 'superadmin@inroomer.in')->firstOrFail();

        $this->actingAs($superAdmin)->get('/superadmin/brochure')->assertStatus(200);
        $this->actingAs($superAdmin)->post('/superadmin/brochure', [
            'sales_phone' => '+91 98290 55555',
            'sales_email' => 'hello@inroomer.in',
            'website_url' => 'https://inroomer.in',
            'promo_headline' => 'Launch Offer: 30 Days Free Trial',
            'show_pricing' => true,
        ])->assertRedirect();

        // Public brochure accessible without login
        auth()->logout();
        $this->get('/brochure')->assertStatus(200)->assertSee('Launch Offer: 30 Days Free Trial');
    }
}
