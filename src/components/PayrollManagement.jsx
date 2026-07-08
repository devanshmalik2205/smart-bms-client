import { useState, useEffect, useMemo } from 'react';
import { Banknote, Edit2, Plus, Trash2, X, AlertTriangle, Users, ShieldOff, TrendingUp, Search, Filter } from 'lucide-react';
import apiClient from '../services/apiClient';
import { hasWorkforceAccess } from '../config/workforceConfig';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function PayrollManagement({ isDark, user, permissions }) {
  const roleCode = user?.roleCode || '';
  const canW = hasWorkforceAccess(permissions, roleCode, 'Payroll Management', 'write');
  const isEmp = roleCode === 'EMP';

  const [rows, setRows] = useState([]);
  const [employeesList, setEmployeesList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Filters
  const [searchFilter, setSearchFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [departmentsList, setDepartmentsList] = useState([]);

  // EMP sees only their own record, with filters applied
  const visibleRows = useMemo(() => {
    const base = Array.isArray(rows) ? rows : [];
    let filtered = isEmp ? base.filter((r) => String(r.employee_id) === String(user?.id)) : base;
    if (searchFilter.trim()) {
      const q = searchFilter.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          (r.employee_name || r.name || `${r.first_name || ''} ${r.last_name || ''}`).toLowerCase().includes(q) ||
          String(r.employee_id || '').includes(q) ||
          String(r.month || '').toLowerCase().includes(q)
      );
    }
    if (monthFilter !== 'all') {
      const target = String(monthFilter).trim().toLowerCase().slice(0, 3);
      filtered = filtered.filter((r) => String(r.month || '').trim().toLowerCase().startsWith(target));
    }
    if (departmentFilter !== 'all') {
      filtered = filtered.filter((r) => {
        const emp = employeesList.find((e) => String(e.employee_id) === String(r.employee_id));
        const deptId = String(r.department_id || emp?.department_id || '');
        const deptName = String(r.department_name || emp?.department_name || '').toLowerCase();
        const filterVal = String(departmentFilter).toLowerCase();
        return deptId === String(departmentFilter) || deptName === filterVal;
      });
    }
    return filtered;
  }, [rows, isEmp, user, searchFilter, monthFilter, departmentFilter, employeesList]);

  const availableDepartments = useMemo(() => {
    if (departmentsList.length > 0) return departmentsList;
    const map = new Map();
    employeesList.forEach((e) => {
      if (e.department_id && e.department_name) {
        map.set(String(e.department_id), { department_id: e.department_id, department_name: e.department_name });
      } else if (e.department_name) {
        map.set(e.department_name, { department_id: e.department_name, department_name: e.department_name });
      }
    });
    return Array.from(map.values());
  }, [departmentsList, employeesList]);

  // Strip formatted strings like "₹72,000" or "+₹2,500" back to numeric string for calculations
  const stripCurrency = (val) => String(val || '').replace(/[₹+,]/g, '').trim();

  // Financial KPI Stats
  const kpiStats = useMemo(() => {
    const list = Array.isArray(visibleRows) ? visibleRows : [];
    const totalCount = list.length;
    let totalOutflow = 0;
    list.forEach(r => {
      const num = Number(stripCurrency(r.net_pay || r.net_salary || 0));
      if (!isNaN(num)) totalOutflow += num;
    });
    const avgPay = totalCount > 0 ? Math.round(totalOutflow / totalCount) : 0;
    return { totalCount, totalOutflow, avgPay };
  }, [visibleRows]);

  const fetchEmployeesList = async () => {
    try {
      const res = await apiClient.get('/api/employees');
      setEmployeesList(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Failed to fetch employees list:", e);
    }
  };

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

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchPayrolls();
    if (!isEmp) {
      fetchEmployeesList();
      apiClient.get('/api/employees/departments').catch(() => apiClient.get('/api/departments'))
        .then(res => {
          if (Array.isArray(res?.data)) setDepartmentsList(res.data);
          else if (Array.isArray(res?.data?.data)) setDepartmentsList(res.data.data);
        }).catch(() => {});
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */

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
      const empId = parseInt(formData.get('employee_id'), 10);
      if (!empId || isNaN(empId)) {
        setError("Please select a valid Employee.");
        setIsLoading(false);
        return;
      }
      const month = formData.get('month');
      // Send raw numbers — backend formats output with ₹ symbol
      const basic = parseFloat(formData.get('basic_salary') || '0');
      const bonus = parseFloat(formData.get('bonus') || '0');
      const deductions = parseFloat(formData.get('deductions') || '0');
      if (basic < 0 || bonus < 0 || deductions < 0) {
        setError("Salary components cannot be negative.");
        setIsLoading(false);
        return;
      }
      const net = basic + bonus - deductions;
      if (net < 0) {
        setError("Total deductions cannot exceed total earnings (Basic + Bonus).");
        setIsLoading(false);
        return;
      }

      const payload = {
        employee_id: empId,
        month,
        basic_salary: basic,
        bonus,
        deductions,
        net_salary: net,
        net_pay: net,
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

  // Glassmorphism shared classes
  const glassCard = isDark
    ? 'bg-slate-900/60 border-slate-800 shadow-xl'
    : 'bg-white/70 border-slate-200/80 shadow-sm';

  const glassInput = isDark
    ? 'bg-slate-800/60 border-slate-600/50 text-white placeholder-slate-500 focus:border-rose-400 focus:ring-1 focus:ring-rose-400/20'
    : 'bg-white/70 border-slate-200/80 text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/20';

  return (
    <div className="space-y-6">
      {/* ── Bento KPI Dashboard — Glassmorphism ───────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Outflow Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'Total YTD Net' : 'Est. Outflow'}
            </span>
            <div className={`p-2 rounded-xl ${isDark ? 'bg-rose-500/10 text-rose-400' : 'bg-rose-50 text-rose-600'}`}><Banknote className="h-4 w-4" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>₹{kpiStats.totalOutflow.toLocaleString('en-IN')}</span>
            <span className={`text-xs font-medium ${isDark ? 'text-rose-400' : 'text-rose-600'}`}>
              {isEmp ? 'Cumulative earnings' : 'Total net'}
            </span>
          </div>
        </div>

        {/* Disbursed Records Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'Slips Received' : 'Processed slips'}
            </span>
            <div className={`p-2 rounded-xl ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}><TrendingUp className="h-4 w-4" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.totalCount}</span>
            <span className={`text-xs font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
              {isEmp ? 'Months recorded' : 'Staff members'}
            </span>
          </div>
        </div>

        {/* Average Pay Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'Your Avg Net' : 'Average Net'}
            </span>
            <div className={`p-2 rounded-xl ${isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'}`}><Users className="h-4 w-4" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>₹{kpiStats.avgPay.toLocaleString('en-IN')}</span>
            <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'Monthly average' : 'Per employee'}
            </span>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`} style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}>
        <div className="px-6 pt-5 pb-4 sm:px-8 relative z-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className={`p-2.5 rounded-xl shrink-0 transition-transform duration-300 hover:scale-110 ${isDark
                ? 'bg-gradient-to-br from-rose-500/20 to-pink-500/10 border border-rose-500/20 shadow-lg shadow-rose-500/10'
                : 'bg-gradient-to-br from-rose-100/80 to-pink-100/50 border border-rose-200/50 shadow-lg shadow-rose-200/30'
                }`}>
                <Banknote className="h-5 w-5 text-rose-500" />
              </div>
              <div>
                <h1 className={`text-xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{isEmp ? 'My Payslips' : 'Payroll Management'}</h1>
                <p className={`mt-0.5 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {isEmp ? 'View your monthly payslips, bonuses, and net payouts.' : canW ? 'Process monthly payroll, review bonuses, and track net payouts.' : 'View payroll records. Only HR can process or modify.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0 flex-wrap w-full sm:w-auto justify-end">
              {/* Search filter */}
              {!isEmp && (
                <div className="relative w-full sm:w-auto">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search employee…"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className={`pl-9 pr-4 py-2 rounded-xl border text-sm outline-none transition-all w-full sm:w-44 backdrop-blur-sm ${glassInput}`}
                  />
                </div>
              )}
              {/* Month filter */}
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <select
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value)}
                  className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none ${glassInput}`}
                >
                  <option value="all">All Months</option>
                  {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>
              </div>
              {/* Department filter */}
              {!isEmp && (
                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                  <select
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none ${glassInput}`}
                  >
                    <option value="all">All Departments</option>
                    {availableDepartments.map((d) => (
                      <option key={d.department_id || d.department_name} value={d.department_id || d.department_name}>
                        {d.department_name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                  </div>
                </div>
              )}
              {canW && (
                <button onClick={handleAdd}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white px-4 py-2 text-sm font-semibold shadow-lg shadow-rose-500/25 transition-all hover:shadow-rose-500/40 hover:scale-[1.02] active:scale-95 shrink-0">
                  <Plus className="h-4 w-4" />
                  Run Payroll
                </button>
              )}
            </div>
          </div>

          {!canW && (
            <div className={`mt-4 flex items-center gap-2 text-sm rounded-xl px-4 py-2.5 backdrop-blur-sm ${isDark
              ? 'text-amber-400 bg-amber-900/15 border border-amber-700/30'
              : 'text-amber-600 bg-amber-50/80 border border-amber-200/60'
              }`}>
              <ShieldOff className="h-4 w-4 shrink-0" />
              <span>View-only access. Contact HR to process or modify payroll records.</span>
            </div>
          )}
        </div>

        <div className="relative z-10">
          {error && (
            <div className={`m-6 rounded-xl p-4 text-sm font-medium flex items-center gap-3 backdrop-blur-sm ${isDark
              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
              }`}>
              <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y text-left text-sm">
              <thead className={`border-b text-xs font-semibold uppercase tracking-wide ${isDark
                  ? 'bg-slate-800/30 border-slate-700/40 text-slate-400'
                  : 'bg-slate-50/50 border-slate-200/60 text-slate-500'
                }`} style={{ backdropFilter: 'blur(10px)' }}>
                <tr>
                  <th className="px-6 py-3.5">Employee</th>
                  <th className="px-6 py-3.5">Month</th>
                  <th className="px-6 py-3.5">Basic</th>
                  <th className="px-6 py-3.5">Bonus</th>
                  <th className="px-6 py-3.5">Deductions</th>
                  <th className="px-6 py-3.5">Net Pay</th>
                  {canW && <th className="px-6 py-3.5">Actions</th>}
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-700/30 text-slate-100' : 'divide-slate-100/60 text-slate-900'
                }`}>
                {isLoading ? (
                  <tr><td colSpan={canW ? 7 : 6} className={`px-6 py-12 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading payroll records...</td></tr>
                ) : visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={canW ? 7 : 6} className="px-6 py-16 text-center">
                      <div className="mx-auto max-w-sm flex flex-col items-center">
                        <div className={`rounded-full p-3 mb-3 ${isDark ? 'bg-slate-800/60' : 'bg-slate-100/80'}`}><Users className="h-6 w-6 text-slate-400" /></div>
                        <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {searchFilter || monthFilter !== 'all' ? 'No records match your filters.' : (canW ? "No payroll records. Click 'Run Payroll' to get started." : 'No payroll records found.')}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => {
                    const rId = row.payroll_id;
                    const empName = row.employee_name || `Employee #${row.employee_id}`;
                    return (
                      <tr key={rId} className={`transition-all duration-200 ${isDark ? 'hover:bg-slate-800/30' : 'hover:bg-white/40'
                        }`}>
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-rose-400 to-pink-600 flex items-center justify-center text-white text-xs font-bold uppercase shrink-0 shadow-md shadow-rose-500/20">
                              {String(empName)[0]}
                            </div>
                            <div>
                              <div className={`font-semibold text-sm leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{empName}</div>
                              <div className="text-xs font-normal text-slate-400 mt-0.5">ID #{row.employee_id}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
                            {row.month}
                          </span>
                        </td>
                        <td className={`px-6 py-3.5 text-sm font-mono font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{row.basic_salary}</td>
                        <td className="px-6 py-3.5 text-sm font-mono font-semibold text-emerald-600 dark:text-emerald-400">{row.bonus}</td>
                        <td className="px-6 py-3.5 text-sm font-mono font-semibold text-rose-600 dark:text-rose-400">{row.deductions}</td>
                        <td className="px-6 py-3.5">
                          <span className={`inline-flex items-center px-3 py-1 rounded-xl font-mono text-sm font-bold border shadow-sm ${isDark ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            }`}>
                            {row.net_pay || row.net_salary}
                          </span>
                        </td>
                        {canW && (
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button onClick={() => handleEdit(row)}
                                className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-blue-400 hover:bg-blue-500/10' : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50'}`} title="Edit">
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button onClick={() => handleDelete(rId)}
                                className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-red-400 hover:bg-red-500/10' : 'text-slate-400 hover:text-red-500 hover:bg-red-50'}`} title="Delete">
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

      {/* Modal — Glassmorphism */}
      {isModalOpen && canW && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md">
          <div className={`w-full max-w-xl rounded-3xl border shadow-2xl ${isDark
            ? 'bg-slate-900/80 border-slate-700/50 shadow-rose-950/20'
            : 'bg-white/90 border-white/60 shadow-rose-200/30'
            }`} style={{ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}>
            <div className={`flex items-center justify-between border-b px-6 py-5 ${isDark ? 'border-slate-700/50' : 'border-slate-200/60'}`}>
              <div>
                <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{editingItem ? 'Edit Payroll Run' : 'Process Payroll'}</h2>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Enter raw amounts in ₹. Net pay is calculated automatically.</p>
              </div>
              <button onClick={() => { setError(null); setIsModalOpen(false); }}
                className={`rounded-full p-2 transition-all hover:scale-110 ${isDark ? 'text-slate-400 hover:bg-slate-800/60' : 'text-slate-500 hover:bg-slate-100/80'}`}>
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className={`mx-6 mt-4 rounded-xl p-3 text-sm font-medium flex items-center gap-3 ${isDark
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
                }`}>
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Employee *</label>
                <select required name="employee_id" defaultValue={editingItem ? editingItem.employee_id : ''}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`}>
                  <option value="">Select Employee...</option>
                  {employeesList.map(emp => (
                    <option key={emp.employee_id} value={emp.employee_id}>
                      {emp.first_name} {emp.last_name} (ID: #{emp.employee_id})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Month *</label>
                <select required name="month" defaultValue={editingItem ? editingItem.month : ''}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`}>
                  <option value="" disabled>Select Month</option>
                  {MONTHS.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Basic Salary (₹) *</label>
                <input type="number" required name="basic_salary" min="0" step="0.01"
                  defaultValue={editingItem ? stripCurrency(editingItem.basic_salary) : ''}
                  placeholder="95000"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`} />
              </div>
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Bonus (₹)</label>
                <input type="number" name="bonus" min="0" step="0.01"
                  defaultValue={editingItem ? stripCurrency(editingItem.bonus) : '0'}
                  placeholder="5000"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`} />
              </div>
              <div className="sm:col-span-2">
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Deductions (₹)</label>
                <input type="number" name="deductions" min="0" step="0.01"
                  defaultValue={editingItem ? stripCurrency(editingItem.deductions) : '0'}
                  placeholder="8000"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`} />
              </div>
              <div className={`sm:col-span-2 flex items-center justify-end gap-3 pt-2 ${isDark ? 'border-t border-slate-700/50' : 'border-t border-slate-200/60'}`}>
                <button type="button" onClick={() => { setError(null); setIsModalOpen(false); }}
                  className={`rounded-xl border px-5 py-2.5 text-sm font-semibold transition-all hover:scale-[1.02] ${isDark
                    ? 'border-slate-700/50 text-slate-300 hover:bg-slate-800/60'
                    : 'border-slate-200/80 text-slate-700 hover:bg-slate-50/80'
                    }`}>
                  Cancel
                </button>
                <button type="submit" disabled={isLoading}
                  className="rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 disabled:opacity-50 text-white px-6 py-2.5 text-sm font-semibold shadow-lg shadow-rose-500/25 transition-all hover:scale-[1.02]">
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
