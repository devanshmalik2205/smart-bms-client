import { useState, useEffect, useMemo } from 'react';
import {
  CalendarDays, Plus, Trash2, X, AlertTriangle, Users,
  CheckCircle, XCircle, ShieldOff, Clock, Edit2, MessageSquare,
  Search, Filter, Loader2,
} from 'lucide-react';
import apiClient from '../services/apiClient';
import { fetchLeaveTypes, hasWorkforceAccess } from '../config/workforceConfig';
import GlassDatePicker from './common/GlassDatePicker';
import GlassTimePicker from './common/GlassTimePicker';

// ─── Status styles ────────────────────────────────────────────────────────────
const STATUS_STYLES = {
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300',
  rejected: 'border-rose-200    bg-rose-50    text-rose-700    dark:border-rose-800/60    dark:bg-rose-950/40    dark:text-rose-300',
  pending: 'border-amber-200   bg-amber-50   text-amber-700   dark:border-amber-800/60   dark:bg-amber-950/40   dark:text-amber-300',
  cancelled: 'border-slate-200   bg-slate-50   text-slate-600   dark:border-slate-700      dark:bg-slate-800      dark:text-slate-300',
};

const normalizeStatus = (value) => String(value || 'pending').trim().toLowerCase();
const isHalfDayType = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z]/g, '') === 'halfday';

const calculateDays = (start, end, isHalfDay) => {
  if (!start) return '—';
  if (isHalfDay || String(start) === String(end)) return '0.5 Day (Half Day)';
  const s = new Date(start);
  const e = end ? new Date(end) : new Date(start);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return '—';
  const diffTime = Math.abs(e - s);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays <= 0 ? '1 Day' : `${diffDays} ${diffDays === 1 ? 'Day' : 'Days'}`;
};

const emptyRejectModal = { isOpen: false, leaveId: null, info: null, reason: '' };
const emptyApproveModal = { isOpen: false, leaveId: null, info: null, isHalfDay: false, checkoutTime: '13:00' };

// Today's IST date string (YYYY-MM-DD) used for minDate enforcement in the form
const getTodayIST = () => {
  const now = new Date();
  // Convert to IST by offsetting from UTC: IST = UTC+5:30
  const offset = 5 * 60 + 30; // minutes
  const istMs = now.getTime() + (offset - now.getTimezoneOffset()) * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
};

const fmt12 = (val) => {
  if (!val) return '—';
  let hhmm = String(val);
  if (hhmm.includes('T') || hhmm.includes(' ')) {
    const d = new Date(val);
    if (!isNaN(d.getTime())) return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  }
  const parts = hhmm.split(':');
  if (parts.length >= 2) {
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (!isNaN(h) && !isNaN(m)) {
      const ampm = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
    }
  }
  return hhmm;
};

export default function LeaveManagement({ isDark, user, permissions }) {
  const roleCode = user?.roleCode || 'EMP';
  const userId = Number(user?.id || user?.employeeId || 0);
  const isEmp = roleCode === 'EMP';
  const isPA = String(roleCode).toUpperCase() === 'PA';

  const canEdit = (rc) => !['EMP', 'MS', 'SS'].includes(String(rc || '').toUpperCase()) && hasWorkforceAccess(permissions, rc, 'Leave Management', 'write');
  const canApprove = (rc) => !['EMP', 'MS', 'SS'].includes(String(rc || '').toUpperCase()) && hasWorkforceAccess(permissions, rc, 'Leave Management', 'write');

  const [leaveTypes, setLeaveTypes] = useState([
    'Annual Leave', 'Sick Leave', 'Casual Leave', 'Half Day', 'Maternity Leave', 'Paternity Leave', 'Work From Home', 'Unpaid Leave'
  ]);

  useEffect(() => {
    fetchLeaveTypes().then((res) => setLeaveTypes(res)).catch((e) => console.error("Failed to fetch leave types:", e));
  }, []);

  const [requests, setRequests] = useState([]);
  const [employeesList, setEmployeesList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [modalLeaveType, setModalLeaveType] = useState('Annual Leave');
  const [modalStartDate, setModalStartDate] = useState('');
  const [modalEmployeeId, setModalEmployeeId] = useState('');
  const [processingLeaveId, setProcessingLeaveId] = useState(null);

  // Filters
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  // Reject modal — for mandatory rejection reason
  const [rejectModal, setRejectModal] = useState(emptyRejectModal);
  // Approve modal — extra step for Half Day (manager sets checkout time)
  const [approveModal, setApproveModal] = useState(emptyApproveModal);
  // Submitting state for modals
  const [modalLoading, setModalLoading] = useState(false);
  // Modal-specific errors so they display inside the open modal
  const [modalError, setModalError] = useState(null);

  const fetchEmployeesList = async () => {
    try {
      const res = await apiClient.get('/api/employees');
      setEmployeesList(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Failed to fetch employees list:", e);
    }
  };

  const fetchLeaves = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.get('/api/leaves');
      setRequests(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch leave requests');
    } finally {
      setIsLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchLeaves();
    if (!isEmp) {
      fetchEmployeesList();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */

  // Bug #76: Alphabetically sorted employee dropdown list
  const sortedEmployeesList = useMemo(() => {
    return [...employeesList].sort((a, b) => {
      const nameA = `${a.first_name || ''} ${a.last_name || ''}`.trim().toLowerCase();
      const nameB = `${b.first_name || ''} ${b.last_name || ''}`.trim().toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }, [employeesList]);

  // Bug #72: Unique department list for filtering
  const departmentsList = useMemo(() => {
    const set = new Set();
    employeesList.forEach(e => { if (e.department) set.add(e.department); });
    requests.forEach(r => { if (r.department) set.add(r.department); });
    return Array.from(set).filter(Boolean).sort();
  }, [employeesList, requests]);

  // Bug #80: Check if employee has exhausted 15+ days of Annual Leave
  const exhaustedAnnualLeaveWarning = useMemo(() => {
    const targetEmpId = editingItem
      ? Number(editingItem.employee_id)
      : (modalEmployeeId ? Number(modalEmployeeId) : userId);
    if (!targetEmpId) return false;
    const currentYear = new Date().getFullYear();
    const approvedAnnualLeaves = requests.filter(r => 
      Number(r.employee_id) === targetEmpId &&
      normalizeStatus(r.status) === 'approved' &&
      String(r.leave_type || '').trim().toLowerCase() === 'annual leave' &&
      r.start_date && new Date(r.start_date).getFullYear() === currentYear
    );
    let totalDaysTaken = 0;
    approvedAnnualLeaves.forEach(r => {
      if (r.start_date && r.end_date) {
        const diff = Math.ceil(Math.abs(new Date(r.end_date) - new Date(r.start_date)) / (1000 * 60 * 60 * 24)) + 1;
        totalDaysTaken += (diff > 0 ? diff : 1);
      }
    });
    return totalDaysTaken >= 15;
  }, [requests, editingItem, userId, modalEmployeeId]);

  // Base accessible requests for counts and filtering
  const baseRequests = useMemo(() => {
    const base = Array.isArray(requests) ? requests : [];
    let filtered = isEmp ? base.filter((r) => Number(r.employee_id) === userId) : base;
    if (departmentFilter !== 'all') {
      const target = String(departmentFilter).trim().toLowerCase();
      filtered = filtered.filter((r) => {
        const emp = employeesList.find((e) => Number(e.employee_id || e.id) === Number(r.employee_id));
        const dept = String(r.department || emp?.department || '').trim().toLowerCase();
        return dept === target;
      });
    }
    return filtered;
  }, [requests, isEmp, userId, departmentFilter, employeesList]);

  // EMP sees own requests only, with filters applied
  const visibleRequests = useMemo(() => {
    let filtered = baseRequests;
    if (searchFilter.trim()) {
      const q = searchFilter.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          (r.employee_name || r.name || `${r.first_name || ''} ${r.last_name || ''}`).toLowerCase().includes(q) ||
          String(r.employee_id || '').includes(q) ||
          (r.leave_type || '').toLowerCase().includes(q) ||
          (r.reason || '').toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'all') {
      const target = String(statusFilter).trim().toLowerCase().replace(/[\s_]+/g, '');
      filtered = filtered.filter((r) => {
        const st = String(r.status || 'pending').trim().toLowerCase().replace(/[\s_]+/g, '');
        return st === target;
      });
    }
    if (typeFilter !== 'all') {
      const target = String(typeFilter).trim().toLowerCase();
      filtered = filtered.filter((r) => String(r.leave_type || '').trim().toLowerCase() === target);
    }
    return filtered;
  }, [baseRequests, searchFilter, statusFilter, typeFilter]);

  // Bug #78: Leave KPI Stats computed from base accessible requests
  const kpiStats = useMemo(() => {
    const list = baseRequests;
    const pending = list.filter(r => normalizeStatus(r.status) === 'pending').length;
    const approved = list.filter(r => normalizeStatus(r.status) === 'approved').length;
    const halfDay = list.filter(r => isHalfDayType(r.leave_type)).length;
    const rejected = list.filter(r => normalizeStatus(r.status) === 'rejected').length;
    return { pending, approved, halfDay, rejected };
  }, [baseRequests]);

  // Bug #77: Delete/Cancel confirmation prompt with status warning
  const handleDelete = async (req) => {
    const isRequester = Number(req.employee_id) === userId;
    if (!isRequester && !canEdit(roleCode)) return;
    const st = normalizeStatus(req.status);
    const confirmMsg = st === 'approved'
      ? `WARNING: This leave request (${req.leave_type} from ${req.start_date} to ${req.end_date}) is already APPROVED. Cancelling or deleting it will revoke the leave. Continue?`
      : `Are you sure you want to cancel and delete this ${st.toUpperCase()} leave request (${req.leave_type} from ${req.start_date} to ${req.end_date})?`;
    if (!window.confirm(confirmMsg)) return;
    setError(null);
    try {
      await apiClient.delete(`/api/leaves/${req.leave_id}`);
      setRequests((prev) => prev.filter((r) => r.leave_id !== req.leave_id));
    } catch (err) {
      setError(err.message || 'Failed to delete leave request');
    }
  };

  // ─── Approve flow ─────────────────────────────────────────────────────────
  const handleApproveClick = (req) => {
    if (!canApprove(roleCode)) return;
    const isHalfDay = isHalfDayType(req.leave_type);
    if (isHalfDay) {
      setApproveModal({ isOpen: true, leaveId: req.leave_id, info: req, isHalfDay: true, checkoutTime: '13:00' });
    } else {
      setProcessingLeaveId(req.leave_id);
      submitApproval(req.leave_id, null);
    }
  };

  const submitApproval = async (leaveId, checkoutTime) => {
    setModalLoading(true);
    setModalError(null);
    setError(null);
    try {
      const payload = {
        status: 'approved',
        ...(checkoutTime ? { approved_checkout_time: checkoutTime } : {}),
      };
      const res = await apiClient.put(`/api/leaves/${leaveId}`, payload);
      setRequests((prev) => prev.map((r) => r.leave_id === leaveId ? { ...r, ...res.data } : r));
      setApproveModal(emptyApproveModal);
      setModalError(null);
    } catch (err) {
      const msg = err.message || 'Failed to approve leave';
      setModalError(msg);
      setError(msg);
    } finally {
      setModalLoading(false);
      setProcessingLeaveId(null);
    }
  };

  // ─── Reject flow ──────────────────────────────────────────────────────────
  const handleRejectClick = (req) => {
    if (!canApprove(roleCode)) return;
    setRejectModal({ isOpen: true, leaveId: req.leave_id, info: req, reason: '' });
  };

  const submitRejection = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!rejectModal.reason.trim()) {
      setModalError("A rejection reason is mandatory.");
      return;
    }
    setModalLoading(true);
    setModalError(null);
    setError(null);
    try {
      const res = await apiClient.put(`/api/leaves/${rejectModal.leaveId}`, {
        status: 'rejected',
        rejection_reason: rejectModal.reason.trim(),
      });
      setRequests((prev) =>
        prev.map((r) => r.leave_id === rejectModal.leaveId ? { ...r, ...res.data } : r)
      );
      setRejectModal(emptyRejectModal);
      setModalError(null);
    } catch (err) {
      const msg = err.message || 'Failed to reject leave';
      setModalError(msg);
      setError(msg);
    } finally {
      setModalLoading(false);
    }
  };

  // ─── Add / Edit form ──────────────────────────────────────────────────────
  const openForm = (item = null) => {
    if (isPA && !item) return;
    setError(null);
    setEditingItem(item);
    setModalLeaveType(item?.leave_type || 'Annual Leave');
    setModalStartDate(item?.start_date || '');
    setModalEmployeeId(item?.employee_id != null ? String(item.employee_id) : '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const fd = new FormData(e.target);
      const empId = parseInt(fd.get('employee_id'), 10);
      if (!empId || isNaN(empId)) {
        setError("Please select a valid Employee.");
        setIsLoading(false);
        return;
      }
      const lType = fd.get('leave_type');
      const sDate = fd.get('start_date');
      let eDate = fd.get('end_date');
      if (lType === 'Half Day' || lType === 'Half Day Leave') {
        eDate = sDate;
      }
      if (sDate && eDate && new Date(eDate) < new Date(sDate)) {
        setError("End date cannot be earlier than start date.");
        setIsLoading(false);
        return;
      }
      const payload = {
        employee_id: empId,
        leave_type: lType,
        start_date: sDate,
        end_date: eDate,
        reason: fd.get('reason'),
        status: editingItem ? (fd.get('status') || editingItem.status) : 'pending',
      };
      if (editingItem) {
        const res = await apiClient.put(`/api/leaves/${editingItem.leave_id}`, payload);
        setRequests((prev) => prev.map((r) => r.leave_id === editingItem.leave_id ? { ...r, ...res.data } : r));
      } else {
        const res = await apiClient.post('/api/leaves', payload);
        setRequests((prev) => [res.data, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to save leave request');
    } finally {
      setIsLoading(false);
    }
  };

  // Glassmorphism + Neumorphic + Skeuomorphic shared classes
  const glassCard = isDark
    ? 'bg-gradient-to-b from-slate-900/90 via-slate-900/80 to-slate-950/90 border border-slate-700/60 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.12)]'
    : 'bg-gradient-to-b from-white/95 via-white/85 to-slate-50/90 border border-slate-200/90 shadow-[0_12px_30px_-10px_rgba(148,163,184,0.25),inset_0_1px_1px_rgba(255,255,255,1)]';

  const glassInput = isDark
    ? 'bg-slate-950/90 border border-slate-700/80 text-white placeholder-slate-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 font-medium text-sm'
    : 'bg-slate-100/90 border border-slate-300/90 text-slate-900 placeholder-slate-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 font-medium text-sm';

  const base = `w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`;

  return (
    <div className="space-y-6">
      {/* ── Bento KPI Dashboard — Skeuomorphic + Bauhaus + Glassmorphism ───────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Pending Approvals Card */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
          className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer border-l-[5px] border-l-amber-500 ${glassCard} ${statusFilter === 'pending' ? 'ring-2 ring-amber-500 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.3)]' : ''}`}
          style={{ backdropFilter: 'blur(20px)' }}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'My Pending' : 'Pending Requests'}
            </span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200/60 text-amber-600'}`}><Clock className="h-4 w-4 stroke-[2.5] animate-pulse" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.pending}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
              {isEmp ? 'Your pending requests' : 'Awaiting decision'}
            </span>
          </div>
        </div>

        {/* Approved Leaves Card */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'approved' ? 'all' : 'approved')}
          className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer border-l-[5px] border-l-emerald-500 ${glassCard} ${statusFilter === 'approved' ? 'ring-2 ring-emerald-500 border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)]' : ''}`}
          style={{ backdropFilter: 'blur(20px)' }}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'My Approved' : 'Approved Leaves'}
            </span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200/60 text-emerald-600'}`}><CheckCircle className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.approved}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
              {isEmp ? 'Your approved leaves' : 'Granted absences'}
            </span>
          </div>
        </div>

        {/* Half Day Card */}
        <div
          onClick={() => setTypeFilter(typeFilter === 'Half Day' ? 'all' : 'Half Day')}
          className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer border-l-[5px] border-l-orange-500 ${glassCard} ${typeFilter === 'Half Day' ? 'ring-2 ring-orange-500 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.3)]' : ''}`}
          style={{ backdropFilter: 'blur(20px)' }}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'My Half Days' : 'Half Days'}
            </span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-orange-500/10 border-orange-500/20 text-orange-400' : 'bg-orange-50 border-orange-200/60 text-orange-600'}`}><CalendarDays className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.halfDay}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>
              {isEmp ? 'Your half days taken' : 'Partial day leaves'}
            </span>
          </div>
        </div>

        {/* Rejected Card */}
        <div
          onClick={() => setStatusFilter(statusFilter === 'rejected' ? 'all' : 'rejected')}
          className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer border-l-[5px] border-l-rose-500 ${glassCard} ${statusFilter === 'rejected' ? 'ring-2 ring-rose-500 border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.3)]' : ''}`}
          style={{ backdropFilter: 'blur(20px)' }}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isEmp ? 'My Rejected' : 'Rejected'}
            </span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-rose-50 border-rose-200/60 text-rose-600'}`}><XCircle className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-3.5 flex flex-col gap-1">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono whitespace-nowrap ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.rejected}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-rose-400' : 'text-rose-600'}`}>
              {isEmp ? 'Your declined leaves' : 'Not approved'}
            </span>
          </div>
        </div>
      </div>


      {/* ── Rejection Modal — Glassmorphism ──────────────────────────────────── */}
      {rejectModal.isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4 backdrop-blur-md">
          <div className={`w-full max-w-md rounded-3xl border shadow-2xl ${isDark
            ? 'bg-slate-900/80 border-rose-700/30 shadow-rose-950/20'
            : 'bg-white/90 border-rose-200/60 shadow-rose-200/30'
            }`} style={{ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}>
            <div className={`flex items-start justify-between border-b px-6 py-5 ${isDark ? 'border-slate-700/50' : 'border-slate-200/60'}`}>
              <div>
                <h3 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  <XCircle className="h-5 w-5 text-rose-500" /> Reject Leave Request
                </h3>
                {rejectModal.info && (
                  <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {rejectModal.info.employee_name} &middot; {rejectModal.info.leave_type} &middot;{' '}
                    {rejectModal.info.start_date} &rarr; {rejectModal.info.end_date}
                  </p>
                )}
              </div>
              <button onClick={() => { setRejectModal(emptyRejectModal); setModalError(null); }}
                className={`rounded-full p-2 transition-all hover:scale-110 ${isDark ? 'text-slate-400 hover:bg-slate-800/60' : 'text-slate-400 hover:bg-slate-100/80'}`}>
                <X className="h-5 w-5" />
              </button>
            </div>
            {/* Modal-level error banner */}
            {modalError && (
              <div className={`mx-6 mt-4 rounded-xl p-3 text-sm flex items-center gap-3 ${isDark
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
                }`}>
                <AlertTriangle className="h-4 w-4 shrink-0" /><span>{modalError}</span>
              </div>
            )}
            <form onSubmit={submitRejection} className="px-6 py-5 space-y-4">
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Rejection Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  autoFocus
                  value={rejectModal.reason}
                  onChange={(e) => setRejectModal((m) => ({ ...m, reason: e.target.value }))}
                  placeholder="Explain why this leave request is being rejected..."
                  className={`${base} w-full resize-none break-words`}
                />
                {!rejectModal.reason.trim() && (
                  <p className="mt-1 text-xs text-rose-500">A reason is required before rejecting.</p>
                )}
              </div>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button type="button" onClick={() => { setRejectModal(emptyRejectModal); setModalError(null); }}
                  className={`px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all hover:scale-[1.02] ${isDark
                    ? 'border-slate-700/50 text-slate-300 hover:bg-slate-800/60'
                    : 'border-slate-200/80 text-slate-700 hover:bg-slate-50/80'
                    }`}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!rejectModal.reason.trim() || modalLoading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all shadow-lg shadow-rose-500/25 hover:scale-[1.02]">
                  {modalLoading ? 'Rejecting...' : (<><XCircle className="h-4 w-4" /> Submit Rejection</>)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Approve Modal (Half Day checkout time) — Glassmorphism ─────────── */}
      {approveModal.isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4 backdrop-blur-md">
          <div className={`w-full max-w-md rounded-3xl border shadow-2xl ${isDark
            ? 'bg-slate-900/80 border-emerald-700/30 shadow-emerald-950/20'
            : 'bg-white/90 border-emerald-200/60 shadow-emerald-200/30'
            }`} style={{ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}>
            <div className={`flex items-start justify-between border-b px-6 py-5 ${isDark ? 'border-slate-700/50' : 'border-slate-200/60'}`}>
              <div>
                <h3 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  <CheckCircle className="h-5 w-5 text-emerald-500" /> Approve Half Day
                </h3>
                {approveModal.info && (
                  <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {approveModal.info.employee_name} &middot; {approveModal.info.start_date}
                  </p>
                )}
              </div>
              <button onClick={() => { setApproveModal(emptyApproveModal); setModalError(null); }}
                className={`rounded-full p-2 transition-all hover:scale-110 ${isDark ? 'text-slate-400 hover:bg-slate-800/60' : 'text-slate-400 hover:bg-slate-100/80'}`}>
                <X className="h-5 w-5" />
              </button>
            </div>
            {/* Modal-level error banner */}
            {modalError && (
              <div className={`mx-6 mt-4 rounded-xl p-3 text-sm flex items-center gap-3 ${isDark
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
                }`}>
                <AlertTriangle className="h-4 w-4 shrink-0" /><span>{modalError}</span>
              </div>
            )}
            <div className="px-6 py-5 space-y-4">
              <div className={`rounded-xl p-3 text-sm backdrop-blur-sm ${isDark
                ? 'bg-amber-900/15 border border-amber-700/30 text-amber-300'
                : 'bg-amber-50/80 border border-amber-200/60 text-amber-700'
                }`}>
                This is a Half Day request. Set the checkout time the employee is permitted to leave.
              </div>
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Approved Checkout Time <span className="text-rose-500">*</span>
                </label>
                <GlassTimePicker
                  value={approveModal.checkoutTime}
                  onChange={(val) => setApproveModal((m) => ({ ...m, checkoutTime: val }))}
                  isDark={isDark}
                  placeholder="Select Checkout Time..."
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button onClick={() => { setApproveModal(emptyApproveModal); setModalError(null); }}
                  className={`px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all hover:scale-[1.02] ${isDark
                    ? 'border-slate-700/50 text-slate-300 hover:bg-slate-800/60'
                    : 'border-slate-200/80 text-slate-700 hover:bg-slate-50/80'
                    }`}>
                  Cancel
                </button>
                <button
                  onClick={() => submitApproval(approveModal.leaveId, approveModal.checkoutTime)}
                  disabled={!approveModal.checkoutTime || modalLoading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 disabled:opacity-40 text-white text-sm font-semibold transition-all shadow-lg shadow-emerald-500/25 hover:scale-[1.02]">
                  {modalLoading ? 'Approving...' : (<><CheckCircle className="h-4 w-4" /> Approve Half Day</>)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Main card — Glassmorphism ────────────────────────────────────────── */}
      <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`} style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}>

        <div className="px-6 pt-5 pb-4 sm:px-8 relative z-10">
          <div className="flex flex-col gap-4">
            {/* Top row: Title and Primary Action Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-2xl shrink-0 transition-transform duration-300 hover:scale-105 shadow-inner border ${isDark
                  ? 'bg-gradient-to-br from-amber-500/20 to-orange-500/10 border-amber-500/30 shadow-[0_4px_12px_rgba(245,158,11,0.2)]'
                  : 'bg-gradient-to-br from-amber-100/90 to-orange-100/60 border-amber-200 shadow-[0_4px_12px_rgba(245,158,11,0.15)]'
                  }`}>
                  <CalendarDays className="h-6 w-6 text-amber-500 stroke-[2.2]" />
                </div>
                <div>
                  <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{isEmp ? 'My Leaves' : 'Leave Management'}</h1>
                  <p className={`mt-0.5 text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {isEmp ? 'Submit and track your leave requests.' : 'Review, approve, or reject leave requests.'}
                  </p>
                </div>
              </div>

              {!isPA && (
                <button onClick={() => openForm()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-white px-5 py-2.5 text-sm font-bold tracking-tight shadow-[0_4px_12px_rgba(245,158,11,0.4),inset_0_1px_1px_rgba(255,255,255,0.35)] hover:shadow-[0_6px_20px_rgba(245,158,11,0.6),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] transition-all shrink-0 self-start sm:self-auto">
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  {isEmp ? 'Request Leave' : 'Add Leave Request'}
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
              {/* Department filter (Admin/Manager only) */}
              {!isEmp && departmentsList.length > 0 && (
                <div className="relative flex-1 sm:flex-initial min-w-[140px]">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                  <select
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none w-full ${glassInput}`}
                  >
                    <option value="all">All Depts</option>
                    {departmentsList.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                  </div>
                </div>
              )}
              {/* Status filter */}
              <div className="relative flex-1 sm:flex-initial min-w-[140px]">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none w-full ${glassInput}`}
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>
              </div>
              {/* Type filter */}
              <div className="relative flex-1 sm:flex-initial min-w-[140px]">
                <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className={`pl-9 pr-8 py-2 rounded-xl border text-sm outline-none transition-all backdrop-blur-sm cursor-pointer appearance-none w-full ${glassInput}`}
                >
                  <option value="all">All Types</option>
                  {leaveTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </div>
              </div>
              {(searchFilter || statusFilter !== 'all' || typeFilter !== 'all' || departmentFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => { setSearchFilter(''); setStatusFilter('all'); setTypeFilter('all'); setDepartmentFilter('all'); }}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all shrink-0 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-200 hover:bg-slate-100 text-slate-600'}`}
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {isEmp && (
            <div className={`mt-4 flex items-center gap-2 text-sm rounded-xl px-4 py-2.5 backdrop-blur-sm ${isDark
              ? 'text-amber-400 bg-amber-900/15 border border-amber-700/30'
              : 'text-amber-600 bg-amber-50/80 border border-amber-200/60'
              }`}>
              <ShieldOff className="h-4 w-4 shrink-0" />
              You can view and manage only your own leave requests.
            </div>
          )}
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
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className={`border-b-2 font-mono text-[11px] font-bold uppercase tracking-widest ${isDark
                  ? 'bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-900 border-slate-700/80 text-slate-300 shadow-inner'
                  : 'bg-gradient-to-r from-slate-100 via-slate-50 to-slate-100 border-slate-300 text-slate-700 shadow-inner'
                }`} style={{ backdropFilter: 'blur(10px)' }}>
                <tr>
                  {['#', 'Employee', 'Type', 'From', 'To', 'Reason', 'Status', 'Actions'].map((h) => (
                    <th key={h} className={h === 'Actions' ? 'px-4 sm:px-5 py-3.5 whitespace-nowrap text-right' : 'px-4 sm:px-5 py-3.5 whitespace-nowrap'}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-700/30 text-slate-100' : 'divide-slate-100/60 text-slate-900'
                }`}>
                {isLoading ? (
                  <tr><td colSpan={8} className={`px-6 py-12 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading…</td></tr>
                ) : visibleRequests.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-16 text-center">
                      <div className="mx-auto max-w-xs flex flex-col items-center">
                        <div className={`rounded-full p-3 mb-3 ${isDark ? 'bg-slate-800/60' : 'bg-slate-100/80'}`}><Users className="h-6 w-6 text-slate-400" /></div>
                        <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {searchFilter || statusFilter !== 'all' || typeFilter !== 'all' ? 'No requests match your filters.' : 'No leave requests found.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleRequests.map((req) => {
                    const status = normalizeStatus(req.status);
                    const isRequester = Number(req.employee_id) === userId;
                    const isPending = status === 'pending';
                    const isHalfDay = isHalfDayType(req.leave_type);
                    const empName = req.employee_name || `Employee #${req.employee_id}`;
                    const dotColor = status === 'approved' ? 'bg-emerald-500' : status === 'pending' ? 'bg-amber-400 animate-pulse' : 'bg-rose-500';

                    return (
                      <tr key={req.leave_id} className={`transition-all duration-200 group ${isDark ? 'hover:bg-slate-800/60 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]' : 'hover:bg-white hover:shadow-[0_2px_8px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,1)]'}`}>
                        <td className="px-5 py-4 font-mono text-xs text-slate-400">#{req.leave_id}</td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-white text-xs font-bold uppercase shadow-md shadow-amber-500/20">
                                {String(empName)[0]}
                              </div>
                              <span className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 ${isDark ? 'border-slate-900' : 'border-white'} ${dotColor}`} />
                            </div>
                            <div>
                              <div className={`font-semibold text-sm leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{empName}</div>
                              <div className="text-xs font-normal text-slate-400 mt-0.5">ID #{req.employee_id}</div>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold border shadow-sm ${isHalfDay
                            ? `${isDark ? 'border-orange-700/40 bg-orange-950/30 text-orange-300' : 'border-orange-200/60 bg-orange-50/80 text-orange-700'}`
                            : `${isDark ? 'border-slate-600/40 bg-slate-800/30 text-slate-300' : 'border-slate-200/60 bg-slate-50/80 text-slate-700'}`
                            }`}>
                            <CalendarDays className="h-3 w-3" /> {req.leave_type}
                          </span>
                        </td>

                        <td className={`px-5 py-4 whitespace-nowrap ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                          {req.start_date ? new Date(req.start_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                        </td>
                        <td className={`px-5 py-4 whitespace-nowrap ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                          {req.end_date ? new Date(req.end_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                          <div className="text-[11px] font-semibold text-amber-500 mt-0.5">{calculateDays(req.start_date, req.end_date, isHalfDay)}</div>
                        </td>

                        <td className={`px-5 py-4 max-w-[160px] sm:max-w-[240px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          <p className="truncate sm:whitespace-normal sm:break-words sm:line-clamp-2">{req.reason || 'N/A'}</p>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold shadow-sm ${STATUS_STYLES[status] || STATUS_STYLES.pending}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />

                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </span>
                          {/* Rejection reason */}
                          {status === 'rejected' && req.rejection_reason && (
                            <div className="mt-1.5 flex items-start gap-1 text-xs text-rose-500 dark:text-rose-400">
                              <MessageSquare className="h-3 w-3 mt-0.5 shrink-0" />
                              <span className="line-clamp-2">{req.rejection_reason}</span>
                            </div>
                          )}
                          {/* Approved half day checkout time */}
                          {status === 'approved' && isHalfDay && req.approved_checkout_time && (
                            <div className="mt-1.5 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                              <Clock className="h-3 w-3 shrink-0" />
                              Checkout by {fmt12(req.approved_checkout_time)}
                            </div>
                          )}
                        </td>

                        <td className="px-4 sm:px-5 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {/* Approve / Reject (managers only, pending only) */}
                            {canApprove(roleCode) && isPending && (
                              <>
                                <button onClick={() => handleApproveClick(req)}
                                  disabled={processingLeaveId === req.leave_id}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 ${isDark
                                    ? 'text-emerald-300 bg-emerald-950/30 border border-emerald-800/40 hover:bg-emerald-900/40'
                                    : 'text-emerald-700 bg-emerald-50/80 border border-emerald-200/60 hover:bg-emerald-100'
                                    }`}>
                                  {processingLeaveId === req.leave_id
                                    ? (<><Loader2 className="h-3.5 w-3.5 animate-spin" /> Approving…</>)
                                    : (<><CheckCircle className="h-3.5 w-3.5" /> Approve</>)}
                                </button>
                                <button onClick={() => handleRejectClick(req)}
                                  disabled={processingLeaveId === req.leave_id}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 ${isDark
                                    ? 'text-rose-300 bg-rose-950/30 border border-rose-800/40 hover:bg-rose-900/40'
                                    : 'text-rose-700 bg-rose-50/80 border border-rose-200/60 hover:bg-rose-100'
                                    }`}>
                                  <XCircle className="h-3.5 w-3.5" /> Reject
                                </button>
                              </>
                            )}

                            {/* Edit (HR/admin only) */}
                            {canEdit(roleCode) && (
                              <button onClick={() => openForm(req)}
                                className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-blue-400 hover:bg-blue-500/10' : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50'}`} title="Edit">
                                <Edit2 className="h-4 w-4" />
                              </button>
                            )}

                            {/* Delete (Requester if pending, or Admin) */}
                            {(canEdit(roleCode) || (isRequester && req.status === 'pending')) && (
                              <button onClick={() => handleDelete(req)}
                                className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-red-400 hover:bg-red-500/10' : 'text-slate-400 hover:text-red-500 hover:bg-red-50'}`} title="Delete request">
                                <Trash2 className="h-4 w-4" />
                              </button>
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

      {/* ── Add / Edit Form Modal — Glassmorphism ────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md">
          <div className={`w-full max-w-xl rounded-3xl border shadow-2xl max-h-[90vh] overflow-y-auto ${isDark
            ? 'bg-slate-900/80 border-slate-700/50 shadow-amber-950/20'
            : 'bg-white/90 border-white/60 shadow-amber-200/30'
            }`} style={{ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}>
            <div className={`flex items-center justify-between border-b px-6 py-5 sticky top-0 z-10 ${isDark
              ? 'border-slate-700/50 bg-slate-900/90'
              : 'border-slate-200/60 bg-white/90'
              }`} style={{ backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}>
              <div>
                <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {editingItem ? 'Edit Leave Request' : 'Submit Leave Request'}
                </h2>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Specify dates, type, and reason.</p>
              </div>
              <button onClick={() => { setError(null); setIsModalOpen(false); }}
                className={`rounded-full p-2 transition-all hover:scale-110 ${isDark ? 'text-slate-400 hover:bg-slate-800/60' : 'text-slate-400 hover:bg-slate-100/80'}`}>
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className={`mx-6 mt-4 rounded-xl p-3 text-sm flex items-center gap-3 ${isDark
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
                }`}>
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              {/* Employee — non-EMP only */}
              {!isEmp ? (
                <div className="sm:col-span-2">
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Employee *</label>
                  <select required name="employee_id" value={modalEmployeeId} onChange={(e) => setModalEmployeeId(e.target.value)} className={base}>
                    <option value="">Select Employee...</option>
                    {sortedEmployeesList.map(emp => (
                      <option key={emp.employee_id} value={emp.employee_id}>
                        {emp.first_name} {emp.last_name} (ID: #{emp.employee_id})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <input type="hidden" name="employee_id" value={editingItem ? editingItem.employee_id : userId} />
              )}

              <div className="sm:col-span-2 space-y-2">
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Leave Type *</label>
                <select name="leave_type" value={modalLeaveType} onChange={(e) => setModalLeaveType(e.target.value)} className={base}>
                  {leaveTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                {exhaustedAnnualLeaveWarning && (modalLeaveType === 'Annual Leave' || isEmp) && (
                  <div className={`rounded-xl p-3 text-xs flex items-center gap-2.5 border backdrop-blur-sm transition-all ${isDark ? 'bg-amber-500/10 text-amber-300 border-amber-500/30' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                    <span><strong>Annual Leave Notice:</strong> This employee has already utilized 15 or more days of Annual Leave this calendar year. Additional leaves may require special approval.</span>
                  </div>
                )}
              </div>

              {modalLeaveType === 'Half Day' || modalLeaveType === 'Half Day Leave' ? (
                <div className="sm:col-span-2">
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Select Date * (Half Day)</label>
                  <GlassDatePicker
                    required
                    name="start_date"
                    defaultValue={editingItem?.start_date || ''}
                    isDark={isDark}
                    minDate={getTodayIST()}
                    placeholder="Select Date for Half Day..."
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Start Date *</label>
                    <GlassDatePicker
                      required
                      name="start_date"
                      value={modalStartDate}
                      defaultValue={editingItem?.start_date || ''}
                      onChange={(val) => setModalStartDate(val)}
                      isDark={isDark}
                      minDate={getTodayIST()}
                      placeholder="Select Start Date..."
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>End Date *</label>
                    <GlassDatePicker
                      required
                      name="end_date"
                      minDate={modalStartDate || getTodayIST()}
                      defaultValue={editingItem?.end_date || ''}
                      isDark={isDark}
                      placeholder="Select End Date..."
                    />
                  </div>
                </>
              )}

              {/* Status control — HR/admin editing only */}
              {editingItem && canEdit(roleCode) && (
                <div className="sm:col-span-2">
                  <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Status</label>
                  <select name="status" defaultValue={editingItem.status || 'pending'} className={base}>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Reason *</label>
                <textarea rows={3} required name="reason"
                  defaultValue={editingItem?.reason || ''}
                  placeholder="Briefly explain the reason for this leave…"
                  className={`${base} w-full resize-none break-words`} />
              </div>

              <div className={`sm:col-span-2 flex justify-end gap-3 pt-2 mt-1 ${isDark ? 'border-t border-slate-700/50' : 'border-t border-slate-200/60'}`}>
                <button type="button" onClick={() => { setError(null); setIsModalOpen(false); }}
                  className={`px-5 py-2.5 rounded-xl border text-sm font-semibold transition-all hover:scale-[1.02] ${isDark
                    ? 'border-slate-700/50 text-slate-300 hover:bg-slate-800/60'
                    : 'border-slate-200/80 text-slate-700 hover:bg-slate-50/80'
                    }`}>
                  Cancel
                </button>
                <button type="submit" disabled={isLoading}
                  className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.02]">
                  {isLoading ? 'Saving…' : (editingItem ? 'Save Changes' : 'Submit Request')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}