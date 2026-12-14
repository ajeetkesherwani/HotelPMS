<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\BookingController;
use App\Http\Controllers\GuestPortalController;
use App\Http\Controllers\HousekeepingController;
use App\Http\Controllers\MarketingController;
use App\Http\Controllers\PushAndPwaController;
use App\Http\Controllers\QrStudioController;
use App\Http\Controllers\RateInventoryController;
use App\Http\Controllers\ReportsController;
use App\Http\Controllers\RoomBoardController;
use App\Http\Controllers\ServiceRequestController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\StockHrController;
use Illuminate\Support\Facades\Route;

// Public Auth Routes
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->name('login.post');
    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->name('register.post');
});

// Public Guest QR & Self-Service Routes (No Auth Required)
Route::prefix('g')->group(function () {
    Route::get('/room/{room}', [GuestPortalController::class, 'roomPortal'])->name('guest.room');
    Route::post('/room/{room}/verify', [GuestPortalController::class, 'verifyRoomPin'])->name('guest.room.verify');
    Route::post('/room/{room}/request', [GuestPortalController::class, 'submitRoomRequest'])->name('guest.room.request');
    Route::post('/room/{room}/housekeeping-preference', [GuestPortalController::class, 'updateHousekeepingPreference'])->name('guest.room.hk-pref');
    Route::post('/room/{room}/concierge', [GuestPortalController::class, 'submitConciergeRequest'])->name('guest.room.concierge');
    Route::post('/room/{room}/push-subscribe', [PushAndPwaController::class, 'guestSubscribe'])->name('guest.room.push-subscribe');
    Route::get('/room/{room}/realtime-status', [PushAndPwaController::class, 'guestRealtimeStatus'])->name('guest.room.realtime');
    Route::post('/pwa/promo-opt-in', [PushAndPwaController::class, 'guestTogglePromo'])->name('guest.pwa.promo');
    Route::post('/pwa/installed', [PushAndPwaController::class, 'guestMarkInstalled'])->name('guest.pwa.installed');
    Route::get('/hotel/{branchCode}/home', [PushAndPwaController::class, 'hotelHome'])->name('guest.hotel.home');

    Route::get('/book/{branchCode}', [GuestPortalController::class, 'receptionBooking'])->name('guest.book');
    Route::post('/book/{branchCode}', [GuestPortalController::class, 'submitReceptionBooking'])->name('guest.book.submit');

    Route::get('/pre-checkin/{token}', [GuestPortalController::class, 'preCheckin'])->name('guest.precheckin');
    Route::post('/pre-checkin/{token}', [GuestPortalController::class, 'submitPreCheckin'])->name('guest.precheckin.submit');

    Route::get('/feedback/{token}', [GuestPortalController::class, 'feedback'])->name('guest.feedback');
    Route::post('/feedback/{token}', [GuestPortalController::class, 'submitFeedback'])->name('guest.feedback.submit');

    Route::get('/invoice/{token}', [GuestPortalController::class, 'publicInvoice'])->name('guest.invoice');
});
Route::get('/guest/{room}', [GuestPortalController::class, 'roomPortal'])->name('guest.room.alias');

// Public Dynamic PWA Manifest
Route::get('/api/manifest/{branchCode}', [PushAndPwaController::class, 'manifest'])->name('pwa.manifest');

// Public OTA iCal Export
Route::get('/ical/{token}.ics', [RateInventoryController::class, 'exportIcal'])->name('ical.export');

// Authenticated PMS Routes
Route::middleware('auth')->group(function () {
    Route::get('/', fn () => auth()->user()->role === 'housekeeping'
        ? redirect()->route('housekeeping.index')
        : redirect()->route('room-board.index'));

    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::post('/switch-branch', [AuthController::class, 'switchBranch'])->name('switch-branch');
    Route::post('/switch-locale', [AuthController::class, 'switchLocale'])->name('switch-locale');
    Route::post('/api/staff/push-subscribe', [PushAndPwaController::class, 'staffSubscribe'])->name('staff.push-subscribe');
    Route::get('/api/staff/realtime-feed', [PushAndPwaController::class, 'staffRealtimeFeed'])->name('staff.realtime-feed');
    Route::post('/api/staff/notifications/{notification}/acknowledge', [PushAndPwaController::class, 'acknowledgeNotification'])->name('staff.notifications.acknowledge');
    Route::post('/api/staff/notifications/mark-all-read', [PushAndPwaController::class, 'markAllNotificationsRead'])->name('staff.notifications.mark-all');

    // Housekeeping & Room Service (Accessible to Owner, Front Desk, Housekeeping)
    Route::middleware('role:owner,front_desk,housekeeping')->group(function () {
        Route::get('/housekeeping', [HousekeepingController::class, 'index'])->name('housekeeping.index');
        Route::post('/housekeeping/rooms/{room}/clean', [HousekeepingController::class, 'markRoomClean'])->name('housekeeping.clean');
        Route::post('/housekeeping/tickets', [HousekeepingController::class, 'storeTicket'])->name('housekeeping.tickets.store');
        Route::post('/housekeeping/tickets/{ticket}/assign', [HousekeepingController::class, 'assignTicket'])->name('housekeeping.tickets.assign');
        Route::post('/housekeeping/tickets/{ticket}/claim', [HousekeepingController::class, 'claimTicket'])->name('housekeeping.tickets.claim');
        Route::patch('/housekeeping/tickets/{ticket}', [HousekeepingController::class, 'updateTicket'])->name('housekeeping.tickets.update');
        Route::post('/housekeeping/lost-found', [HousekeepingController::class, 'storeLostFound'])->name('housekeeping.lost-found.store');
        Route::post('/housekeeping/lost-found/{lostFound}/return', [HousekeepingController::class, 'returnLostFound'])->name('housekeeping.lost-found.return');

        Route::get('/room-service', [ServiceRequestController::class, 'index'])->name('room-service.index');
        Route::post('/room-service/{serviceRequest}/assign', [ServiceRequestController::class, 'assign'])->name('room-service.assign');
        Route::post('/room-service/{serviceRequest}/claim', [ServiceRequestController::class, 'claim'])->name('room-service.claim');
        Route::patch('/room-service/{serviceRequest}', [ServiceRequestController::class, 'updateStatus'])->name('room-service.update');
        Route::get('/room-service/{serviceRequest}/kot', [ServiceRequestController::class, 'printKot'])->name('room-service.kot');
    });

    // Front Desk & Owner Operations
    Route::middleware('role:owner,front_desk')->group(function () {
        Route::get('/room-board', [RoomBoardController::class, 'index'])->name('room-board.index');
        Route::get('/api/guests/lookup', [RoomBoardController::class, 'lookupGuest'])->name('guests.lookup');
        Route::post('/bookings', [RoomBoardController::class, 'storeBooking'])->name('bookings.store');
        Route::post('/bookings/{booking}/check-in', [RoomBoardController::class, 'checkIn'])->name('bookings.checkin');
        Route::post('/bookings/{booking}/charges', [RoomBoardController::class, 'addCharge'])->name('bookings.charges.store');
        Route::post('/bookings/{booking}/payments', [RoomBoardController::class, 'addPayment'])->name('bookings.payments.store');
        Route::post('/bookings/{booking}/extend', [RoomBoardController::class, 'extendStay'])->name('bookings.extend');
        Route::post('/bookings/{booking}/swap-room', [RoomBoardController::class, 'swapRoom'])->name('bookings.swap');
        Route::post('/bookings/{booking}/discount', [RoomBoardController::class, 'requestDiscount'])->name('bookings.discount');
        Route::post('/bookings/{booking}/check-out', [RoomBoardController::class, 'checkOut'])->name('bookings.checkout');
        Route::post('/concierge/{conciergeRequest}/handle', [RoomBoardController::class, 'handleConciergeRequest'])->name('concierge.handle');

        Route::get('/bookings', [BookingController::class, 'index'])->name('bookings.index');
        Route::post('/bookings/group', [BookingController::class, 'storeGroup'])->name('bookings.group.store');
        Route::post('/bookings/{booking}/confirm-qr', [BookingController::class, 'confirmQrRequest'])->name('bookings.confirm-qr');
        Route::post('/bookings/{booking}/group-checkout', [BookingController::class, 'bulkCheckOutGroup'])->name('bookings.group.checkout');

        Route::get('/billing', [BillingController::class, 'index'])->name('billing.index');
        Route::get('/invoices/{invoice}', [BillingController::class, 'showInvoice'])->name('invoices.show');
        Route::get('/cash-drawer', [BillingController::class, 'cashDrawer'])->name('cash-drawer.index');
        Route::post('/cash-drawer/open', [BillingController::class, 'openShift'])->name('cash-drawer.open');
        Route::post('/cash-drawer/{shift}/close', [BillingController::class, 'closeShift'])->name('cash-drawer.close');
    });

    // Owner Only Modules (Settings, Reports, Rates, QR Studio, Approvals, Stock & Payroll)
    Route::middleware('role:owner')->group(function () {
        Route::get('/rates-inventory', [RateInventoryController::class, 'index'])->name('rates.index');
        Route::post('/rates-inventory/categories', [RateInventoryController::class, 'storeCategory'])->name('rates.categories.store');
        Route::post('/rates-inventory/rooms/bulk', [RateInventoryController::class, 'bulkCreateRooms'])->name('rates.rooms.bulk');
        Route::post('/rates-inventory/rates/bulk', [RateInventoryController::class, 'bulkUpdateRates'])->name('rates.bulk-update');
        Route::post('/rates-inventory/overrides', [RateInventoryController::class, 'storeOverride'])->name('rates.overrides.store');
        Route::post('/rates-inventory/rules', [RateInventoryController::class, 'storePricingRule'])->name('rates.rules.store');
        Route::post('/rates-inventory/categories/{category}/ical', [RateInventoryController::class, 'saveIcal'])->name('rates.ical.save');

        Route::get('/qr-studio', [QrStudioController::class, 'index'])->name('qr-studio.index');
        Route::post('/qr-studio/menu', [QrStudioController::class, 'storeMenuItem'])->name('qr-studio.menu.store');
        Route::post('/qr-studio/amenities', [QrStudioController::class, 'storeAmenity'])->name('qr-studio.amenities.store');
        Route::post('/qr-studio/portal-config', [QrStudioController::class, 'updatePortalConfig'])->name('qr-studio.portal.update');

        Route::get('/approvals', [BillingController::class, 'approvals'])->name('approvals.index');
        Route::post('/approvals/{approval}/review', [BillingController::class, 'reviewApproval'])->name('approvals.review');

        Route::get('/stock-hr', [StockHrController::class, 'index'])->name('stock-hr.index');
        Route::post('/stock-hr/stock', [StockHrController::class, 'storeStockItem'])->name('stock-hr.stock.store');
        Route::post('/stock-hr/stock/{stockItem}/movement', [StockHrController::class, 'recordStockMovement'])->name('stock-hr.stock.movement');
        Route::post('/stock-hr/staff', [StockHrController::class, 'storeStaff'])->name('stock-hr.staff.store');
        Route::post('/stock-hr/attendance', [StockHrController::class, 'markAttendance'])->name('stock-hr.attendance.mark');
        Route::post('/stock-hr/payroll/pay', [StockHrController::class, 'paySalary'])->name('stock-hr.payroll.pay');

        Route::get('/reports', [ReportsController::class, 'index'])->name('reports.index');
        Route::get('/reports/gstr1', [ReportsController::class, 'exportGstr1'])->name('reports.gstr1');
        Route::get('/reports/form-c', [ReportsController::class, 'exportFormC'])->name('reports.form-c');

        Route::get('/marketing', [MarketingController::class, 'index'])->name('marketing.index');
        Route::post('/marketing', [MarketingController::class, 'store'])->name('marketing.store');
        Route::post('/marketing/{campaign}/broadcast', [MarketingController::class, 'broadcast'])->name('marketing.broadcast');

        Route::get('/settings', [SettingsController::class, 'index'])->name('settings.index');
        Route::post('/settings/branch', [SettingsController::class, 'updateBranch'])->name('settings.branch.update');
        Route::post('/settings/branches', [SettingsController::class, 'storeBranch'])->name('settings.branches.store');
        Route::post('/settings/plan', [SettingsController::class, 'updatePlan'])->name('settings.plan.update');
        Route::post('/settings/sounds', [SettingsController::class, 'updateSounds'])->name('settings.sounds.update');
        Route::post('/settings/sounds/upload', [SettingsController::class, 'uploadSound'])->name('settings.sounds.upload');
    });
});
