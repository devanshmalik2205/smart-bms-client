import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarDays, Plus, Trash2, X, AlertTriangle, Users,
  CheckCircle, XCircle, ShieldOff, Clock, Edit2, MessageSquare,
} from 'lucide-react';
import apiClient from '../services/apiClient';

// ─── Permission matrix ────────────────────────────────────────────────────────
// Full CRUD (can edit form, can delete OWN request)
const CAN_FULL_EDIT = ['SA', 'PA', 'HR'];
// Can approve / reject (but NOT edit or delete others' requests)
const CAN_APPROVE   = ['SA', 'PA', 'HR', 'CEO', 'BM', 'DM'];

const canEdit    = (rc) => CAN_FULL_EDIT.includes(rc);
const canApprove = (rc) => CAN_APPROVE.includes(rc);

// ─── Status styles ────────────────────────────────────────────────────────────
const STATUS_STYLES = {
  approved:  'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300',
  rejected:  'border-rose-200    bg-rose-50    text-rose-700    dark:border-rose-800/60    dark:bg-rose-950/40    dark:text-rose-300',
  pending:   'border-amber-200   bg-amber-50   text-amber-700   dark:border-amber-800/60   dark:bg-amber-950/40   dark:text-amber-300',
  cancelled: 'border-slate-200   bg-slate-50   text-slate-600   dark:border-slate-700      dark:bg-slate-800      dark:text-slate-300',
};

const LEAVE_TYPES = [
  'Annual Leave', 'Sick Leave', 'Casual Leave',
  'Half Day', 'Maternity Leave', 'Paternity Leave',
  'Work From Home', 'Unpaid Leave',
];

const emptyRejectModal = { isOpen: false, leaveId: null, info: null, reason: '' };
const emptyApproveModal = { isOpen: false, leaveId: null, info: null, isHalfDay: false, checkoutTime: '13:00' };

export default function LeaveManagement({ onBack, isDark, user }) {
  const roleCode = user?.roleCode || 'EMP';
  const userId   = Number(user?.id);
  const isEmp    = roleCode === 'EMP';

  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]         = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Reject modal — for mandatory rejection reason
  const [rejectModal, setRejectModal] = useState(emptyRejectModal);
  // Approve modal — extra step for Half Day (manager sets checkout time)
  const [approveModal, setApproveModal] = useState(emptyApproveModal);
  // Submitting state for modals
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => { fetchLeaves(); }, []);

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

  // EMP sees own requests only
  const visibleRequests = useMemo(() => {
    const base = Array.isArray(requests) ? requests : [];
    return isEmp ? base.filter((r) => Number(r.employee_id) === userId) : base;
  }, [requests, isEmp, userId]);

  // ─── Delete: only the requester can delete ────────────────────────────────
  const handleDelete = async (req) => {
    const isRequester = Number(req.employee_id) === userId;
    if (!isRequester) return;
    if (!window.confirm('Cancel and delete this leave request?')) return;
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
    const isHalfDay = req.leave_type === 'Half Day';
    if (isHalfDay) {
      // Open approval modal so manager can set checkout time
      setApproveModal({ isOpen: true, leaveId: req.leave_id, info: req, isHalfDay: true, checkoutTime: '13:00' });
    } else {
      // Direct approve (no extra step needed)
      submitApproval(req.leave_id, null);
    }
  };

  const submitApproval = async (leaveId, checkoutTime) => {
    setModalLoading(true);
    setError(null);
    try {
      const payload = {
        status: 'approved',
        ...(checkoutTime ? { approved_checkout_time: checkoutTime } : {}),
      };
      const res = await apiClient.put(`/api/leaves/${leaveId}`, payload);
      setRequests((prev) => prev.map((r) => r.leave_id === leaveId ? { ...r, ...res.data } : r));
      setApproveModal(emptyApproveModal);
    } catch (err) {
      setError(err.message || 'Failed to approve leave');
    } finally {
      setModalLoading(false);
    }
  };

  // ─── Reject flow ──────────────────────────────────────────────────────────
  const handleRejectClick = (req) => {
    if (!canApprove(roleCode)) return;
    setRejectModal({ isOpen: true, leaveId: req.leave_id, info: req, reason: '' });
  };

  const submitRejection = async () => {
    if (!rejectModal.reason.trim()) return;
    setModalLoading(true);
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
    } catch (err) {
      setError(err.message || 'Failed to reject leave');
    } finally {
      setModalLoading(false);
    }
  };

  // ─── Add / Edit form ──────────────────────────────────────────────────────
  const openForm = (item = null) => {
    setError(null);
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const fd = new FormData(e.target);
      const payload = {
        employee_id: isEmp ? userId : parseInt(fd.get('employee_id') || userId, 10),
        leave_type:  fd.get('leave_type'),
        start_date:  fd.get('start_date'),
        end_date:    fd.get('end_date'),
        reason:      fd.get('reason'),
        status:      editingItem ? (fd.get('status') || editingItem.status) : 'pending',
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

  const base = `w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500`;

  return (
    <div className="space-y-6">

      {/* ── Rejection Modal ─────────────────────────────────────────────────── */}
      {rejectModal.isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-rose-200 dark:border-rose-800/60 bg-white dark:bg-[#1E293B] shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-rose-500" /> Reject Leave Request
                </h3>
                {rejectModal.info && (
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {rejectModal.info.employee_name} · {rejectModal.info.leave_type} ·{' '}
                    {rejectModal.info.start_date} → {rejectModal.info.end_date}
                  </p>
                )}
              </div>
              <button onClick={() => setRejectModal(emptyRejectModal)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Rejection Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={rejectModal.reason}
                  onChange={(e) => setRejectModal((m) => ({ ...m, reason: e.target.value }))}
                  placeholder="Explain why this leave request is being rejected..."
                  className={`${base} resize-none`}
                />
                {!rejectModal.reason.trim() && (
                  <p className="mt-1 text-xs text-rose-500">A reason is required before rejecting.</p>
                )}
              </div>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button onClick={() => setRejectModal(emptyRejectModal)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  Cancel
                </button>
                <button
                  onClick={submitRejection}
                  disabled={!rejectModal.reason.trim() || modalLoading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors shadow-sm">
                  {modalLoading ? 'Rejecting...' : (<><XCircle className="h-4 w-4" /> Submit Rejection</>)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Approve Modal (Half Day checkout time) ──────────────────────────── */}
      {approveModal.isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-[#1E293B] shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-emerald-500" /> Approve Half Day
                </h3>
                {approveModal.info && (
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {approveModal.info.employee_name} · {approveModal.info.start_date}
                  </p>
                )}
              </div>
              <button onClick={() => setApproveModal(emptyApproveModal)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40 p-3 text-sm text-amber-700 dark:text-amber-300">
                This is a Half Day request. Set the checkout time the employee is permitted to leave.
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Approved Checkout Time <span className="text-rose-500">*</span>
                </label>
                <input
                  type="time"
                  value={approveModal.checkoutTime}
                  onChange={(e) => setApproveModal((m) => ({ ...m, checkoutTime: e.target.value }))}
                  className={base}
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-1">
                <button onClick={() => setApproveModal(emptyApproveModal)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  Cancel
                </button>
                <button
                  onClick={() => submitApproval(approveModal.leaveId, approveModal.checkoutTime)}
                  disabled={!approveModal.checkoutTime || modalLoading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-sm font-semibold transition-colors shadow-sm">
                  {modalLoading ? 'Approving...' : (<><CheckCircle className="h-4 w-4" /> Approve Half Day</>)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Main card ───────────────────────────────────────────────────────── */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm dark:bg-[#1E293B] dark:border-slate-800 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-700 px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {onBack && (
                <button onClick={onBack} className="mb-3 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                  ← Back to Modules
                </button>
              )}
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600 dark:text-blue-400">Workforce Management</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Leave Management</h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 sm:text-base">
                {isEmp ? 'Submit and track your leave requests.' : 'Review, approve, or reject leave requests.'}
              </p>
            </div>
            <button onClick={() => openForm()}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl text-sm font-semibold shadow-sm transition-colors">
              <Plus className="h-4 w-4" />
              {isEmp ? 'Request Leave' : 'Add Leave Request'}
            </button>
          </div>

          {isEmp && (
            <div className="mt-4 flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40 rounded-xl px-4 py-3">
              <ShieldOff className="h-4 w-4 shrink-0" />
              You can view and manage only your own leave requests.
            </div>
          )}
        </div>

        {/* Table */}
        <div>
          {error && (
            <div className="m-6 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-4 text-sm font-medium flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-700">
                <tr>
                  {['#', 'Employee', 'Type', 'From', 'To', 'Reason', 'Status', 'Actions'].map((h) => (
                    <th key={h} className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50 bg-white dark:bg-[#1E293B]">
                {isLoading ? (
                  <tr><td colSpan={8} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">Loading…</td></tr>
                ) : visibleRequests.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-16 text-center">
                      <div className="mx-auto max-w-xs flex flex-col items-center">
                        <div className="rounded-full bg-slate-100 dark:bg-slate-800 p-3 mb-3"><Users className="h-6 w-6 text-slate-400" /></div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">No leave requests found.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleRequests.map((req) => {
                    const status = req.status || 'pending';
                    const isRequester = Number(req.employee_id) === userId;
                    const isPending = status === 'pending';
                    const isHalfDay = req.leave_type === 'Half Day';

                    return (
                      <tr key={req.leave_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4 font-mono text-xs text-slate-400">#{req.leave_id}</td>

                        <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">
                          {req.employee_name || `Employee #${req.employee_id}`}
                          <div className="text-xs font-normal text-slate-400">ID #{req.employee_id}</div>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium border ${isHalfDay ? 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/40 dark:text-orange-300' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300'}`}>
                            <CalendarDays className="h-3 w-3" /> {req.leave_type}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{req.start_date || '—'}</td>
                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{req.end_date   || '—'}</td>

                        <td className="px-5 py-4 text-slate-500 dark:text-slate-400 max-w-[160px]">
                          <p className="truncate">{req.reason || 'N/A'}</p>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_STYLES[status] || STATUS_STYLES.pending}`}>
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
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
                              Checkout by {req.approved_checkout_time}
                            </div>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {/* Approve / Reject (managers only, pending only) */}
                            {canApprove(roleCode) && isPending && (
                              <>
                                <button onClick={() => handleApproveClick(req)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors">
                                  <CheckCircle className="h-3.5 w-3.5" /> Approve
                                </button>
                                <button onClick={() => handleRejectClick(req)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 dark:text-rose-300 dark:bg-rose-950/40 dark:border-rose-800/60 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors">
                                  <XCircle className="h-3.5 w-3.5" /> Reject
                                </button>
                              </>
                            )}

                            {/* Edit (HR/admin only) */}
                            {canEdit(roleCode) && (
                              <button onClick={() => openForm(req)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors" title="Edit">
                                <Edit2 className="h-4 w-4" />
                              </button>
                            )}

                            {/* Delete (ONLY the person who submitted) */}
                            {isRequester && (
                              <button onClick={() => handleDelete(req)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors" title="Cancel & delete my request">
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

      {/* ── Add / Edit Form Modal ────────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-5 sticky top-0 bg-white dark:bg-[#1E293B] z-10">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editingItem ? 'Edit Leave Request' : 'Submit Leave Request'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Specify dates, type, and reason.</p>
              </div>
              <button onClick={() => { setError(null); setIsModalOpen(false); }}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mx-6 mt-4 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-3 text-sm flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              {/* Employee ID — non-EMP only */}
              {!isEmp && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Employee ID *</label>
                  <input type="number" required name="employee_id"
                    defaultValue={editingItem ? editingItem.employee_id : ''}
                    placeholder="e.g. 5"
                    className={base} />
                </div>
              )}
              {isEmp && <input type="hidden" name="employee_id" value={userId} />}

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Leave Type *</label>
                <select name="leave_type" defaultValue={editingItem?.leave_type || 'Annual Leave'} className={base}>
                  {LEAVE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Start Date *</label>
                <input type="date" required name="start_date" defaultValue={editingItem?.start_date || ''} className={base} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">End Date *</label>
                <input type="date" required name="end_date" defaultValue={editingItem?.end_date || ''} className={base} />
              </div>

              {/* Status control — HR/admin editing only */}
              {editingItem && canEdit(roleCode) && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Status</label>
                  <select name="status" defaultValue={editingItem.status || 'pending'} className={base}>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Reason *</label>
                <textarea rows={3} required name="reason"
                  defaultValue={editingItem?.reason || ''}
                  placeholder="Briefly explain the reason for this leave…"
                  className={`${base} resize-none`} />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-700 mt-1">
                <button type="button" onClick={() => { setError(null); setIsModalOpen(false); }}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={isLoading}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors">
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
