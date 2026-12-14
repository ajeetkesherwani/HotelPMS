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
}
