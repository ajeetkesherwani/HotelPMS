import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { StatusBadge } from '@/Components/StatusBadge';
import { useTranslation } from '@/i18n/translations';
import { AlertTriangle, Printer } from 'lucide-react';

export default function StockHrIndex({ stockItems, staff, todayAttendances, payroll, today, monthYear }: any) {
    const { t } = useTranslation();
    const [tab, setTab] = useState<'stock' | 'attendance' | 'payroll'>('stock');
    const [slipItem, setSlipItem] = useState<any>(null);

    const stockForm = useForm({ name: '', unit: 'pcs', current_qty: 50, low_stock_threshold: 20 });
    const staffForm = useForm({ name: '', mobile: '', email: '', password: '', role: 'staff', monthly_salary: 15000, shift: 'morning', can_apply_discount: false });

    return (
        <AppLayout title={t('stock_hr')}>
            <Head title={t('stock_hr')} />

            <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded w-fit mb-4 no-print">
                <button onClick={() => setTab('stock')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'stock' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                    Daily Consumables Stock ({stockItems.length})
                </button>
                <button onClick={() => setTab('attendance')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'attendance' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                    Staff & Attendance ({staff.length})
                </button>
                <button onClick={() => setTab('payroll')} className={`px-3 py-1 text-xs font-semibold rounded ${tab === 'payroll' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                    Monthly Payroll ({monthYear})
                </button>
            </div>

            {tab === 'stock' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                    <form onSubmit={(e) => { e.preventDefault(); stockForm.post('/stock-hr/stock', { onSuccess: () => stockForm.reset('name') }); }} className="bg-white border border-slate-200 rounded p-4 space-y-3 h-fit">
                        <div className="font-bold text-slate-900">Add Consumable Item</div>
                        <input placeholder="Item Name (e.g. Soap, Tea Kit)" value={stockForm.data.name} onChange={(e) => stockForm.setData('name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <div className="grid grid-cols-3 gap-2">
                            <input placeholder="Unit" value={stockForm.data.unit} onChange={(e) => stockForm.setData('unit', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                            <input type="number" placeholder="Qty" value={stockForm.data.current_qty} onChange={(e) => stockForm.setData('current_qty', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                            <input type="number" placeholder="Alert <=" value={stockForm.data.low_stock_threshold} onChange={(e) => stockForm.setData('low_stock_threshold', Number(e.target.value))} className="px-2.5 py-1.5 border rounded" required />
                        </div>
                        <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">Add Stock Item</button>
                    </form>

                    <div className="lg:col-span-2 bg-white border border-slate-200 rounded overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                                <tr>
                                    <th className="px-4 py-2.5">Item</th>
                                    <th className="px-4 py-2.5">In Stock</th>
                                    <th className="px-4 py-2.5 text-right">Quick Log (Came In / Used)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {stockItems.map((item: any) => {
                                    const isLow = item.current_qty <= item.low_stock_threshold;
                                    return (
                                        <tr key={item.id} className={isLow ? 'bg-rose-50/60' : ''}>
                                            <td className="px-4 py-2.5">
                                                <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                                                    {item.name}
                                                    {isLow && (
                                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-rose-600 text-white text-[10px] font-bold rounded">
                                                            <AlertTriangle className="w-3 h-3" /> LOW STOCK
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-slate-500">Alert threshold: {item.low_stock_threshold} {item.unit}</div>
                                            </td>
                                            <td className="px-4 py-2.5 font-mono font-bold text-sm">{item.current_qty} {item.unit}</td>
                                            <td className="px-4 py-2.5 text-right space-x-1.5">
                                                <button onClick={() => router.post(`/stock-hr/stock/${item.id}/movement`, { type: 'in', quantity: 10 })} className="px-2.5 py-1 bg-emerald-600 text-white font-semibold rounded">
                                                    +10 Came In
                                                </button>
                                                <button onClick={() => router.post(`/stock-hr/stock/${item.id}/movement`, { type: 'used', quantity: 5 })} className="px-2.5 py-1 bg-slate-800 text-white font-semibold rounded">
                                                    -5 Used
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'attendance' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                    <form onSubmit={(e) => { e.preventDefault(); staffForm.post('/stock-hr/staff', { onSuccess: () => staffForm.reset('name', 'mobile', 'email', 'password') }); }} className="bg-white border border-slate-200 rounded p-4 space-y-2.5 h-fit">
                        <div className="font-bold text-slate-900">Add Staff (Login or Non-Login)</div>
                        <input placeholder="Full Name *" value={staffForm.data.name} onChange={(e) => staffForm.setData('name', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <input placeholder="Mobile *" value={staffForm.data.mobile} onChange={(e) => staffForm.setData('mobile', e.target.value)} className="w-full px-2.5 py-1.5 border rounded" required />
                        <div className="grid grid-cols-2 gap-2">
                            <select value={staffForm.data.role} onChange={(e) => staffForm.setData('role', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                <option value="staff">Non-Login Staff (Cook/Cleaner)</option>
                                <option value="front_desk">Front Desk (Login)</option>
                                <option value="housekeeping">Housekeeping (Login)</option>
                            </select>
                            <select value={staffForm.data.shift} onChange={(e) => staffForm.setData('shift', e.target.value)} className="px-2.5 py-1.5 border rounded">
                                <option value="morning">Morning Shift</option>
                                <option value="evening">Evening Shift</option>
                                <option value="night">Night Shift</option>
                            </select>
                        </div>
                        <input type="number" placeholder="Monthly Salary ₹" value={staffForm.data.monthly_salary} onChange={(e) => staffForm.setData('monthly_salary', Number(e.target.value))} className="w-full px-2.5 py-1.5 border rounded" required />
                        {staffForm.data.role !== 'staff' && (
                            <div className="grid grid-cols-2 gap-2">
                                <input type="email" placeholder="Login Email" value={staffForm.data.email} onChange={(e) => staffForm.setData('email', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                                <input type="password" placeholder="Password" value={staffForm.data.password} onChange={(e) => staffForm.setData('password', e.target.value)} className="px-2.5 py-1.5 border rounded" required />
                            </div>
                        )}
                        <button type="submit" className="w-full py-2 bg-slate-900 text-white font-semibold rounded">Add Staff Member</button>
                    </form>

                    <div className="lg:col-span-2 bg-white border border-slate-200 rounded overflow-x-auto">
                        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                            Daily Attendance & Shift Roster — {today}
                        </div>
                        <table className="w-full text-left">
                            <thead className="border-b border-slate-200 uppercase text-[11px] text-slate-500">
                                <tr>
                                    <th className="px-4 py-2">Staff</th>
                                    <th className="px-4 py-2">Shift</th>
                                    <th className="px-4 py-2">Today Status</th>
                                    <th className="px-4 py-2 text-right">Mark</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {staff.map((s: any) => {
                                    const att = todayAttendances[s.id];
                                    return (
                                        <tr key={s.id}>
                                            <td className="px-4 py-2.5">
                                                <div className="font-semibold text-slate-900">{s.name}</div>
                                                <div className="text-slate-500 uppercase text-[10px]">{s.role.replace('_', ' ')} · ₹{s.monthly_salary}/mo</div>
                                            </td>
                                            <td className="px-4 py-2.5 capitalize">{att?.shift ?? s.shift}</td>
                                            <td className="px-4 py-2.5">{att ? <StatusBadge status={att.status} /> : <span className="text-slate-400">Not marked</span>}</td>
                                            <td className="px-4 py-2.5 text-right space-x-1">
                                                {['present', 'half_day', 'absent', 'leave'].map((st) => (
                                                    <button
                                                        key={st}
                                                        onClick={() => router.post('/stock-hr/attendance', { user_id: s.id, date: today, status: st, shift: s.shift })}
                                                        className={`px-2 py-1 rounded border text-[11px] font-semibold capitalize ${
                                                            att?.status === st ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300'
                                                        }`}
                                                    >
                                                        {st.replace('_', ' ')}
                                                    </button>
                                                ))}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'payroll' && (
                <div className="space-y-4">
                    <div className="bg-white border border-slate-200 rounded overflow-x-auto no-print">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[11px] text-slate-600">
                                <tr>
                                    <th className="px-4 py-2.5">Employee</th>
                                    <th className="px-4 py-2.5">P / H / A</th>
                                    <th className="px-4 py-2.5">Base Salary</th>
                                    <th className="px-4 py-2.5">Payable</th>
                                    <th className="px-4 py-2.5">Status</th>
                                    <th className="px-4 py-2.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {payroll.map((p: any) => (
                                    <tr key={p.user.id}>
                                        <td className="px-4 py-2.5 font-semibold">{p.user.name}</td>
                                        <td className="px-4 py-2.5 font-mono">{p.present_days} / {p.half_days} / {p.absent_days}</td>
                                        <td className="px-4 py-2.5 font-mono">₹{p.user.monthly_salary}</td>
                                        <td className="px-4 py-2.5 font-mono font-bold">₹{p.payable_amount}</td>
                                        <td className="px-4 py-2.5"><StatusBadge status={p.status} /></td>
                                        <td className="px-4 py-2.5 text-right space-x-2">
                                            {p.status !== 'paid' && (
                                                <button
                                                    onClick={() => router.post('/stock-hr/payroll/pay', {
                                                        user_id: p.user.id,
                                                        month_year: monthYear,
                                                        present_days: p.present_days,
                                                        half_days: p.half_days,
                                                        absent_days: p.absent_days,
                                                        payable_amount: p.payable_amount,
                                                    })}
                                                    className="px-2.5 py-1 bg-emerald-600 text-white rounded font-semibold"
                                                >
                                                    Mark Paid
                                                </button>
                                            )}
                                            <button onClick={() => setSlipItem(p)} className="px-2.5 py-1 border border-slate-300 rounded font-semibold">
                                                Salary Slip
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {slipItem && (
                        <div className="bg-white border border-slate-300 rounded p-6 max-w-md text-xs space-y-3">
                            <div className="flex justify-between items-center border-b pb-2">
                                <div>
                                    <div className="font-bold text-sm">SALARY SLIP — {monthYear}</div>
                                    <div className="text-slate-500">{slipItem.user.name} ({slipItem.user.role})</div>
                                </div>
                                <button onClick={() => window.print()} className="px-2.5 py-1 bg-slate-900 text-white rounded flex items-center gap-1 no-print">
                                    <Printer className="w-3.5 h-3.5" /> Print
                                </button>
                            </div>
                            <div className="flex justify-between"><span>Base Monthly Salary</span><span className="font-mono">₹{slipItem.user.monthly_salary}</span></div>
                            <div className="flex justify-between"><span>Present / Half / Absent</span><span className="font-mono">{slipItem.present_days} / {slipItem.half_days} / {slipItem.absent_days}</span></div>
                            <div className="flex justify-between font-bold text-sm border-t pt-2"><span>Net Payable</span><span className="font-mono">₹{slipItem.payable_amount}</span></div>
                        </div>
                    )}
                </div>
            )}
        </AppLayout>
    );
}
