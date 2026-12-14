<?php

namespace App\Http\Controllers;

use App\Models\SalaryPayment;
use App\Models\StaffAttendance;
use App\Models\StockItem;
use App\Models\StockMovement;
use App\Models\User;
use App\Support\TenantContext;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class StockHrController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $branchIds = TenantContext::branchIdsScope($request);
        $today = Carbon::today()->toDateString();
        $monthYear = Carbon::today()->format('Y-m');

        $stockItems = StockItem::with(['movements' => fn ($q) => $q->latest('id')->limit(5)])
            ->where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->get();

        $staff = User::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->where('role', '!=', 'owner')
            ->get();

        $attendances = StaffAttendance::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->whereDate('date', $today)
            ->get()
            ->keyBy('user_id');

        $monthAttendances = StaffAttendance::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->where('date', 'like', "{$monthYear}%")
            ->get();

        $salaryPayments = SalaryPayment::where('organization_id', $user->organization_id)
            ->whereIn('branch_id', $branchIds)
            ->where('month_year', $monthYear)
            ->get()
            ->keyBy('user_id');

        $payroll = $staff->map(function (User $member) use ($monthAttendances, $salaryPayments) {
            $records = $monthAttendances->where('user_id', $member->id);
            $present = $records->where('status', 'present')->count();
            $half = $records->where('status', 'half_day')->count();
            $absent = $records->where('status', 'absent')->count();
            $dailyRate = $member->monthly_salary / 30;
            $payable = round(($present + ($half * 0.5)) * $dailyRate, 2);
            if ($records->count() === 0) {
                $payable = $member->monthly_salary;
            }
            $paidRecord = $salaryPayments->get($member->id);

            return [
                'user' => $member,
                'present_days' => $present,
                'half_days' => $half,
                'absent_days' => $absent,
                'payable_amount' => $paidRecord ? $paidRecord->payable_amount : $payable,
                'status' => $paidRecord ? $paidRecord->status : 'pending',
                'salary_payment_id' => $paidRecord?->id,
            ];
        });

        return Inertia::render('StockHr/Index', [
            'stockItems' => $stockItems,
            'staff' => $staff,
            'todayAttendances' => $attendances,
            'payroll' => $payroll,
            'today' => $today,
            'monthYear' => $monthYear,
        ]);
    }

    public function storeStockItem(Request $request)
    {
        $user = $request->user();
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'unit' => ['required', 'string', 'max:20'],
            'current_qty' => ['required', 'integer', 'min:0'],
            'low_stock_threshold' => ['required', 'integer', 'min:1'],
        ]);

        StockItem::create([
            ...$data,
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
        ]);

        return back()->with('success', 'Stock item added.');
    }

    public function recordStockMovement(Request $request, StockItem $stockItem)
    {
        $user = $request->user();
        abort_unless($stockItem->organization_id === $user->organization_id, 403);

        $data = $request->validate([
            'type' => ['required', 'in:in,used'],
            'quantity' => ['required', 'integer', 'min:1'],
            'notes' => ['nullable', 'string', 'max:200'],
        ]);

        StockMovement::create([
            'organization_id' => $user->organization_id,
            'branch_id' => $stockItem->branch_id,
            'stock_item_id' => $stockItem->id,
            'type' => $data['type'],
            'quantity' => $data['quantity'],
            'notes' => $data['notes'] ?? null,
            'recorded_by' => $user->id,
            'recorded_at' => now(),
        ]);

        if ($data['type'] === 'in') {
            $stockItem->increment('current_qty', $data['quantity']);
        } else {
            $stockItem->update(['current_qty' => max(0, $stockItem->current_qty - $data['quantity'])]);
        }

        return back()->with('success', 'Stock updated.');
    }

    public function storeStaff(Request $request)
    {
        $user = $request->user();
        if ($err = \App\Services\PlanEnforcementService::checkQuota($user->organization_id, 'staff', 1)) {
            return back()->with('error', $err);
        }
        $branch = TenantContext::activeBranch($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'mobile' => ['required', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'unique:users,email'],
            'password' => ['nullable', 'string', 'min:6'],
            'role' => ['required', 'in:front_desk,housekeeping,staff'],
            'monthly_salary' => ['required', 'numeric', 'min:0'],
            'shift' => ['required', 'in:morning,evening,night'],
            'assigned_floor' => ['nullable', 'integer', 'min:0'],
            'can_apply_discount' => ['boolean'],
        ]);

        User::create([
            'organization_id' => $user->organization_id,
            'branch_id' => $branch->id,
            'name' => $data['name'],
            'mobile' => $data['mobile'],
            'email' => $data['email'] ?? null,
            'password' => ! empty($data['password']) ? Hash::make($data['password']) : null,
            'role' => $data['role'],
            'monthly_salary' => $data['monthly_salary'],
            'shift' => $data['shift'],
            'assigned_floor' => $data['assigned_floor'] ?? null,
            'can_apply_discount' => $data['can_apply_discount'] ?? false,
            'is_login_enabled' => $data['role'] !== 'staff' && ! empty($data['email']),
        ]);

        return back()->with('success', 'Staff member added.');
    }

    public function markAttendance(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'date' => ['required', 'date'],
            'status' => ['required', 'in:present,half_day,absent,leave'],
            'shift' => ['required', 'in:morning,evening,night'],
            'assigned_floor' => ['nullable', 'integer', 'min:0'],
        ]);

        $staff = User::where('organization_id', $user->organization_id)->findOrFail($data['user_id']);

        StaffAttendance::updateOrCreate(
            ['user_id' => $staff->id, 'date' => $data['date']],
            [
                'organization_id' => $user->organization_id,
                'branch_id' => $staff->branch_id,
                'status' => $data['status'],
                'shift' => $data['shift'],
                'assigned_floor' => $data['assigned_floor'] ?? $staff->assigned_floor,
            ]
        );

        return back()->with('success', 'Attendance saved.');
    }

    public function paySalary(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'month_year' => ['required', 'string', 'size:7'],
            'present_days' => ['required', 'integer'],
            'half_days' => ['required', 'integer'],
            'absent_days' => ['required', 'integer'],
            'payable_amount' => ['required', 'numeric', 'min:0'],
        ]);

        $staff = User::where('organization_id', $user->organization_id)->findOrFail($data['user_id']);

        SalaryPayment::updateOrCreate(
            ['user_id' => $staff->id, 'month_year' => $data['month_year']],
            [
                'organization_id' => $user->organization_id,
                'branch_id' => $staff->branch_id,
                'present_days' => $data['present_days'],
                'half_days' => $data['half_days'],
                'absent_days' => $data['absent_days'],
                'base_salary' => $staff->monthly_salary,
                'payable_amount' => $data['payable_amount'],
                'status' => 'paid',
                'paid_at' => now(),
            ]
        );

        return back()->with('success', "Salary marked paid for {$staff->name}.");
    }

    public function clockOut(Request $request)
    {
        $user = $request->user();
        $openSr = \App\Models\ServiceRequest::where('assigned_to', $user->id)
            ->whereNotIn('status', ['done'])
            ->get();
        $openMt = \App\Models\MaintenanceTicket::where('assigned_to', $user->id)
            ->whereNotIn('status', ['fixed'])
            ->get();

        $totalOpen = $openSr->count() + $openMt->count();
        if ($totalOpen > 0 && ! $request->boolean('force_handover')) {
            return back()->with('error', "You still have {$totalOpen} open task(s). Please complete them or confirm handover to Front Desk.");
        }

        if ($totalOpen > 0 && $request->boolean('force_handover')) {
            foreach ($openSr as $sr) {
                $sr->update([
                    'assigned_to' => null,
                    'assigned_by_user_id' => null,
                    'assigned_at' => null,
                    'started_at' => null,
                    'status' => 'new',
                    'escalation_level' => 0,
                    'pass_reason' => 'Shift ended handover',
                ]);
            }
            foreach ($openMt as $mt) {
                $mt->update([
                    'assigned_to' => null,
                    'assigned_by_user_id' => null,
                    'assigned_at' => null,
                    'started_at' => null,
                    'status' => 'open',
                    'escalation_level' => 0,
                    'pass_reason' => 'Shift ended handover',
                ]);
            }
            \App\Models\StaffNotification::emit([
                'organization_id' => $user->organization_id,
                'branch_id' => $user->branch_id,
                'target_roles' => ['front_desk', 'owner'],
                'event_type' => 'CONCIERGE_APPROVAL',
                'title' => "Shift Handover · {$user->name}",
                'message' => "{$totalOpen} open task(s) handed over to Front Desk at shift end.",
                'entity_type' => 'staff',
                'entity_id' => $user->id,
                'redirect_url' => '/room-service',
            ]);
        }

        return back()->with('success', 'Shift ended cleanly.');
    }
}
