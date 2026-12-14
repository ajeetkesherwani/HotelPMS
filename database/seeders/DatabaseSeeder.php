<?php

namespace Database\Seeders;

use App\Models\AmenityItem;
use App\Models\ApprovalRequest;
use App\Models\Booking;
use App\Models\BookingRoom;
use App\Models\Branch;
use App\Models\CashDrawerShift;
use App\Models\FolioCharge;
use App\Models\Guest;
use App\Models\GuestFeedback;
use App\Models\HotelFacility;
use App\Models\HotelGalleryImage;
use App\Models\Invoice;
use App\Models\LostFound;
use App\Models\MaintenanceTicket;
use App\Models\MenuItem;
use App\Models\Organization;
use App\Models\Payment;
use App\Models\PricingRule;
use App\Models\RateOverride;
use App\Models\Room;
use App\Models\RoomCategory;
use App\Models\ServiceRequest;
use App\Models\StaffAttendance;
use App\Models\StockItem;
use App\Models\StockMovement;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $today = Carbon::today();

        // 1. Organization (SaaS Tenant)
        $org = Organization::create([
            'name' => 'Royal Heritage Hospitality Pvt. Ltd.',
            'owner_name' => 'Vikramaditya Rathore',
            'email' => 'owner@rajwadahotels.in',
            'phone' => '+91 98290 11223',
            'subscription_plan' => 'pro',
            'plan_valid_until' => $today->copy()->addMonths(11),
            'max_rooms' => 50,
            'max_branches' => 5,
            'ota_sync_enabled' => true,
            'multi_branch_enabled' => true,
            'is_active' => true,
        ]);

        // 2. Branches
        $jaipur = Branch::create([
            'organization_id' => $org->id,
            'name' => 'Hotel Rajwada Palace',
            'code' => 'JAI-01',
            'description' => 'Boutique heritage hotel near Hawa Mahal with rooftop dining.',
            'email' => 'jaipur@rajwadahotels.in',
            'phone' => '+91 141 260 4455',
            'address' => '42 MI Road, Panch Batti',
            'city' => 'Jaipur',
            'state' => 'Rajasthan',
            'gstin' => '08AABCR1234F1Z5',
            'upi_id' => 'rajwadapalace@icici',
            'upi_name' => 'Hotel Rajwada Palace',
            'wifi_ssid' => 'Rajwada_Guest_5G',
            'wifi_password' => 'Welcome@Jaipur2026',
            'google_review_url' => 'https://g.page/r/rajwada-palace-jaipur/review',
            'checkin_time' => '12:00',
            'checkout_time' => '11:00',
            'weekend_days' => ['Fri', 'Sat', 'Sun'],
            'fb_gst_rate' => 5.00,
            'fb_service_charge_rate' => 5.00,
            'laundry_gst_rate' => 18.00,
        ]);

        $udaipur = Branch::create([
            'organization_id' => $org->id,
            'name' => 'Lakeview Retreat',
            'code' => 'UDR-02',
            'description' => 'Lakeside luxury rooms overlooking Fateh Sagar.',
            'email' => 'udaipur@rajwadahotels.in',
            'phone' => '+91 294 242 8899',
            'address' => '18 Fateh Sagar Promenade',
            'city' => 'Udaipur',
            'state' => 'Rajasthan',
            'gstin' => '08AABCR1234F1Z5',
            'upi_id' => 'lakeviewretreat@hdfcbank',
            'upi_name' => 'Lakeview Retreat Udaipur',
            'wifi_ssid' => 'Lakeview_Guest',
            'wifi_password' => 'Udaipur@Lakes',
            'google_review_url' => 'https://g.page/r/lakeview-udaipur/review',
            'checkin_time' => '13:00',
            'checkout_time' => '11:00',
            'weekend_days' => ['Sat', 'Sun'],
            'fb_gst_rate' => 5.00,
            'fb_service_charge_rate' => 5.00,
            'laundry_gst_rate' => 18.00,
        ]);

        // 3. Users & Staff
        $owner = User::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Vikramaditya Rathore',
            'email' => 'owner@rajwadahotels.in',
            'mobile' => '9829011223',
            'password' => Hash::make('password'),
            'role' => 'owner',
            'can_apply_discount' => true,
            'max_discount_percent' => 100,
            'monthly_salary' => 0,
            'shift' => 'morning',
            'is_login_enabled' => true,
        ]);

        $frontDesk = User::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Priya Sharma',
            'email' => 'desk@rajwadahotels.in',
            'mobile' => '9829122334',
            'password' => Hash::make('password'),
            'role' => 'front_desk',
            'can_apply_discount' => false,
            'max_discount_percent' => 5,
            'monthly_salary' => 24000,
            'shift' => 'morning',
            'is_login_enabled' => true,
        ]);

        $housekeeping = User::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Raju Meena',
            'email' => 'hk@rajwadahotels.in',
            'mobile' => '9829233445',
            'password' => Hash::make('password'),
            'role' => 'housekeeping',
            'can_apply_discount' => false,
            'max_discount_percent' => 0,
            'monthly_salary' => 16500,
            'shift' => 'morning',
            'is_login_enabled' => true,
        ]);

        $chef = User::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Rameshwar Joshi (Chef)',
            'email' => null,
            'mobile' => '9829344556',
            'password' => null,
            'role' => 'staff',
            'monthly_salary' => 28000,
            'shift' => 'morning',
            'is_login_enabled' => false,
        ]);

        $cleaner = User::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Sunita Devi (Housekeeping)',
            'email' => null,
            'mobile' => '9829455667',
            'password' => null,
            'role' => 'staff',
            'monthly_salary' => 14500,
            'shift' => 'evening',
            'is_login_enabled' => false,
        ]);

        // 4. Room Categories & Rooms (Branch 1: 2 categories, 10 rooms)
        $deluxe = RoomCategory::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Deluxe Room',
            'code' => 'DLX',
            'base_rate' => 3200,
            'weekend_rate' => 3800,
            'extra_bed_charge' => 600,
            'max_occupancy' => 3,
            'meal_plans' => ['EP' => 0, 'CP' => 350, 'MAP' => 850, 'AP' => 1400],
            'amenities' => ['AC', 'Wi-Fi', 'Smart TV', 'Tea/Coffee Kettle', 'Hot Water'],
            'ical_export_token' => Str::random(24),
        ]);

        $superDeluxe = RoomCategory::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Super Deluxe Suite',
            'code' => 'SDLX',
            'base_rate' => 5800,
            'weekend_rate' => 6800,
            'extra_bed_charge' => 900,
            'max_occupancy' => 4,
            'meal_plans' => ['EP' => 0, 'CP' => 450, 'MAP' => 1100, 'AP' => 1700],
            'amenities' => ['AC', 'Wi-Fi', 'Smart TV', 'Bathtub', 'Minibar', 'Balcony'],
            'ical_export_token' => Str::random(24),
        ]);

        $jaipurRooms = [];
        for ($i = 1; $i <= 5; $i++) {
            $num = (string) (100 + $i);
            $jaipurRooms[$num] = Room::create([
                'organization_id' => $org->id,
                'branch_id' => $jaipur->id,
                'room_category_id' => $deluxe->id,
                'room_number' => $num,
                'floor' => 1,
                'status' => match ($num) {
                    '101', '102' => 'occupied',
                    '103' => 'reserved',
                    '104' => 'dirty',
                    default => 'available',
                },
            ]);
        }
        for ($i = 1; $i <= 5; $i++) {
            $num = (string) (200 + $i);
            $jaipurRooms[$num] = Room::create([
                'organization_id' => $org->id,
                'branch_id' => $jaipur->id,
                'room_category_id' => $superDeluxe->id,
                'room_number' => $num,
                'floor' => 2,
                'status' => match ($num) {
                    '201' => 'occupied',
                    '202' => 'reserved',
                    '203' => 'maintenance',
                    default => 'available',
                },
            ]);
        }

        // Branch 2 rooms
        $lakeCat = RoomCategory::create([
            'organization_id' => $org->id,
            'branch_id' => $udaipur->id,
            'name' => 'Lake Facing Suite',
            'code' => 'LFS',
            'base_rate' => 6500,
            'weekend_rate' => 7500,
            'extra_bed_charge' => 1000,
            'max_occupancy' => 3,
            'meal_plans' => ['EP' => 0, 'CP' => 500, 'MAP' => 1200, 'AP' => 1800],
            'amenities' => ['AC', 'Wi-Fi', 'Lake View', 'Bathtub'],
            'ical_export_token' => Str::random(24),
        ]);
        for ($i = 1; $i <= 4; $i++) {
            Room::create([
                'organization_id' => $org->id,
                'branch_id' => $udaipur->id,
                'room_category_id' => $lakeCat->id,
                'room_number' => (string) (300 + $i),
                'floor' => 3,
                'status' => $i === 1 ? 'occupied' : 'available',
            ]);
        }

        // Rate Overrides & Yield Rules
        RateOverride::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'room_category_id' => $superDeluxe->id,
            'name' => 'Wedding Muhurat Peak',
            'start_date' => $today->copy()->addDays(4),
            'end_date' => $today->copy()->addDays(7),
            'rate' => 8200,
        ]);

        PricingRule::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'room_category_id' => null,
            'name' => 'High Occupancy Surge (>= 80%)',
            'min_occupancy_percent' => 80,
            'adjustment_percent' => 15,
            'is_active' => true,
        ]);

        // 5. Open Cash Drawer Shift
        $shift = CashDrawerShift::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'user_id' => $frontDesk->id,
            'opening_cash' => 5000,
            'expected_cash' => 8500,
            'status' => 'open',
            'opened_at' => $today->copy()->setHour(8),
        ]);

        // 6. Guests & Bookings
        $g1 = Guest::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Aarav Mehta',
            'mobile' => '9810112233',
            'email' => 'aarav.mehta@example.in',
            'id_type' => 'Aadhaar',
            'id_number' => 'XXXX-XXXX-4521',
            'address' => 'B-14 Malviya Nagar',
            'city' => 'New Delhi',
            'nationality' => 'Indian',
            'is_foreigner' => false,
        ]);

        $g2 = Guest::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Elena Rostova',
            'mobile' => '9820445566',
            'email' => 'elena.r@example.com',
            'id_type' => 'Passport',
            'id_number' => 'P9948271',
            'address' => 'Moscow, Russia',
            'city' => 'Moscow',
            'nationality' => 'Russian',
            'passport_number' => 'P9948271',
            'visa_number' => 'IN-TV-883920',
            'arrival_in_india_date' => $today->copy()->subDays(3),
            'is_foreigner' => true,
        ]);

        $g3 = Guest::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Rohan Kulkarni',
            'mobile' => '9765432109',
            'email' => 'rohan.k@infosys-client.in',
            'id_type' => 'Driving License',
            'id_number' => 'MH12-2018-004912',
            'city' => 'Pune',
            'nationality' => 'Indian',
            'is_foreigner' => false,
        ]);

        $g4 = Guest::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Neha Agarwal',
            'mobile' => '9988776655',
            'city' => 'Mumbai',
            'nationality' => 'Indian',
            'is_foreigner' => false,
        ]);

        // Active Checked-in Booking 1 (Room 101 - Departing Today!)
        $b1 = Booking::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_number' => 'BK-2026-1001',
            'guest_id' => $g1->id,
            'source' => 'reservation',
            'meal_plan' => 'CP',
            'check_in_date' => $today->copy()->subDays(2),
            'check_out_date' => $today->copy(),
            'actual_check_in_at' => $today->copy()->subDays(2)->setHour(13),
            'status' => 'checked_in',
            'adults' => 2,
            'advance_paid' => 3500,
            'pre_checkin_token' => Str::random(32),
            'feedback_token' => Str::random(32),
            'created_by' => $frontDesk->id,
        ]);
        BookingRoom::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b1->id,
            'room_id' => $jaipurRooms['101']->id,
            'room_category_id' => $deluxe->id,
            'tariff_per_night' => 3550,
            'status' => 'checked_in',
        ]);
        FolioCharge::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b1->id,
            'room_id' => $jaipurRooms['101']->id,
            'category' => 'room',
            'description' => 'Room 101 Tariff (2 Nights - CP)',
            'quantity' => 2,
            'unit_price' => 3550,
            'amount' => 7100,
            'gst_rate' => 5,
            'gst_amount' => 355,
            'service_charge_amount' => 0,
            'total_amount' => 7455,
            'charged_at' => $today->copy()->subDays(2),
            'created_by' => $frontDesk->id,
        ]);
        FolioCharge::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b1->id,
            'room_id' => $jaipurRooms['101']->id,
            'category' => 'fb',
            'description' => 'Paneer Tikka & Masala Chai',
            'quantity' => 1,
            'unit_price' => 520,
            'amount' => 520,
            'gst_rate' => 5,
            'gst_amount' => 26,
            'service_charge_amount' => 26,
            'total_amount' => 572,
            'charged_at' => $today->copy()->subDay(),
            'created_by' => $frontDesk->id,
        ]);
        Payment::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b1->id,
            'amount' => 3500,
            'mode' => 'cash',
            'reference' => 'ADV-1001',
            'is_advance' => true,
            'cash_drawer_shift_id' => $shift->id,
            'received_by' => $frontDesk->id,
            'paid_at' => $today->copy()->subDays(2),
        ]);
        Invoice::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b1->id,
            'invoice_number' => 'PRO-2026-1001',
            'type' => 'proforma',
            'room_subtotal' => 7100,
            'fb_subtotal' => 520,
            'other_subtotal' => 0,
            'discount_amount' => 0,
            'cgst_amount' => 190.50,
            'sgst_amount' => 190.50,
            'service_charge_amount' => 26,
            'grand_total' => 8027,
            'paid_amount' => 3500,
            'balance_due' => 4527,
            'status' => 'running',
            'share_token' => Str::random(32),
            'issued_at' => now(),
        ]);

        // Active Checked-in Booking 2 (Room 201 - Foreign Guest for Form C)
        $b2 = Booking::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_number' => 'BK-2026-1002',
            'guest_id' => $g2->id,
            'source' => 'ota_booking',
            'meal_plan' => 'MAP',
            'check_in_date' => $today->copy()->subDay(),
            'check_out_date' => $today->copy()->addDays(2),
            'actual_check_in_at' => $today->copy()->subDay()->setHour(14),
            'status' => 'checked_in',
            'adults' => 1,
            'advance_paid' => 6000,
            'pre_checkin_token' => Str::random(32),
            'feedback_token' => Str::random(32),
            'created_by' => $frontDesk->id,
        ]);
        BookingRoom::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b2->id,
            'room_id' => $jaipurRooms['201']->id,
            'room_category_id' => $superDeluxe->id,
            'tariff_per_night' => 6900,
            'status' => 'checked_in',
        ]);
        FolioCharge::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b2->id,
            'room_id' => $jaipurRooms['201']->id,
            'category' => 'room',
            'description' => 'Room 201 Tariff (3 Nights - MAP)',
            'quantity' => 3,
            'unit_price' => 6900,
            'amount' => 20700,
            'gst_rate' => 5,
            'gst_amount' => 1035,
            'service_charge_amount' => 0,
            'total_amount' => 21735,
            'charged_at' => $today->copy()->subDay(),
            'created_by' => $frontDesk->id,
        ]);
        Payment::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b2->id,
            'amount' => 6000,
            'mode' => 'upi',
            'reference' => 'UPI-4928173',
            'is_advance' => true,
            'received_by' => $frontDesk->id,
            'paid_at' => $today->copy()->subDay(),
        ]);

        // Active Checked-in Booking 3 (Room 102)
        $b3 = Booking::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_number' => 'BK-2026-1003',
            'guest_id' => $g3->id,
            'source' => 'walk_in',
            'meal_plan' => 'EP',
            'check_in_date' => $today->copy(),
            'check_out_date' => $today->copy()->addDays(2),
            'actual_check_in_at' => $today->copy()->setHour(11),
            'status' => 'checked_in',
            'adults' => 2,
            'discount_amount' => 600,
            'discount_status' => 'pending',
            'pre_checkin_token' => Str::random(32),
            'feedback_token' => Str::random(32),
            'created_by' => $frontDesk->id,
        ]);
        BookingRoom::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b3->id,
            'room_id' => $jaipurRooms['102']->id,
            'room_category_id' => $deluxe->id,
            'tariff_per_night' => 3200,
            'status' => 'checked_in',
        ]);
        FolioCharge::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b3->id,
            'room_id' => $jaipurRooms['102']->id,
            'category' => 'room',
            'description' => 'Room 102 Tariff (2 Nights - EP)',
            'quantity' => 2,
            'unit_price' => 3200,
            'amount' => 6400,
            'gst_rate' => 5,
            'gst_amount' => 320,
            'service_charge_amount' => 0,
            'total_amount' => 6720,
            'charged_at' => $today->copy(),
            'created_by' => $frontDesk->id,
        ]);

        ApprovalRequest::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b3->id,
            'requested_by' => $frontDesk->id,
            'type' => 'discount',
            'requested_value' => 600,
            'reason' => 'Corporate repeat guest discount request (>5%)',
            'status' => 'pending',
        ]);

        // Today's Arrival Booking 4 (Room 103 - Checked-in Online!)
        $b4 = Booking::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_number' => 'BK-2026-1004',
            'guest_id' => $g4->id,
            'source' => 'reservation',
            'meal_plan' => 'CP',
            'check_in_date' => $today->copy(),
            'check_out_date' => $today->copy()->addDays(2),
            'status' => 'checked_in_online',
            'adults' => 2,
            'advance_paid' => 2000,
            'pre_checkin_token' => Str::random(32),
            'feedback_token' => Str::random(32),
            'created_by' => $frontDesk->id,
        ]);
        BookingRoom::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b4->id,
            'room_id' => $jaipurRooms['103']->id,
            'room_category_id' => $deluxe->id,
            'tariff_per_night' => 3550,
            'status' => 'reserved',
        ]);

        // Pending QR Self-Booking Request
        $b5 = Booking::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_number' => 'QR-2026-1005',
            'guest_id' => $g4->id,
            'source' => 'qr_request',
            'meal_plan' => 'EP',
            'check_in_date' => $today->copy()->addDay(),
            'check_out_date' => $today->copy()->addDays(3),
            'status' => 'pending_qr',
            'adults' => 2,
            'notes' => 'Walk-in guest scanned reception QR.',
            'pre_checkin_token' => Str::random(32),
            'feedback_token' => Str::random(32),
        ]);
        BookingRoom::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b5->id,
            'room_id' => null,
            'room_category_id' => $deluxe->id,
            'tariff_per_night' => 3200,
            'status' => 'reserved',
        ]);

        // 7. Menu Items & Free Amenities
        $menuData = [
            ['Starters', 'Paneer Tikka', 'Charcoal grilled cottage cheese with mint chutney', 340, true],
            ['Starters', 'Chicken Malai Kabab', 'Creamy tandoori chicken morsels', 420, false],
            ['Starters', 'Crispy Corn Salt & Pepper', 'Golden fried sweet corn with spices', 260, true],
            ['Main Course', 'Dal Baati Churma Thali', 'Authentic Rajasthani signature platter', 480, true],
            ['Main Course', 'Butter Chicken', 'Rich tomato makhani gravy with naan', 520, false],
            ['Main Course', 'Paneer Lababdar', 'Slow-simmered cottage cheese curry', 390, true],
            ['Beverages', 'Kulhad Masala Chai', 'Freshly brewed spiced Indian tea', 90, true],
            ['Beverages', 'Fresh Lime Soda', 'Sweet & salted chilled refresher', 110, true],
        ];
        foreach ($menuData as [$cat, $name, $desc, $price, $veg]) {
            MenuItem::create([
                'organization_id' => $org->id,
                'branch_id' => $jaipur->id,
                'category' => $cat,
                'name' => $name,
                'description' => $desc,
                'price' => $price,
                'is_veg' => $veg,
                'is_available' => true,
                'item_type' => 'A_LA_CARTE',
                'meal_plan_tag' => 'NONE',
            ]);
        }

        MenuItem::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'category' => 'Breakfast',
            'name' => 'Royal Rajasthani Breakfast Buffet',
            'description' => 'All-you-can-eat heritage breakfast spread with live counters',
            'price' => 450,
            'child_price' => 250,
            'is_veg' => true,
            'is_available' => true,
            'item_type' => 'BUFFET',
            'serving_start_time' => '07:00',
            'serving_end_time' => '10:30',
            'included_items' => ['Live Dosa & Omelette Counter', 'Poha & Jalebi', '6 Hot Mains', 'Fresh Cut Fruits & Juices', 'Masala Chai & Filter Coffee'],
            'meal_plan_tag' => 'BREAKFAST',
        ]);

        MenuItem::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'category' => 'Main Course',
            'name' => 'Grand Maharaja Dinner Buffet',
            'description' => 'Evening rooftop buffet with live tandoor & dessert bar',
            'price' => 899,
            'child_price' => 499,
            'is_veg' => true,
            'is_available' => true,
            'item_type' => 'BUFFET',
            'serving_start_time' => '19:00',
            'serving_end_time' => '23:00',
            'included_items' => ['Live Tandoor Starters', 'Dal Baati Churma', '4 Curries & Assorted Breads', 'Salad Bar', '4 Indian Desserts'],
            'meal_plan_tag' => 'DINNER',
        ]);

        // Hotel Facilities
        HotelFacility::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Courtyard Swimming Pool',
            'category' => 'Pool & Leisure',
            'description' => 'Temperature-controlled outdoor heritage pool with sun loungers.',
            'access_type' => 'FREE_FOR_GUESTS',
            'open_time' => '06:30',
            'close_time' => '21:00',
            'rules' => 'Nylon swimwear required. Children under 12 must be accompanied.',
            'action_type' => 'INFO_ONLY',
            'image_url' => 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800&auto=format&fit=crop',
            'is_active' => true,
            'sort_order' => 1,
        ]);

        HotelFacility::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Ayurvedic Spa & Wellness',
            'category' => 'Spa & Wellness',
            'description' => 'Traditional Abhyanga massage, steam & aromatherapy.',
            'access_type' => 'PAID',
            'price_label' => '₹1,499 / 60 min session',
            'open_time' => '09:00',
            'close_time' => '21:00',
            'rules' => 'Prior slot reservation recommended 2 hours before.',
            'action_type' => 'REQUEST_SLOT_OR_TABLE',
            'image_url' => 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&auto=format&fit=crop',
            'is_active' => true,
            'sort_order' => 2,
        ]);

        HotelFacility::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Hawa Mahal Rooftop Bar & Lounge',
            'category' => 'Dining & Bar',
            'description' => 'Craft cocktails, mocktails, and panoramic Pink City views.',
            'access_type' => 'PAY_PER_ORDER',
            'price_label' => 'Pay per order',
            'open_time' => '17:00',
            'close_time' => '23:30',
            'rules' => 'Smart casual dress code after 7 PM.',
            'action_type' => 'REQUEST_SLOT_OR_TABLE',
            'image_url' => 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800&auto=format&fit=crop',
            'is_active' => true,
            'sort_order' => 3,
        ]);

        // Hotel Gallery Images
        $gallery = [
            ['Property & Lobby', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1000&auto=format&fit=crop', 'Grand Heritage Courtyard & Poolside', 'Book Direct', null],
            ['Rooms & Suites', 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000&auto=format&fit=crop', 'Super Deluxe Heritage Suite', 'Explore Rooms', null],
            ['Dining & Bar', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000&auto=format&fit=crop', 'Rooftop Dining & Live Counters', 'View Food Menu', null],
            ['Pool & Spa', 'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1000&auto=format&fit=crop', 'Evening Poolside Cabanas', null, null],
        ];
        foreach ($gallery as $idx => [$cat, $url, $cap, $ctaLabel, $ctaRoute]) {
            HotelGalleryImage::create([
                'organization_id' => $org->id,
                'branch_id' => $jaipur->id,
                'category' => $cat,
                'image_url' => $url,
                'caption' => $cap,
                'cta_label' => $ctaLabel,
                'cta_route' => $ctaRoute,
                'sort_order' => $idx + 1,
            ]);
        }

        foreach (['Extra Bath Towel', 'Packaged Water Bottle (1L)', 'Extra Pillow', 'Dental Kit', 'Tea/Coffee Refill'] as $am) {
            AmenityItem::create([
                'organization_id' => $org->id,
                'branch_id' => $jaipur->id,
                'name' => $am,
                'is_free' => true,
                'price' => 0,
                'is_available' => true,
            ]);
        }

        // 8. Live Service Requests (KOT & Amenities)
        ServiceRequest::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b1->id,
            'room_id' => $jaipurRooms['101']->id,
            'type' => 'food',
            'items' => [
                ['name' => 'Kulhad Masala Chai', 'qty' => 2, 'price' => 90],
                ['name' => 'Paneer Tikka', 'qty' => 1, 'price' => 340],
            ],
            'notes' => 'Less spicy please',
            'total_amount' => 520,
            'status' => 'new',
            'kot_number' => 'KOT-401',
            'requested_at' => now()->subMinutes(8),
        ]);

        ServiceRequest::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b2->id,
            'room_id' => $jaipurRooms['201']->id,
            'type' => 'amenity',
            'items' => [
                ['name' => 'Extra Bath Towel', 'qty' => 2, 'price' => 0],
                ['name' => 'Packaged Water Bottle (1L)', 'qty' => 2, 'price' => 0],
            ],
            'total_amount' => 0,
            'status' => 'on_the_way',
            'assigned_to' => $housekeeping->id,
            'requested_at' => now()->subMinutes(15),
        ]);

        // 9. Maintenance & Lost/Found
        MaintenanceTicket::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'room_id' => $jaipurRooms['203']->id,
            'title' => 'Split AC cooling low & thermostat error',
            'description' => 'Needs gas top-up and filter cleaning.',
            'priority' => 'high',
            'status' => 'in_progress',
            'assigned_to' => $housekeeping->id,
            'repair_cost' => 1200,
            'reported_at' => now()->subHours(5),
        ]);

        LostFound::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'room_id' => $jaipurRooms['104']->id,
            'item_name' => 'Apple Watch Charger & Cable',
            'description' => 'Found near bedside table after checkout',
            'storage_location' => 'Front Desk Locker #2',
            'found_date' => $today->copy()->subDay(),
            'status' => 'stored',
        ]);

        // 10. Stock Items & Movements
        $waterStock = StockItem::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => '1L Mineral Water Bottles',
            'unit' => 'bottles',
            'current_qty' => 14,
            'low_stock_threshold' => 24,
        ]);
        $soapStock = StockItem::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'name' => 'Herbal Bath Soap (30g)',
            'unit' => 'pcs',
            'current_qty' => 120,
            'low_stock_threshold' => 30,
        ]);
        StockMovement::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'stock_item_id' => $waterStock->id,
            'type' => 'used',
            'quantity' => 10,
            'notes' => 'Morning room replenishment',
            'recorded_by' => $housekeeping->id,
            'recorded_at' => now()->subHours(2),
        ]);

        // 11. Staff Attendance (Today)
        foreach ([$frontDesk, $housekeeping, $chef, $cleaner] as $staff) {
            StaffAttendance::create([
                'organization_id' => $org->id,
                'branch_id' => $jaipur->id,
                'user_id' => $staff->id,
                'date' => $today->toDateString(),
                'status' => 'present',
                'shift' => $staff->shift,
            ]);
        }

        // 12. Sample Guest Feedback
        GuestFeedback::create([
            'organization_id' => $org->id,
            'branch_id' => $jaipur->id,
            'booking_id' => $b1->id,
            'guest_name' => 'Karan Malhotra',
            'rating' => 2,
            'comment' => 'Check-in took 15 minutes during afternoon rush, though room was clean.',
            'redirected_to_google' => false,
            'submitted_at' => now()->subDays(3),
        ]);

        $this->call(SaasPlatformSeeder::class);
    }
}
