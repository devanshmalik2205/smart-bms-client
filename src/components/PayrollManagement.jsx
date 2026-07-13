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

  // Filters and UI state
  const [searchFilter, setSearchFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentsList, setDepartmentsList] = useState([]);
  const [previewItem, setPreviewItem] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [selectedModalMonth, setSelectedModalMonth] = useState('');

  // Strip formatted strings like "₹72,000", "+₹2,500", or "-₹6,200" back to numeric string for calculations
  const stripCurrency = (val) => String(val || '').replace(/[₹+,\-]/g, '').trim();

  // Safe currency formatter preventing ₹NaN and double negatives (`Bug #84`)
  const fmtCurr = (val, prefix = '₹') => {
    const stripped = stripCurrency(val);
    const num = parseFloat(stripped);
    if (isNaN(num)) return `${prefix}0`;
    const absNum = Math.abs(num);
    return `${prefix}${absNum.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  };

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
      const filterVal = String(departmentFilter).trim().toLowerCase();
      filtered = filtered.filter((r) => {
        const emp = employeesList.find((e) => String(e.employee_id || e.id) === String(r.employee_id));
        const deptId = String(r.department_id || emp?.department_id || emp?.id || '');
        const deptName = String(r.department_name || r.department || emp?.department_name || emp?.department || '').trim().toLowerCase();
        return deptId.toLowerCase() === filterVal || deptName === filterVal;
      });
    }
    if (statusFilter !== 'all') {
      const targetSt = String(statusFilter).trim().toLowerCase();
      filtered = filtered.filter((r) => {
        const rowSt = String(r.status || 'pending').trim().toLowerCase();
        if (targetSt === 'disbursed') {
          return rowSt === 'paid' || rowSt === 'disbursed' || rowSt === 'pending disbursed';
        }
        return rowSt === targetSt;
      });
    }
    return filtered;
  }, [rows, isEmp, user, searchFilter, monthFilter, departmentFilter, statusFilter, employeesList]);

  const availableDepartments = useMemo(() => {
    const map = new Map();
    const addDept = (id, name) => {
      if (name) map.set(String(name).toLowerCase(), { id: String(id || name), name: String(name) });
    };
    if (Array.isArray(departmentsList)) {
      departmentsList.forEach(d => {
        if (typeof d === 'string') addDept(d, d);
        else if (d) addDept(d.department_id || d.id || d.department_name || d.name, d.department_name || d.name || d.department_id || d.id);
      });
    }
    employeesList.forEach(e => {
      if (e.department_name || e.department) {
        addDept(e.department_id || e.id || e.department_name || e.department, e.department_name || e.department);
      }
    });
    rows.forEach(r => {
      if (r.department_name || r.department) {
        addDept(r.department_id || r.department_name || r.department, r.department_name || r.department);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [departmentsList, employeesList, rows]);

  // Financial KPI Stats (`Bug #90`)
  const kpiStats = useMemo(() => {
    const list = Array.isArray(visibleRows) ? visibleRows : [];
    const totalCount = list.length;
    let totalOutflow = 0;
    let totalDeductions = 0;
    list.forEach(r => {
      const netVal = parseFloat(stripCurrency(r.net_pay || r.net_salary || 0)) || 0;
      const dedVal = parseFloat(stripCurrency(r.deductions || 0)) || 0;
      totalOutflow += netVal;
      totalDeductions += dedVal;
    });
    const avgPay = totalCount > 0 ? Math.round(totalOutflow / totalCount) : 0;
    return { totalCount, totalOutflow, totalDeductions, avgPay };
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
    const idx = MONTHS.indexOf(item?.month);
    setSelectedModalMonth(idx !== -1 ? String(idx + 1) : String(item?.month || ''));
    setIsModalOpen(true);
  };

  const handleAdd = () => {
    if (!canW) return;
    setError(null);
    setEditingItem(null);
    setSelectedModalMonth('');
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
      const selMNum = parseInt(month, 10);
      const nowMNum = new Date().getMonth() + 1;
      if (!isNaN(selMNum) && selMNum > nowMNum) {
        if (!window.confirm(`Warning: You are processing payroll for a future month (${MONTHS[selMNum - 1] || month}). Proceed?`)) {
          setIsLoading(false);
          return;
        }
      }
      // Send raw numbers — backend formats output with ₹ symbol (`Bug #83`)
      const basic = parseFloat(formData.get('basic_salary') || '0') || 0;
      const bonus = parseFloat(formData.get('bonus') || '0') || 0;
      const deductions = parseFloat(formData.get('deductions') || '0') || 0;
      if (basic < 0 || bonus < 0 || deductions < 0) {
        setError("Salary components cannot be negative.");
        setIsLoading(false);
        return;
      }
      if (deductions > basic + bonus) {
        setError("Total deductions cannot exceed total earnings (Basic + Bonus).");
        setIsLoading(false);
        return;
      }
      const net = basic + bonus - deductions;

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

  // Glassmorphism + Neumorphic + Skeuomorphic shared classes
  const glassCard = isDark
    ? 'bg-gradient-to-b from-slate-900/90 via-slate-900/80 to-slate-950/90 border border-slate-700/60 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.12)]'
    : 'bg-gradient-to-b from-white/95 via-white/85 to-slate-50/90 border border-slate-200/90 shadow-[0_12px_30px_-10px_rgba(148,163,184,0.25),inset_0_1px_1px_rgba(255,255,255,1)]';

  const glassInput = isDark
    ? 'bg-slate-950/90 border border-slate-700/80 text-white placeholder-slate-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] focus:border-rose-400 focus:ring-2 focus:ring-rose-400/20 font-medium text-sm'
    : 'bg-slate-100/90 border border-slate-300/90 text-slate-900 placeholder-slate-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 font-medium text-sm';

  return (
    <div className="space-y-6">
      {/* ── Bento KPI Dashboard — Skeuomorphic + Bauhaus + Glassmorphism ───────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Outflow Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-rose-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'Total YTD Net' : 'Est. Outflow'}
            </span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-rose-50 border-rose-200/60 text-rose-600'}`}><Banknote className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{fmtCurr(kpiStats.totalOutflow)}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-rose-400' : 'text-rose-600'}`}>
              {isEmp ? 'Cumulative earnings' : 'Total net payroll'}
            </span>
          </div>
        </div>

        {/* Disbursed Records Card */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'disbursed' ? 'all' : 'disbursed')}
          className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer border-l-[5px] border-l-emerald-500 ${glassCard} ${statusFilter === 'disbursed' ? 'ring-2 ring-emerald-500 border-emerald-500/50 shadow-emerald-500/10' : ''}`}
          style={{ backdropFilter: 'blur(20px)' }}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'Slips Received' : 'Processed slips'}
            </span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200/60 text-emerald-600'}`}><TrendingUp className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.totalCount}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
              {isEmp ? 'Months recorded' : 'Staff members'}
            </span>
          </div>
        </div>

        {/* Average Pay Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-blue-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'Your Avg Net' : 'Average Net'}
            </span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-blue-50 border-blue-200/60 text-blue-600'}`}><Users className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{fmtCurr(kpiStats.avgPay)}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'Monthly average' : 'Per employee'}
            </span>
          </div>
        </div>

        {/* Total Deductions Card (`Bug #90`) */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-amber-500 ${isDark ? 'bg-gradient-to-b from-rose-950/40 via-slate-900/90 to-slate-950/90 border-rose-500/40 shadow-[0_12px_30px_-10px_rgba(244,63,94,0.3),inset_0_1px_1px_rgba(255,255,255,0.1)]' : 'bg-gradient-to-b from-rose-50/90 via-white/95 to-slate-50/90 border-rose-200/90 shadow-[0_12px_30px_-10px_rgba(244,63,94,0.15),inset_0_1px_1px_rgba(255,255,255,1)]'}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.15em] text-rose-600 dark:text-rose-400">
              {isEmp ? 'Total Deducted' : 'Total Deductions'}
            </span>
            <div className="p-2.5 rounded-xl shadow-inner border bg-rose-500/10 text-rose-500 border-rose-500/30"><AlertTriangle className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className="text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap text-rose-600 dark:text-rose-400">{fmtCurr(kpiStats.totalDeductions, '-₹')}</span>
            <span className="text-xs font-semibold text-rose-500/90 dark:text-rose-400/90">
              {isEmp ? 'Taxes & withholdings' : 'All employee withholdings'}
            </span>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`} style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}>
        <div className="px-6 pt-5 pb-4 sm:px-8 relative z-10">
          <div className="flex flex-col gap-4">
            {/* Top row: Title and Primary Action Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-2xl shrink-0 transition-transform duration-300 hover:scale-105 shadow-inner border ${isDark
                  ? 'bg-gradient-to-br from-rose-500/20 to-pink-500/10 border-rose-500/30 shadow-[0_4px_12px_rgba(244,63,94,0.2)]'
                  : 'bg-gradient-to-br from-rose-100/90 to-pink-100/60 border-rose-200 shadow-[0_4px_12px_rgba(244,63,94,0.15)]'
                  }`}>
                  <Banknote className="h-6 w-6 text-rose-500 stroke-[2.2]" />
                </div>
                <div>
                  <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{isEmp ? 'My Payslips' : 'Payroll Management'}</h1>
                  <p className={`mt-0.5 text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {isEmp ? 'View your monthly payslips, bonuses, and net payouts.' : canW ? 'Process monthly payroll, review bonuses, and track net payouts.' : 'View payroll records. Only HR can process or modify.'}
                  </p>
                </div>
              </div>

              {canW && (
                <button onClick={handleAdd}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 text-white px-5 py-2.5 text-sm font-bold tracking-tight shadow-[0_4px_12px_rgba(244,63,94,0.4),inset_0_1px_1px_rgba(255,255,255,0.35)] hover:shadow-[0_6px_20px_rgba(244,63,94,0.6),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] transition-all shrink-0 self-start sm:self-auto">
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  Run Payroll
                </button>
              )}
            </div>

            {/* Bottom row: Filter Toolbar */}
            <div className="flex items-center gap-3 flex-wrap w-full pt-1">
              {/* Search filter */}
              {!isEmp && (
                <div className="relative w-full sm:w-auto min-w-[180px] flex-1 sm:flex-initial">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search employee…"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className={`pl-9 pr-4 py-2 rounded-xl border text-sm outline-none transition-all w-full backdrop-blur-sm ${glassInput}`}
                  />
                </div>
              )}
              {/* Month filter */}
              <div className="relative flex-1 sm:flex-initial min-w-[130px]">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <select
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value)}
                  className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none w-full ${glassInput}`}
                >
                  <option value="all">All Months</option>
                  {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>
              </div>
              {/* Department filter (`Bug #81`) */}
              {!isEmp && (
                <div className="relative flex-1 sm:flex-initial min-w-[150px]">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                  <select
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none w-full ${glassInput}`}
                  >
                    <option value="all">All Departments</option>
                    {availableDepartments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                  </div>
                </div>
              )}
              {/* Status filter (`Bug #86`) */}
              <div className="relative flex-1 sm:flex-initial min-w-[140px]">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none w-full ${glassInput}`}
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="disbursed">Disbursed / Paid</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>
              </div>
              {(searchFilter || monthFilter !== 'all' || departmentFilter !== 'all' || statusFilter !== 'all') && (
                <button
                  onClick={() => { setSearchFilter(''); setMonthFilter('all'); setDepartmentFilter('all'); setStatusFilter('all'); }}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all shrink-0 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-200 hover:bg-slate-100 text-slate-600'}`}
                >
                  Reset Filters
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
              <thead className={`border-b-2 font-mono text-[11px] font-bold uppercase tracking-widest ${isDark
                  ? 'bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-900 border-slate-700/80 text-slate-300 shadow-inner'
                  : 'bg-gradient-to-r from-slate-100 via-slate-50 to-slate-100 border-slate-300 text-slate-700 shadow-inner'
                }`} style={{ backdropFilter: 'blur(10px)' }}>
                <tr>
                  <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Employee</th>
                  <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Month</th>
                  <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Basic</th>
                  <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Bonus</th>
                  <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Deductions</th>
                  <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Net Pay</th>
                  <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-700/30 text-slate-100' : 'divide-slate-100/60 text-slate-900'
                }`}>
                {isLoading ? (
                  <tr><td colSpan={7} className={`px-6 py-12 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading payroll records...</td></tr>
                ) : visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center">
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
                      <tr key={rId} className={`transition-all duration-200 group ${isDark ? 'hover:bg-slate-800/60 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]' : 'hover:bg-white hover:shadow-[0_2px_8px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,1)]'
                        }`}>
                        <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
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
                        <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
                            {row.month}
                          </span>
                        </td>
                        <td className={`px-4 sm:px-5 py-3.5 text-sm font-mono font-semibold whitespace-nowrap ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{fmtCurr(row.basic_salary)}</td>
                        <td className="px-4 sm:px-5 py-3.5 text-sm font-mono font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">{fmtCurr(row.bonus, '+₹')}</td>
                        <td className="px-4 sm:px-5 py-3.5 text-sm font-mono font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">{fmtCurr(row.deductions, '-₹')}</td>
                        <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                          <span className={`inline-flex items-center px-3 py-1 rounded-xl font-mono text-sm font-bold border shadow-sm ${isDark ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            }`}>
                            {fmtCurr(row.net_pay || row.net_salary)}
                          </span>
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => setPreviewItem(row)}
                              className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`} title="View Payslip">
                              <Banknote className="h-4 w-4" />
                            </button>
                            {canW && (
                              <>
                                <button onClick={() => handleEdit(row)}
                                  className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-blue-400 hover:bg-blue-500/10' : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50'}`} title="Edit">
                                  <Edit2 className="h-4 w-4" />
                                </button>
                                <button onClick={() => handleDelete(rId)}
                                  className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-red-400 hover:bg-red-500/10' : 'text-slate-400 hover:text-red-500 hover:bg-red-50'}`} title="Delete">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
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
                <select required name="month"
                  value={selectedModalMonth}
                  onChange={(e) => setSelectedModalMonth(e.target.value)}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`}>
                  <option value="" disabled>Select Month</option>
                  {MONTHS.map((m, idx) => (
                    <option key={m} value={idx + 1}>{m}</option>
                  ))}
                </select>
                {(() => {
                  const nowM = new Date().getMonth() + 1;
                  const selM = parseInt(selectedModalMonth, 10);
                  if (!isNaN(selM) && selM > nowM) {
                    return (
                      <div className={`mt-2 rounded-xl p-3 text-xs flex items-center gap-2 border ${isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                        <span><strong>Future Month Warning:</strong> Generating/editing advance payroll for {MONTHS[selM - 1]}. Confirmation required on submit.</span>
                      </div>
                    );
                  }
                  return null;
                })()}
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

      {/* ── Payslip Preview Card Modal (`Bug #87, #88`) — Glassmorphism ────── */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md">
          <div className={`w-full max-w-2xl max-w-[95vw] overflow-x-auto rounded-3xl border shadow-2xl p-6 sm:p-8 ${isDark
            ? 'bg-slate-900/95 border-slate-700/60 text-white shadow-rose-950/20'
            : 'bg-white/95 border-white/80 text-slate-900 shadow-rose-200/30'
            }`} style={{ backdropFilter: 'blur(24px) saturate(180%)' }}>
            <div className="flex items-center justify-between border-b pb-4 border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${isDark ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-50 text-rose-600'}`}>
                  <Banknote className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Official Payslip Voucher</h2>
                  <p className="text-xs text-slate-400">Smart Workforce Management System</p>
                </div>
              </div>
              <button onClick={() => setPreviewItem(null)}
                className={`rounded-full p-2 transition-all hover:scale-110 ${isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-400 hover:bg-slate-100'}`}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-6 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl p-4 bg-slate-500/5 border border-slate-500/10 text-sm">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">Employee Details</span>
                <span className="font-bold text-base mt-1 block">{previewItem.employee_name || `Employee #${previewItem.employee_id}`}</span>
                <span className="text-xs text-slate-400 font-mono">ID: #{previewItem.employee_id}</span>
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">Payroll Period & Status</span>
                <span className="font-bold text-base mt-1 block">{previewItem.month}</span>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 uppercase">
                  {previewItem.status || 'Disbursed'}
                </span>
              </div>
            </div>

            <div className="space-y-3 font-mono text-sm border-t border-b py-4 border-slate-200 dark:border-slate-700">
              <div className="flex justify-between items-center py-1">
                <span className="font-sans font-medium text-slate-500 dark:text-slate-400">Basic Salary Earnings</span>
                <span className="font-semibold">{fmtCurr(previewItem.basic_salary)}</span>
              </div>
              <div className="flex justify-between items-center py-1 text-emerald-600 dark:text-emerald-400">
                <span className="font-sans font-medium">Performance Bonus & Allowances</span>
                <span className="font-semibold">{fmtCurr(previewItem.bonus, '+₹')}</span>
              </div>
              <div className="flex justify-between items-center py-1 text-rose-600 dark:text-rose-400">
                <span className="font-sans font-medium">Applicable Deductions & Taxes</span>
                <span className="font-semibold">{fmtCurr(previewItem.deductions, '-₹')}</span>
              </div>
            </div>

            <div className="flex justify-between items-center pt-4 text-lg font-bold">
              <span className="font-sans tracking-tight">Net Disbursed Payout</span>
              <span className="font-mono text-2xl text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-4 py-1.5 rounded-2xl border border-emerald-500/20">
                {fmtCurr(previewItem.net_pay || previewItem.net_salary)}
              </span>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <button onClick={() => setPreviewItem(null)}
                className={`px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all hover:scale-[1.02] ${isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-100'}`}>
                Close Preview
              </button>
              <button
                type="button"
                disabled={isPrinting}
                onClick={() => {
                  setIsPrinting(true);
                  // Ensure DOM render completion before print trigger (`Bug #88`)
                  requestAnimationFrame(() => {
                    setTimeout(() => {
                      window.print();
                      setIsPrinting(false);
                    }, 150);
                  });
                }}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-semibold shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.02] disabled:opacity-50"
              >
                {isPrinting ? 'Preparing Print...' : 'Print Payslip'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
