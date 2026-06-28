import React, { useState, useEffect, useMemo } from 'react';
import { Banknote, Edit2, Plus, Trash2, X, AlertTriangle, Users, ShieldOff } from 'lucide-react';
import apiClient from '../services/apiClient';

// Permission matrix
// SA, PA, HR → full CRUD
// CEO        → view only
// Others     → no access (tab hidden by App.jsx)
const CAN_WRITE = ['SA', 'PA', 'HR'];
const CAN_VIEW  = ['SA', 'PA', 'HR', 'CEO'];
const hasWrite = (rc) => CAN_WRITE.includes(rc);
const canView  = (rc) => CAN_VIEW.includes(rc);

export default function PayrollManagement({ onBack, isDark, user }) {
  const roleCode = user?.roleCode || '';
  const canW = hasWrite(roleCode);
  const isEmp = roleCode === 'EMP';

  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // EMP sees only their own record
  const visibleRows = useMemo(() => {
    const base = Array.isArray(rows) ? rows : [];
    if (isEmp) return base.filter((r) => String(r.employee_id) === String(user?.id));
    return base;
  }, [rows, isEmp, user]);

  useEffect(() => { fetchPayrolls(); }, []);

  const fetchPayrolls = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/api/payroll');
      const data = response.data;
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch payroll records');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!canW) return;
    if (!window.confirm('Delete this payroll record?')) return;
    setIsLoading(true);
    setError(null);
    try {
      await apiClient.delete(`/api/payroll/${id}`);
      setRows((prev) => prev.filter((item) => item.payroll_id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete payroll record');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item) => {
    if (!canW) return;
    setError(null);
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleAdd = () => {
    if (!canW) return;
    setError(null);
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canW) return;
    setError(null);
    setIsLoading(true);
    try {
      const formData = new FormData(e.target);
      const empId = parseInt(formData.get('employee_id') || '1', 10);
      const month = formData.get('month');
      // Send raw numbers — backend formats output with ₹ symbol
      const basic      = parseFloat(formData.get('basic_salary') || '0');
      const bonus      = parseFloat(formData.get('bonus') || '0');
      const deductions = parseFloat(formData.get('deductions') || '0');
      const net        = basic + bonus - deductions;

      const payload = {
        employee_id:  empId,
        month,
        basic_salary: basic,
        bonus,
        deductions,
        net_salary:   net,
        net_pay:      net,
      };

      const url = editingItem
        ? `/api/payroll/${editingItem.payroll_id}`
        : '/api/payroll';

      if (editingItem) {
        await apiClient.put(url, payload);
      } else {
        await apiClient.post(url, payload);
      }

      await fetchPayrolls();
      setIsModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to save payroll record');
    } finally {
      setIsLoading(false);
    }
  };

  // Strip formatted strings like "₹72,000" or "+₹2,500" back to numeric string for edit defaults
  const stripCurrency = (val) => String(val || '').replace(/[₹+\-,]/g, '').trim();

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm dark:bg-[#1E293B] dark:border-slate-800 text-slate-900 dark:text-white overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {onBack && (
                <button onClick={onBack} className="mb-3 text-sm font-medium text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-900 dark:hover:text-white">
                  ← Back to Modules
                </button>
              )}
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600 dark:text-blue-400">Workforce Management</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Payroll Management</h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400 sm:text-base">
                {canW ? 'Process monthly payroll, review bonuses, and track net payouts.' : 'View payroll records. Only HR can process or modify payroll.'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {canW && (
                <button onClick={handleAdd}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 text-sm font-semibold shadow-sm transition-colors">
                  <Plus className="h-4 w-4" />
                  Run Payroll
                </button>
              )}
            </div>
          </div>

          {!canW && (
            <div className="mt-4 flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40 rounded-xl px-4 py-3">
              <ShieldOff className="h-4 w-4 shrink-0" />
              <span>You have view-only access. Contact HR to process or modify payroll records.</span>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#1E293B]">
          {error && (
            <div className="m-6 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-4 text-sm font-medium flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">ID</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Employee</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Month</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Basic</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Bonus</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Deductions</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Net Pay</th>
                  {canW && <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white">
                {isLoading ? (
                  <tr><td colSpan={canW ? 8 : 7} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">Loading payroll records...</td></tr>
                ) : visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={canW ? 8 : 7} className="px-6 py-16 text-center">
                      <div className="mx-auto max-w-sm flex flex-col items-center">
                        <div className="rounded-full bg-slate-100 dark:bg-slate-800 p-3 mb-3"><Users className="h-6 w-6 text-slate-400" /></div>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{canW ? "No payroll records. Click 'Run Payroll' to get started." : 'No payroll records found.'}</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => {
                    const rId = row.payroll_id;
                    return (
                      <tr key={rId} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-6 py-4 font-mono text-xs text-slate-500 dark:text-slate-400">#{rId}</td>
                        <td className="px-6 py-4 font-semibold">
                          {row.employee_name || `Employee #${row.employee_id}`}
                          <div className="text-xs font-normal text-slate-500 dark:text-slate-400">ID #{row.employee_id}</div>
                        </td>
                        <td className="px-6 py-4 text-slate-600 dark:text-slate-300">{row.month}</td>
                        <td className="px-6 py-4 text-slate-900 dark:text-white">{row.basic_salary}</td>
                        <td className="px-6 py-4 text-emerald-600 dark:text-emerald-400">{row.bonus}</td>
                        <td className="px-6 py-4 text-rose-600 dark:text-rose-400">{row.deductions}</td>
                        <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{row.net_pay || row.net_salary}</td>
                        {canW && (
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button onClick={() => handleEdit(row)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors" title="Edit">
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button onClick={() => handleDelete(rId)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors" title="Delete">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && canW && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{editingItem ? 'Edit Payroll Run' : 'Process Payroll'}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Enter raw amounts in ₹. Net pay is calculated automatically.</p>
              </div>
              <button onClick={() => { setError(null); setIsModalOpen(false); }}
                className="rounded-full p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mx-6 mt-4 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-3 text-sm font-medium flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Employee ID *</label>
                <input type="number" required name="employee_id"
                  defaultValue={editingItem ? editingItem.employee_id : ''}
                  placeholder="e.g. 5"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Month *</label>
                <select required name="month" defaultValue={editingItem ? editingItem.month : ''}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400">
                  <option value="" disabled>Select Month</option>
                  {['January','February','March','April','May','June','July','August','September','October','November','December'].map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Basic Salary (₹) *</label>
                <input type="number" required name="basic_salary" min="0" step="0.01"
                  defaultValue={editingItem ? stripCurrency(editingItem.basic_salary) : ''}
                  placeholder="95000"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Bonus (₹)</label>
                <input type="number" name="bonus" min="0" step="0.01"
                  defaultValue={editingItem ? stripCurrency(editingItem.bonus) : '0'}
                  placeholder="5000"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Deductions (₹)</label>
                <input type="number" name="deductions" min="0" step="0.01"
                  defaultValue={editingItem ? stripCurrency(editingItem.deductions) : '0'}
                  placeholder="8000"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setError(null); setIsModalOpen(false); }}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={isLoading}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2.5 text-sm font-semibold shadow-sm transition-colors">
                  {isLoading ? 'Processing...' : (editingItem ? 'Save Changes' : 'Process Payout')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
