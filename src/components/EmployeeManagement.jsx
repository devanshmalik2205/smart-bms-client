import { useEffect, useState, useMemo } from 'react';
import { AlertTriangle, Edit2, Plus, Trash2, X, Users, Search, User, Filter, LayoutGrid, List, Briefcase, Mail, Phone, Building2, QrCode, Award, Calendar, CheckCircle2, XCircle, ShieldAlert, Ban, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import apiClient from '../services/apiClient';
import { hasWorkforceAccess } from '../config/workforceConfig';
import GlassDatePicker from './common/GlassDatePicker';

const emptyForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  designation: '',
  salary: '',
  joining_date: '',
  status: 'active',
  department_id: '',
  branch_id: '',
  role_id: '',
};

const statusBadgeClasses = {
  active: 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-xs font-medium inline-flex items-center gap-1',
  inactive: 'bg-rose-500/15    text-rose-400    border border-rose-500/30    px-2.5 py-0.5 rounded-full text-xs font-medium inline-flex items-center gap-1',
  on_leave: 'bg-amber-500/15   text-amber-400   border border-amber-500/30   px-2.5 py-0.5 rounded-full text-xs font-medium inline-flex items-center gap-1',
  terminated: 'bg-rose-600 text-white border border-rose-500 px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 shadow-sm shadow-rose-600/30',
};

const formatStatusLabel = (s) => String(s || 'active').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function EmployeeManagement({ isDark, user, permissions, onUpdateUser }) {
  const roleCode = user?.roleCode || 'EMP';
  const canWrite = hasWorkforceAccess(permissions, roleCode, 'Employee Management', 'write');
  const isEmployee = roleCode === 'EMP';

  const [data, setData] = useState([]);
  const [rolesList, setRolesList] = useState([]);
  const [departmentsList, setDepartmentsList] = useState([]);
  const [branchesList, setBranchesList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false); // Bug #56: Prevent duplicate submission
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({}); // Bug #53: Clear validation errors on mode switch
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(''); // Bug #52: Debounced search
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all'); // Bug #51: Branch filter alongside department filter
  const [viewMode, setViewMode] = useState(() => (isEmployee || (typeof window !== 'undefined' && window.innerWidth < 768)) ? 'grid' : 'table');
  
  // Bug #59: Pagination UI controls
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  // Debounce search input (Bug #52)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, departmentFilter, branchFilter]);

  // Bug #54: Modal trap and Escape key close handler
  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  // KPI Calculations
  const kpiStats = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    const total = list.length;
    const active = list.filter(e => String(e?.status || 'active').trim().toLowerCase().replace(/[\s_]+/g, '') === 'active').length;
    const onLeave = list.filter(e => String(e?.status || '').trim().toLowerCase().replace(/[\s_]+/g, '') === 'onleave').length;
    const rate = total > 0 ? Math.round((active / total) * 100) : 100;
    const depts = new Set(list.map(e => e?.department_name || e?.department_id).filter(Boolean)).size;
    return { total, active, onLeave, rate, depts };
  }, [data]);

  // Designation options — derived live from actual employee records, never hardcoded.
  const designationOptions = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    const set = new Set(list.map(e => (e?.designation || '').trim()).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data]);

  const fetchRolesAndDepts = async () => {
    try {
      const [rRes, dRes, bRes] = await Promise.allSettled([
        apiClient.get('/api/roles'),
        apiClient.get('/api/employees/departments').catch(() => apiClient.get('/api/departments')),
        apiClient.get('/api/branches')
      ]);
      if (rRes.status === 'fulfilled' && Array.isArray(rRes.value?.data)) {
        setRolesList(rRes.value.data);
      }
      if (dRes.status === 'fulfilled' && Array.isArray(dRes.value?.data)) {
        setDepartmentsList(dRes.value.data);
      }
      if (bRes.status === 'fulfilled' && Array.isArray(bRes.value?.data)) {
        setBranchesList(bRes.value.data);
      }
    } catch (e) {
      console.error("Failed to load dropdown lists:", e);
    }
  };

  const fetchEmployees = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/api/employees');
      const resData = response.data;
      const arr = Array.isArray(resData) ? resData : [];
      setData(arr);
      if (user && arr.length > 0) {
        const myEmp = arr.find(e => String(e?.employee_id) === String(user.employeeId || user.id));
        if (myEmp && myEmp.status && String(myEmp.status).trim().toLowerCase() !== String(user.status).trim().toLowerCase()) {
          const updatedUser = { ...user, status: myEmp.status };
          sessionStorage.setItem('authUser', JSON.stringify(updatedUser));
          if (onUpdateUser) onUpdateUser(updatedUser);
          window.dispatchEvent(new Event('authUserUpdated'));
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch employees');
    } finally {
      setIsLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchEmployees();
    fetchRolesAndDepts();
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Filter: employees only see themselves (Safe navigation Bug #60)
  const visibleData = useMemo(() => {
    const base = Array.isArray(data) ? data : [];
    let filtered = isEmployee
      ? base.filter((emp) => String(emp?.employee_id) === String(user?.id))
      : base;
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.trim().toLowerCase();
      filtered = filtered.filter(
        (emp) =>
          `${emp?.first_name || ''} ${emp?.last_name || ''}`.toLowerCase().includes(q) ||
          String(emp?.employee_id || '').includes(q) ||
          (emp?.email || '').toLowerCase().includes(q) ||
          (emp?.designation || '').toLowerCase().includes(q) ||
          (emp?.status || '').toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'all') {
      const target = String(statusFilter).trim().toLowerCase().replace(/[\s_]+/g, '');
      filtered = filtered.filter((emp) => {
        const st = String(emp?.status || 'active').trim().toLowerCase().replace(/[\s_]+/g, '');
        return st === target;
      });
    }
    if (departmentFilter !== 'all') {
      filtered = filtered.filter((emp) => {
        const empDeptId = String(emp?.department_id || '');
        const empDeptName = String(emp?.department_name || '').toLowerCase();
        const filterVal = String(departmentFilter).toLowerCase();
        return empDeptId === String(departmentFilter) || empDeptName === filterVal;
      });
    }
    if (branchFilter !== 'all') {
      filtered = filtered.filter((emp) => {
        const empBranchId = String(emp?.branch_id || '');
        const empBranchName = String(emp?.branch_name || '').toLowerCase();
        const filterVal = String(branchFilter).toLowerCase();
        return empBranchId === String(branchFilter) || empBranchName === filterVal;
      });
    }
    return filtered;
  }, [data, debouncedSearch, statusFilter, departmentFilter, branchFilter, isEmployee, user]);

  // Paginated slice (Bug #59)
  const totalPages = Math.max(1, Math.ceil(visibleData.length / itemsPerPage));
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return visibleData.slice(start, start + itemsPerPage);
  }, [visibleData, currentPage, itemsPerPage]);

  const openModal = (employee = null) => {
    if (!canWrite) return;
    setError(null);
    setValidationErrors({}); // Bug #53: Clear errors when opening modal
    if (employee) {
      setEditingEmployee(employee);
      setFormData({
        first_name: employee.first_name || '',
        last_name: employee.last_name || '',
        email: employee.email || '',
        phone: employee.phone || '',
        designation: employee.designation || '',
        salary: employee.salary || '',
        joining_date: employee.joining_date ? String(employee.joining_date).slice(0, 10) : '',
        status: employee.status || 'active',
        department_id: employee.department_id || '',
        branch_id: employee.branch_id || '',
        role_id: employee.role_id || '',
      });
    } else {
      setEditingEmployee(null);
      setFormData(emptyForm);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setError(null);
    setValidationErrors({});
    setIsModalOpen(false);
    setEditingEmployee(null);
    setFormData(emptyForm);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((cur) => {
      const next = { ...cur, [name]: value };
      if (name === 'role_id') {
        const selectedRole = rolesList.find((r) => String(r.role_id) === String(value));
        if (selectedRole && (!cur.designation || !cur.designation.trim() || rolesList.some(r => r.role_name === cur.designation))) {
          next.designation = selectedRole.role_name;
        }
      }
      return next;
    });
    if (validationErrors[name]) {
      setValidationErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canWrite || isSubmitting) return; // Bug #56: Prevent duplicate submission
    setError(null);
    setValidationErrors({});

    // Bug #57: Phone number 10 digits and +91 format validation
    if (formData.phone && formData.phone.trim()) {
      const digitsOnly = formData.phone.replace(/[^0-9]/g, '');
      if (digitsOnly.length < 10 || digitsOnly.length > 15 || (formData.phone.includes('+') && !formData.phone.trim().startsWith('+'))) {
        setValidationErrors({ phone: "Please enter a valid phone number with at least 10 digits (e.g. +91 9876543210)." });
        return;
      }
    }

    if (!formData.role_id) {
      setError("Please select a valid Role for the employee.");
      return;
    }

    setIsSubmitting(true);
    setIsLoading(true);
    try {
      const payload = {
        ...formData,
        salary: parseFloat(formData.salary) || 0,
        department_id: parseInt(formData.department_id) || null,
        branch_id: parseInt(formData.branch_id) || null,
        role_id: parseInt(formData.role_id) || null,
      };

      if (editingEmployee) {
        await apiClient.put(`/api/employees/${editingEmployee.employee_id}`, payload);
      } else {
        await apiClient.post('/api/employees', payload);
      }
      await fetchEmployees();
      closeModal();
    } catch (err) {
      setError(err.message || 'Failed to save employee');
    } finally {
      setIsLoading(false);
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (employeeId) => {
    if (!canWrite) return;
    if (!window.confirm('Delete this employee record? This cannot be undone.')) return;
    setIsLoading(true);
    setError(null);
    try {
      await apiClient.delete(`/api/employees/${employeeId}`);
      setData((cur) => cur.filter((emp) => emp.employee_id !== employeeId));
    } catch (err) {
      setError(err.message || 'Failed to delete employee');
    } finally {
      setIsLoading(false);
    }
  };

  // Glassmorphism + Neumorphic + Skeuomorphic shared classes
  const glassCard = isDark
    ? 'bg-gradient-to-b from-slate-900/90 via-slate-900/80 to-slate-950/90 border border-slate-700/60 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.12)]'
    : 'bg-gradient-to-b from-white/95 via-white/85 to-slate-50/90 border border-slate-200/90 shadow-[0_12px_30px_-10px_rgba(148,163,184,0.25),inset_0_1px_1px_rgba(255,255,255,1)]';

  const glassInput = isDark
    ? 'bg-slate-950/90 border border-slate-700/80 text-white placeholder-slate-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 font-medium text-sm'
    : 'bg-slate-100/90 border border-slate-300/90 text-slate-900 placeholder-slate-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 font-medium text-sm';

  return (
    <div className="space-y-6">
      {/* ── Bento KPI Dashboard — Skeuomorphic + Bauhaus + Glassmorphism (Admin / HR only) ────────── */}
      {!isEmployee && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Total Workforce Card */}
          <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-blue-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Workforce</span>
              <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-blue-50 border-blue-200/60 text-blue-600'}`}><Users className="h-4 w-4 stroke-[2.5]" /></div>
            </div>
            <div className="mt-3.5 flex flex-col gap-1">
              <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.total}</span>
              <span className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Employees</span>
            </div>
          </div>

          {/* Active Rate Radial Gauge */}
          <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-emerald-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Active Rate</span>
              <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200/60 text-emerald-600'}`}><Briefcase className="h-4 w-4 stroke-[2.5]" /></div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div>
                <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.rate}%</span>
                <p className={`text-xs font-semibold mt-0.5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{kpiStats.active} Active now</p>
              </div>
              {/* SVG Ring */}
              <div className="relative h-12 w-12 flex items-center justify-center shrink-0">
                <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3" className={isDark ? 'text-slate-800' : 'text-slate-100'} />
                  <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="88" strokeDashoffset={88 - (88 * kpiStats.rate) / 100} strokeLinecap="round" className="text-emerald-500 transition-all duration-1000 ease-out" />
                </svg>
              </div>
            </div>
          </div>

          {/* On Leave Card */}
          <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-amber-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>On Leave</span>
              <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200/60 text-amber-600'}`}><User className="h-4 w-4 stroke-[2.5]" /></div>
            </div>
            <div className="mt-3.5 flex flex-col gap-1">
              <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.onLeave}</span>
              <span className={`text-xs font-semibold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>Currently away</span>
            </div>
          </div>

          {/* Departments Card */}
          <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-purple-500 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Designations / Roles</span>
              <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' : 'bg-purple-50 border-purple-200/60 text-purple-600'}`}><Building2 className="h-4 w-4 stroke-[2.5]" /></div>
            </div>
            <div className="mt-3.5 flex flex-col gap-1">
              <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.depts}</span>
              <span className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Distinct positions</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Toolbar & Table Container ────────────────────────────────── */}
      <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`} style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}>
        {/* Header */}
        <div className={`px-6 pt-5 pb-4 sm:px-8 relative z-10`}>
          <div className="flex flex-col gap-4">
            {/* Top row: Title and Primary Action Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-2xl shrink-0 transition-transform duration-300 hover:scale-105 shadow-inner border ${isDark
                  ? 'bg-gradient-to-br from-blue-500/20 to-cyan-500/10 border-blue-500/30 shadow-[0_4px_12px_rgba(59,130,246,0.2)]'
                  : 'bg-gradient-to-br from-blue-100/90 to-cyan-100/60 border-blue-200 shadow-[0_4px_12px_rgba(59,130,246,0.15)]'
                  }`}>
                  <Users className="h-6 w-6 text-blue-500 stroke-[2.2]" />
                </div>
                <div>
                  <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{isEmployee ? 'My Profile' : 'Employee Management'}</h1>
                  <p className={`mt-0.5 text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {isEmployee ? 'Your employee profile and details.' : 'Manage profiles, designations, and assignments.'}
                  </p>
                </div>
              </div>

              {canWrite && (
                <button
                  onClick={() => openModal()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white px-5 py-2.5 text-sm font-bold tracking-tight shadow-[0_4px_12px_rgba(59,130,246,0.4),inset_0_1px_1px_rgba(255,255,255,0.35)] hover:shadow-[0_6px_20px_rgba(59,130,246,0.6),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] transition-all shrink-0 self-start sm:self-auto"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>Add Employee</span>
                </button>
              )}
            </div>

            {/* Bottom row: Filter Toolbar */}
            <div className="flex items-center gap-3 flex-wrap w-full pt-1">
              {!isEmployee && (
                <>
                  {/* Search — frosted */}
                  <div className="relative w-full sm:w-auto min-w-[180px] flex-1 sm:flex-initial">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search employees…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className={`pl-9 pr-4 py-2 rounded-xl border text-sm outline-none transition-all w-full backdrop-blur-sm ${glassInput}`}
                    />
                  </div>
                  {/* Status filter — frosted */}
                  <div className="relative flex-1 sm:flex-initial min-w-[130px]">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none w-full ${glassInput}`}
                    >
                      <option value="all">All Status</option>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="on_leave">On Leave</option>
                      <option value="terminated">Terminated</option>
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                    </div>
                  </div>
                  {/* Department filter — frosted */}
                  <div className="relative flex-1 sm:flex-initial min-w-[150px]">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                    <select
                      value={departmentFilter}
                      onChange={(e) => setDepartmentFilter(e.target.value)}
                      className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none w-full ${glassInput}`}
                    >
                      <option value="all">All Departments</option>
                      {departmentsList.map((d) => (
                        <option key={d.department_id} value={d.department_id}>
                          {d.department_name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                    </div>
                  </div>
                  {/* Branch filter — frosted (Bug #51) */}
                  <div className="relative flex-1 sm:flex-initial min-w-[140px]">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                    <select
                      value={branchFilter}
                      onChange={(e) => setBranchFilter(e.target.value)}
                      className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none w-full ${glassInput}`}
                    >
                      <option value="all">All Branches</option>
                      {branchesList.map((b) => (
                        <option key={b.branch_id} value={b.branch_id}>
                          {b.branch_name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                    </div>
                  </div>
                </>
              )}

              {/* View Switcher Pill */}
              <div className={`flex items-center p-1 rounded-xl border backdrop-blur-sm shrink-0 ${isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-slate-100/80 border-slate-200/80'}`}>
                <button
                  onClick={() => setViewMode('table')}
                  title="Table View"
                  className={`p-1.5 rounded-lg transition-all ${viewMode === 'table' ? (isDark ? 'bg-blue-600 text-white shadow' : 'bg-white text-blue-600 shadow-sm font-bold') : (isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900')}`}
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  title="Grid View"
                  className={`p-1.5 rounded-lg transition-all ${viewMode === 'grid' ? (isDark ? 'bg-blue-600 text-white shadow' : 'bg-white text-blue-600 shadow-sm font-bold') : (isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900')}`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="relative z-10">
          {error && (
            <div className={`m-5 rounded-xl p-3.5 text-sm font-medium flex items-center gap-3 backdrop-blur-sm ${isDark
              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
              }`}>
              <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          {/* Content View Switcher */}
          {viewMode === 'grid' ? (
            /* ── 3D Floating Digital ID Card Grid View ─────────────────────── */
            <div className="p-6">
              {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className={`h-48 rounded-2xl animate-pulse ${isDark ? 'bg-slate-800/40' : 'bg-slate-100/70'}`} />
                  ))}
                </div>
              ) : visibleData.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="mx-auto max-w-sm flex flex-col items-center">
                    <div className={`rounded-full p-4 mb-3 ${isDark ? 'bg-slate-800/60' : 'bg-slate-100/80'}`}>
                      <Users className="h-6 w-6 text-slate-400" />
                    </div>
                    <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      No employees match your filters.
                    </p>
                  </div>
                </div>
              ) : isEmployee || visibleData.length === 1 ? (() => {
                const emp = visibleData[0];
                const stNorm = String(emp.status || 'active').trim().toLowerCase().replace(/[\s_]+/g, '');
                const isTerminated = stNorm === 'terminated' || stNorm === 'inactive';
                return (
                  /* ── Deluxe VIP Digital Employee ID Pass Card ──────────────────── */
                  <div className="py-6 px-4 flex justify-center">
                    <div className={`w-full max-w-md rounded-3xl border overflow-hidden relative shadow-2xl transition-all duration-500 hover:scale-[1.02] ${isTerminated
                        ? (isDark ? 'bg-gradient-to-b from-rose-950/90 via-slate-900/95 to-slate-950/95 border-rose-600/60 shadow-rose-900/30' : 'bg-gradient-to-b from-rose-50/95 via-white to-slate-50 border-rose-400 shadow-rose-500/20')
                        : (isDark ? 'bg-gradient-to-b from-slate-800/80 to-slate-900/90 border-slate-700/80 shadow-blue-500/10' : 'bg-gradient-to-b from-white/95 to-slate-50/90 border-slate-200 shadow-blue-500/20')
                      }`} style={{ backdropFilter: 'blur(24px)' }}>
                      {/* Top Security Banner */}
                      <div className={`px-6 py-4 flex items-center justify-between text-white relative overflow-hidden ${isTerminated ? 'bg-gradient-to-r from-rose-700 via-red-800 to-rose-950' : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700'}`}>
                        <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-white/10 blur-xl pointer-events-none" />
                        <div className="flex items-center gap-2.5 z-10">
                          {isTerminated ? <ShieldAlert className="h-5 w-5 text-rose-200 animate-pulse" /> : <Award className="h-5 w-5 text-blue-200" />}
                          <span className="text-xs font-black tracking-widest uppercase">Smart BMS • Official ID</span>
                        </div>
                        {isTerminated ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-rose-950/50 border border-rose-400/50 z-10">
                            <XCircle className="h-3.5 w-3.5 stroke-[3]" /> TERMINATED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md z-10">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> Active Pass
                          </span>
                        )}
                      </div>

                      {/* Card Body */}
                      <div className="p-8 flex flex-col items-center text-center relative">
                        {/* REVOKED ACCESS Stamp for Terminated */}
                        {isTerminated && (
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 z-20 pointer-events-none select-none">
                            <div className="border-[4px] border-rose-500 text-rose-500 dark:text-rose-400 font-black text-2xl sm:text-3xl tracking-[0.2em] uppercase py-2 px-6 rounded-2xl bg-rose-950/80 dark:bg-rose-950/90 backdrop-blur-md shadow-2xl shadow-rose-900/70 whitespace-nowrap">
                              REVOKED ACCESS
                            </div>
                          </div>
                        )}

                        {/* Avatar Circle with Verified / Terminated Ring */}
                        <div className="relative mb-5">
                          <div className={`h-28 w-28 rounded-3xl p-1 shadow-xl ${isTerminated ? 'bg-gradient-to-br from-rose-600 via-red-600 to-amber-600 shadow-rose-500/40' : 'bg-gradient-to-br from-blue-500 via-indigo-600 to-cyan-500 shadow-blue-500/30'}`}>
                            <div className={`h-full w-full rounded-[22px] flex items-center justify-center text-3xl font-black text-white ${isDark ? 'bg-slate-900' : 'bg-slate-800'}`}>
                              {String(emp.first_name || '?')[0]}{String(emp.last_name || '')[0] || ''}
                            </div>
                          </div>
                          {isTerminated ? (
                            <div className="absolute -bottom-2 -right-2 bg-rose-600 text-white p-1.5 rounded-xl shadow-md border-2 border-white dark:border-slate-900">
                              <XCircle className="h-4 w-4 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-1.5 rounded-xl shadow-md border-2 border-white dark:border-slate-900">
                              <CheckCircle2 className="h-4 w-4 stroke-[3]" />
                            </div>
                          )}
                        </div>

                        {/* Name & Title */}
                        <h2 className={`text-2xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {emp.first_name} {emp.last_name}
                        </h2>
                        <div className="mt-2 flex items-center gap-2 flex-wrap justify-center">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${isTerminated ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20'}`}>
                            {emp.designation || 'Staff Member'}
                          </span>
                          {emp.role_name && (
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${isDark ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                              {emp.role_name}
                            </span>
                          )}
                        </div>

                        {/* Details Grid */}
                        <div className={`w-full mt-8 p-5 rounded-2xl border text-left space-y-3.5 text-xs ${isTerminated
                            ? (isDark ? 'bg-rose-950/25 border-rose-600/50 text-slate-300' : 'bg-rose-50/80 border-rose-300 text-slate-600')
                            : (isDark ? 'bg-slate-800/40 border-slate-700/60 text-slate-300' : 'bg-slate-100/60 border-slate-200/80 text-slate-600')
                          }`}>
                          <div className="flex items-center justify-between pb-2.5 border-b border-slate-500/10">
                            <span className="text-slate-400 font-medium">Employee ID</span>
                            <span className={`font-mono font-bold text-sm flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                              #{emp.employee_id} {isTerminated && <XCircle className="h-3.5 w-3.5 text-rose-500" />}
                            </span>
                          </div>
                          <div className="flex items-center justify-between pb-2.5 border-b border-slate-500/10">
                            <span className="text-slate-400 font-medium flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> Email</span>
                            <span className="font-medium truncate max-w-[180px] flex items-center gap-1.5">
                              {emp.email || 'N/A'} {isTerminated && <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />}
                            </span>
                          </div>
                          {emp.phone && (
                            <div className="flex items-center justify-between pb-2.5 border-b border-slate-500/10">
                              <span className="text-slate-400 font-medium flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> Phone</span>
                              <span className="font-medium flex items-center gap-1.5">
                                {emp.phone} {isTerminated && <XCircle className="h-3.5 w-3.5 text-rose-500" />}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 font-medium flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {isTerminated ? 'Termination Status' : 'Joined'}</span>
                            <span className={`font-medium flex items-center gap-1.5 ${isTerminated ? 'text-rose-500 font-bold' : ''}`}>
                              {isTerminated ? 'Access Revoked' : (emp.joining_date ? new Date(emp.joining_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A')}
                              {isTerminated && <XCircle className="h-3.5 w-3.5 text-rose-500" />}
                            </span>
                          </div>
                        </div>

                        {/* Barcode Footer Sim */}
                        <div className="w-full mt-6 pt-5 border-t border-slate-500/10 flex items-center justify-between text-[11px] text-slate-400">
                          {isTerminated ? (
                            <div className="w-full flex flex-col items-center justify-center space-y-2">
                              <div className="text-rose-500 font-mono font-bold tracking-wider uppercase text-[10px] text-center">
                                SYSTEM ERROR • ACCESS DENIED • SECURITY PROTOCOL 7.4 ACTIVATED
                              </div>
                              <div className="font-mono tracking-widest text-lg opacity-40 select-none text-rose-500">|||||||||||||||||||||||||||||||||</div>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2">
                                <QrCode className="h-8 w-8 opacity-80 text-blue-500" />
                                <div className="text-left leading-tight">
                                  <div className="font-mono uppercase tracking-widest font-bold text-slate-500 dark:text-slate-400">AUTH-PASS-ID</div>
                                  <div className="text-[9px] opacity-70">Verified at terminal</div>
                                </div>
                              </div>
                              <div className="font-mono tracking-widest text-lg opacity-30 select-none">|||||||||||||||</div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })() : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {paginatedData.map((emp) => {
                    const stNorm = String(emp?.status || 'active').trim().toLowerCase().replace(/[\s_]+/g, '');
                    const isTerminatedEmp = stNorm === 'terminated' || stNorm === 'inactive';
                    const dotColor = stNorm === 'active' ? 'bg-emerald-500 shadow-emerald-500/50' : stNorm === 'onleave' ? 'bg-amber-400 shadow-amber-400/50' : 'bg-rose-500 shadow-rose-500/50';
                    return (
                      <div key={emp?.employee_id || Math.random()} className={`group relative rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl overflow-hidden ${isTerminatedEmp
                          ? (isDark ? 'bg-gradient-to-b from-rose-950/40 to-slate-900/80 border-rose-500/50 hover:border-rose-500 shadow-lg shadow-rose-950/30' : 'bg-gradient-to-b from-rose-50/90 to-white border-rose-300 hover:border-rose-500 shadow-md shadow-rose-100')
                          : (isDark ? 'bg-slate-800/40 border-slate-700/60 hover:border-blue-500/40 hover:shadow-blue-500/10' : 'bg-white/80 border-slate-200/80 hover:border-blue-300 hover:shadow-blue-500/15')
                        }`} style={{ backdropFilter: 'blur(16px)' }}>
                        {/* Watermark stamp for terminated mini cards */}
                        {isTerminatedEmp && (
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 z-10 pointer-events-none select-none">
                            <div className="border-[3px] border-rose-500/80 text-rose-500 font-black text-xs sm:text-sm tracking-widest uppercase py-1 px-3 rounded-xl bg-rose-950/80 backdrop-blur-xs shadow-lg whitespace-nowrap opacity-90">
                              REVOKED ACCESS
                            </div>
                          </div>
                        )}

                        <div className="flex items-start justify-between gap-3 relative z-10">
                          <div className="relative">
                            <div className={`h-12 w-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg group-hover:scale-105 transition-transform ${isTerminatedEmp ? 'bg-gradient-to-br from-rose-600 via-red-600 to-amber-600 shadow-rose-500/30' : 'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-blue-500/25'}`}>
                              {String(emp.first_name || '?')[0]}{String(emp.last_name || '')[0] || ''}
                            </div>
                            {isTerminatedEmp ? (
                              <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-rose-600 text-white flex items-center justify-center shadow border border-white dark:border-slate-900">
                                <X className="h-2.5 w-2.5 stroke-[3]" />
                              </span>
                            ) : (
                              <span className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 ${isDark ? 'border-slate-900' : 'border-white'} ${dotColor} shadow-sm animate-pulse`} />
                            )}
                          </div>
                          {isTerminatedEmp ? (
                            <span className="bg-rose-600 text-white font-bold px-2.5 py-0.5 rounded-full text-xs flex items-center gap-1 shadow-sm shadow-rose-600/30">
                              <XCircle className="h-3 w-3" /> Terminated
                            </span>
                          ) : (
                            <span className={statusBadgeClasses[emp.status] || statusBadgeClasses.inactive}>
                              {formatStatusLabel(emp.status)}
                            </span>
                          )}
                        </div>

                        <div className="mt-4 relative z-10">
                          <h3 className={`font-bold text-base tracking-tight leading-tight flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            {emp.first_name} {emp.last_name} {isTerminatedEmp && <Ban className="h-3.5 w-3.5 text-rose-500 shrink-0" />}
                          </h3>
                          <p className={`text-xs font-medium mt-0.5 ${isTerminatedEmp ? 'text-rose-400' : (isDark ? 'text-blue-400' : 'text-blue-600')}`}>
                            {emp.designation || 'Staff Member'}
                          </p>
                        </div>

                        <div className={`mt-4 pt-3 border-t space-y-1.5 text-xs relative z-10 ${isTerminatedEmp ? (isDark ? 'border-rose-500/20 text-slate-300' : 'border-rose-200 text-slate-600') : (isDark ? 'border-slate-700/50 text-slate-400' : 'border-slate-100 text-slate-500')}`}>
                          <div className="flex items-center justify-between gap-2 truncate">
                            <div className="flex items-center gap-2 truncate">
                              <Mail className="h-3.5 w-3.5 shrink-0 opacity-70" />
                              <span className="truncate">{emp.email || 'No email provided'}</span>
                            </div>
                            {isTerminatedEmp && <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />}
                          </div>
                          {emp.phone && (
                            <div className="flex items-center justify-between gap-2 truncate">
                              <div className="flex items-center gap-2 truncate">
                                <Phone className="h-3.5 w-3.5 shrink-0 opacity-70" />
                                <span>{emp.phone}</span>
                              </div>
                              {isTerminatedEmp && <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />}
                            </div>
                          )}
                        </div>

                        {canWrite && (
                          <div className={`mt-4 pt-3 border-t flex items-center justify-end gap-2 relative z-10 ${isTerminatedEmp ? (isDark ? 'border-rose-500/20' : 'border-rose-200') : (isDark ? 'border-slate-700/50' : 'border-slate-100')}`}>
                            <button onClick={() => openModal(emp)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${isDark ? 'bg-slate-700/50 hover:bg-blue-600 text-slate-300 hover:text-white' : 'bg-slate-100 hover:bg-blue-600 text-slate-700 hover:text-white'}`}>
                              <Edit2 className="h-3.5 w-3.5" /> Edit
                            </button>
                            <button onClick={() => handleDelete(emp.employee_id)} className={`p-1.5 rounded-xl transition-all ${isDark ? 'text-rose-400 hover:bg-rose-500/20' : 'text-rose-600 hover:bg-rose-50'}`} title="Delete">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* ── Standard Table View with Avatar Rings ──────────────────────── */
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className={`border-b-2 font-mono text-[11px] font-bold uppercase tracking-widest ${isDark
                    ? 'bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-900 border-slate-700/80 text-slate-300 shadow-inner'
                    : 'bg-gradient-to-r from-slate-100 via-slate-50 to-slate-100 border-slate-300 text-slate-700 shadow-inner'
                  }`} style={{ backdropFilter: 'blur(10px)' }}>
                  <tr>
                    <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Employee</th>
                    <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Email</th>
                    <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Designation</th>
                    <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Department</th>
                    <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Joined</th>
                    <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap">Status</th>
                    {canWrite && <th className="px-4 sm:px-5 py-3.5 whitespace-nowrap text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-700/30 text-slate-100' : 'divide-slate-100/60 text-slate-900'
                  }`}>
                  {isLoading ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                      <tr key={idx}>
                        {Array.from({ length: canWrite ? 7 : 6 }).map((__, c) => (
                          <td key={c} className="px-6 py-4"><div className={`h-4 rounded-full w-full animate-pulse ${isDark ? 'bg-slate-700/50' : 'bg-slate-200/70'}`} /></td>
                        ))}
                      </tr>
                    ))
                  ) : visibleData.length === 0 ? (
                    <tr>
                      <td colSpan={canWrite ? 7 : 6} className="px-6 py-16 text-center">
                        <div className="mx-auto max-w-sm flex flex-col items-center">
                          <div className={`rounded-full p-4 mb-3 ${isDark ? 'bg-slate-800/60' : 'bg-slate-100/80'}`}>
                            <Users className="h-6 w-6 text-slate-400" />
                          </div>
                          <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            {search || statusFilter !== 'all' ? 'No employees match your filters.' : (canWrite ? "No employees yet. Click 'Add Employee' to get started." : 'No employee records found.')}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((emp) => {
                      const stNorm = String(emp?.status || 'active').trim().toLowerCase().replace(/[\s_]+/g, '');
                      const dotColor = stNorm === 'active' ? 'bg-emerald-500' : stNorm === 'onleave' ? 'bg-amber-400' : 'bg-rose-500';
                      return (
                        <tr key={emp?.employee_id || Math.random()} className={`transition-all duration-200 group ${isDark ? 'hover:bg-slate-800/60 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]' : 'hover:bg-white hover:shadow-[0_2px_8px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,1)]'
                          }`} style={{ backdropFilter: 'blur(4px)' }}>
                        <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold uppercase shrink-0 shadow-md shadow-blue-500/20">
                                {String(emp.first_name || '?')[0]}
                              </div>
                              <span className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 ${isDark ? 'border-slate-900' : 'border-white'} ${dotColor}`} />
                            </div>
                            <div>
                              <div className={`font-semibold text-sm leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{emp.first_name} {emp.last_name}</div>
                              {emp.role_name && <div className={`text-xs mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{emp.role_name}</div>}
                            </div>
                          </div>
                        </td>
                        <td className={`px-4 sm:px-5 py-3.5 text-sm whitespace-nowrap ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{emp.email || '—'}</td>
                        <td className={`px-4 sm:px-5 py-3.5 text-sm whitespace-nowrap ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{emp.designation || '—'}</td>
                        <td className={`px-4 sm:px-5 py-3.5 text-sm font-medium whitespace-nowrap ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                          {emp.department_name || departmentsList.find(d => String(d.department_id) === String(emp.department_id))?.department_name || '—'}
                        </td>
                        <td className={`px-4 sm:px-5 py-3.5 text-sm whitespace-nowrap ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          {emp.joining_date ? new Date(emp.joining_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                          {stNorm === 'terminated' || stNorm === 'inactive' ? (
                            <span className="bg-rose-600 text-white font-bold px-2.5 py-0.5 rounded-full text-xs inline-flex items-center gap-1 shadow-sm shadow-rose-600/30">
                              <XCircle className="h-3 w-3" /> Terminated
                            </span>
                          ) : (
                            <span className={statusBadgeClasses[emp.status] || statusBadgeClasses.inactive}>
                              {formatStatusLabel(emp.status)}
                            </span>
                          )}
                        </td>
                        {canWrite && (
                          <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openModal(emp)}
                                className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-500 hover:text-blue-400 hover:bg-blue-500/10' : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50'
                                  }`}
                                title="Edit"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(emp.employee_id)}
                                className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-500 hover:text-rose-400 hover:bg-rose-500/10' : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50'
                                  }`}
                                title="Delete"
                              >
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
          )}

          {/* Bug #59: Pagination UI Footer */}
          {!isLoading && visibleData.length > itemsPerPage && (
            <div className={`px-6 py-4 border-t flex items-center justify-between gap-4 flex-wrap text-xs ${isDark ? 'border-slate-800 bg-slate-900/40 text-slate-400' : 'border-slate-200/80 bg-slate-50/50 text-slate-600'}`}>
              <div>
                Showing <span className="font-semibold">{Math.min(visibleData.length, (currentPage - 1) * itemsPerPage + 1)}</span> to <span className="font-semibold">{Math.min(visibleData.length, currentPage * itemsPerPage)}</span> of <span className="font-semibold">{visibleData.length}</span> employees
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border disabled:opacity-30 hover:bg-blue-500/10 transition-all flex items-center gap-1"
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </button>
                <div className="px-3 py-1 rounded-lg font-bold bg-blue-600 text-white">
                  {currentPage} / {totalPages}
                </div>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border disabled:opacity-30 hover:bg-blue-500/10 transition-all flex items-center gap-1"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal — Glassmorphism */}
      {isModalOpen && canWrite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md">
          <div className={`w-full max-w-2xl rounded-3xl border shadow-2xl max-h-[90vh] overflow-y-auto ${isDark
            ? 'bg-slate-900/80 border-slate-700/50 shadow-purple-950/20'
            : 'bg-white/90 border-white/60 shadow-blue-200/30'
            }`} style={{ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}>
            <div className={`flex items-center justify-between border-b px-6 py-5 sticky top-0 z-10 ${isDark
              ? 'border-slate-700/50 bg-slate-900/90'
              : 'border-slate-200/60 bg-white/90'
              }`} style={{ backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}>
              <div>
                <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{editingEmployee ? 'Edit Employee' : 'Add New Employee'}</h2>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Fill in the employee profile details below.</p>
              </div>
              <button onClick={closeModal} className={`rounded-full p-2 transition-all hover:scale-110 ${isDark ? 'text-slate-400 hover:bg-slate-800/60' : 'text-slate-500 hover:bg-slate-100/80'}`}>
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
              {/* First Name */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>First Name *</label>
                <input required name="first_name" value={formData.first_name} onChange={handleInputChange} placeholder="Rajesh"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`} />
              </div>
              {/* Last Name */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Last Name *</label>
                <input required name="last_name" value={formData.last_name} onChange={handleInputChange} placeholder="Sharma"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`} />
              </div>
              {/* Email */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Email *</label>
                <input required type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="rajesh.sharma@company.com"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`} />
              </div>
              {/* Phone */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Phone</label>
                <input name="phone" value={formData.phone} onChange={handleInputChange} placeholder="+91 9876543210"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${validationErrors.phone ? 'border-rose-500 ring-1 ring-rose-500/30' : glassInput}`} />
                {validationErrors.phone && <p className="text-rose-500 text-xs mt-1 font-medium">{validationErrors.phone}</p>}
              </div>
              {/* Designation — select-only, built live from existing employee records (no hardcoding) */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Designation *</label>
                <select required name="designation" value={formData.designation} onChange={handleInputChange}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`}>
                  <option value="">Select Designation...</option>
                  {designationOptions.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                  {formData.designation && !designationOptions.includes(formData.designation) && (
                    <option value={formData.designation}>{formData.designation}</option>
                  )}
                </select>
              </div>
              {/* Salary */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Salary (₹)</label>
                <input type="number" name="salary" value={formData.salary} onChange={handleInputChange} placeholder="75000"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`} />
              </div>
              {/* Joining Date */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Joining Date</label>
                <GlassDatePicker
                  name="joining_date"
                  value={formData.joining_date}
                  onChange={(val) => setFormData(prev => ({ ...prev, joining_date: val }))}
                  isDark={isDark}
                  placeholder="Select Joining Date..."
                />
              </div>
              {/* Department */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Department</label>
                <select name="department_id" value={formData.department_id || ''} onChange={handleInputChange}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`}>
                  <option value="">Select Department...</option>
                  {departmentsList.map(d => (
                    <option key={d.department_id} value={d.department_id}>
                      {d.department_name} (ID: {d.department_id})
                    </option>
                  ))}
                </select>
              </div>
              {/* Branch */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Branch</label>
                <select name="branch_id" value={formData.branch_id || ''} onChange={handleInputChange}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`}>
                  <option value="">Select Branch...</option>
                  {branchesList.map(b => (
                    <option key={b.branch_id} value={b.branch_id}>
                      {b.branch_name} (ID: {b.branch_id})
                    </option>
                  ))}
                </select>
              </div>
              {/* Role */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Role *</label>
                <select required name="role_id" value={formData.role_id || ''} onChange={handleInputChange}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`}>
                  <option value="">Select Role...</option>
                  {rolesList.map(r => (
                    <option key={r.role_id} value={r.role_id}>
                      {r.role_name} ({r.role_code})
                    </option>
                  ))}
                </select>
              </div>
              {/* Status */}
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Status</label>
                <select name="status" value={formData.status} onChange={handleInputChange}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="on_leave">On Leave</option>
                  <option value="terminated">Terminated</option>
                </select>
              </div>

              <div className={`sm:col-span-2 flex items-center justify-end gap-3 pt-2 border-t mt-2 ${isDark ? 'border-slate-700/50' : 'border-slate-200/60'}`}>
                <button type="button" onClick={closeModal}
                  className={`px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all hover:scale-[1.02] ${isDark
                    ? 'border-slate-700/50 text-slate-300 hover:bg-slate-800/60'
                    : 'border-slate-200/80 text-slate-700 hover:bg-slate-50/80'
                    }`}>
                  Cancel
                </button>
                <button type="submit" disabled={isLoading || isSubmitting}
                  className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.02]">
                  {isSubmitting || isLoading ? 'Saving...' : (editingEmployee ? 'Save Changes' : 'Create Employee')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}