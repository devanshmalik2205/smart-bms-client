import React, { useState } from 'react';
import { CalendarDays, Edit2, Plus, Trash2, X, AlertTriangle, Users } from 'lucide-react';

export default function LeaveManagement({ onBack, isDark }) {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const handleDelete = (id) => {
    setRequests((prev) => prev.filter((item) => item.leave_id !== id));
  };

  const handleEdit = (item) => {
    setError(null);
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleAdd = () => {
    setError(null);
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      throw new Error("Backend API not connected yet.");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm dark:bg-[#1E293B] dark:border-slate-800 text-slate-900 dark:text-white overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {onBack && (
                <button
                  onClick={onBack}
                  className="mb-3 text-sm font-medium text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-900 dark:hover:text-white"
                >
                  Back to Modules
                </button>
              )}
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600 dark:text-blue-400">
                Workforce Management
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                Leave Management
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400 sm:text-base">
                Review leave requests, track balances, and keep approval workflows visible to managers.
              </p>
            </div>

            <button
              onClick={handleAdd}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-600 dark:hover:bg-blue-700 px-5 py-3 text-sm font-semibold shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4" />
              Submit Leave Request
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E293B]">
          {error && (
            <div className="m-6 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-4 text-sm font-medium flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Leave ID</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Employee</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Leave Type</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Start Date</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">End Date</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Reason</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Status</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white">
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center border-b border-slate-200 dark:border-slate-700">
                      <div className="mx-auto max-w-lg flex flex-col items-center justify-center py-10 px-4 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800/20">
                        <div className="rounded-full bg-white dark:bg-slate-800 p-3 mb-3 border border-slate-200 dark:border-slate-700 shadow-sm">
                          <Users className="h-6 w-6 text-slate-500 dark:text-slate-400" />
                        </div>
                        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">No records found. Click 'Submit Leave Request' to get started.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  requests.map((request) => (
                    <tr key={request.leave_id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">#{request.leave_id}</td>
                      <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                        {request.employee_name}
                        <div className="text-xs font-normal text-slate-500 dark:text-slate-400">Employee ID #{request.employee_id}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-900 dark:text-white">{request.leave_type}</td>
                      <td className="px-6 py-4 text-slate-900 dark:text-white">{request.start_date}</td>
                      <td className="px-6 py-4 text-slate-900 dark:text-white">{request.end_date}</td>
                      <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{request.reason}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${leaveStatusClasses[request.status] || 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-slate-700 dark:text-slate-300'}`}>
                          <CalendarDays className="mr-1.5 h-3.5 w-3.5" />
                          {leaveStatusLabels[request.status] || request.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleEdit(request)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 shadow-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(request.leave_id)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-red-500 dark:text-red-400 shadow-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {editingItem ? 'Edit Leave Request' : 'Add Leave Request'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Apply for time off and specify leave duration.
                </p>
              </div>
              <button
                onClick={() => { setError(null); setIsModalOpen(false); }}
                className="rounded-full p-2 text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mx-6 mt-6 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-4 text-sm font-medium flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Leave Type
                </label>
                <select
                  name="leave_type"
                  defaultValue={editingItem ? editingItem.leave_type : 'Annual Leave'}
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                >
                  <option value="Annual Leave">Annual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Work From Home">Work From Home</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Start Date
                </label>
                <input
                  type="date"
                  required
                  name="start_date"
                  defaultValue={editingItem ? editingItem.start_date : ''}
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  End Date
                </label>
                <input
                  type="date"
                  required
                  name="end_date"
                  defaultValue={editingItem ? editingItem.end_date : ''}
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Reason
                </label>
                <textarea
                  rows="3"
                  required
                  name="reason"
                  defaultValue={editingItem ? editingItem.reason : ''}
                  placeholder="Provide brief explanation for leave..."
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                />
              </div>

              <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setError(null); setIsModalOpen(false); }}
                  className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-600 dark:hover:bg-blue-700 px-5 py-2.5 text-sm font-semibold shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  {editingItem ? 'Save Changes' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
