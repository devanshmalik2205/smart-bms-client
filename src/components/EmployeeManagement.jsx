import React, { useEffect, useState, useMemo } from 'react';
import { AlertTriangle, Edit2, Plus, Trash2, X, Users, Search, ShieldOff } from 'lucide-react';
import apiClient from '../services/apiClient';

// Permission helpers
const CAN_WRITE = ['SA', 'PA', 'HR'];    // can create, edit, delete any employee
const CAN_READ  = ['SA', 'PA', 'HR', 'CEO', 'BM', 'DM']; // can view all employees

const hasWrite = (roleCode) => CAN_WRITE.includes(roleCode);
const hasReadAll = (roleCode) => CAN_READ.includes(roleCode);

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
  role_id: '',
};

const statusBadgeClasses = {
  active:     'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-xs font-medium',
  inactive:   'bg-rose-500/15    text-rose-400    border border-rose-500/30    px-2.5 py-0.5 rounded-full text-xs font-medium',
  on_leave:   'bg-amber-500/15   text-amber-400   border border-amber-500/30   px-2.5 py-0.5 rounded-full text-xs font-medium',
  terminated: 'bg-rose-700/15    text-rose-500    border border-rose-700/30    px-2.5 py-0.5 rounded-full text-xs font-medium',
};

const formatStatusLabel = (s) => String(s || 'active').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function EmployeeManagement({ onBack, isDark, user }) {
  const roleCode = user?.roleCode || 'EMP';
  const canWrite = hasWrite(roleCode);
  const canReadAll = hasReadAll(roleCode);
  const isEmployee = roleCode === 'EMP';

  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [search, setSearch] = useState('');

  useEffect(() => { fetchEmployees(); }, []);

  const fetchEmployees = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/api/employees');
      const resData = response.data;
      setData(Array.isArray(resData) ? resData : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch employees');
    } finally {
      setIsLoading(false);
    }
  };

  // Filter: employees only see themselves
  const visibleData = useMemo(() => {
    const base = Array.isArray(data) ? data : [];
    let filtered = isEmployee
      ? base.filter((emp) => String(emp.employee_id) === String(user?.id))
      : base;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (emp) =>
          `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(q) ||
          (emp.email || '').toLowerCase().includes(q) ||
          (emp.designation || '').toLowerCase().includes(q)
      );
    }
    return filtered;
  }, [data, search, isEmployee, user]);

  const openModal = (employee = null) => {
    if (!canWrite) return;
    setError(null);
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
    setIsModalOpen(false);
    setEditingEmployee(null);
    setFormData(emptyForm);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((cur) => ({ ...cur, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canWrite) return;
    setError(null);
    setIsLoading(true);
    try {
      const payload = {
        ...formData,
        salary: parseFloat(formData.salary) || 0,
        department_id: parseInt(formData.department_id) || null,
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

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm dark:bg-[#1E293B] dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="bg-white dark:bg-[#1E293B] border-b border-gray-200 dark:border-slate-700 px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {onBack && (
                <button onClick={onBack} className="mb-3 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
                  ← Back to Modules
                </button>
              )}
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600 dark:text-blue-400">Workforce Management</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Employee Management</h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400 sm:text-base">
                {isEmployee ? 'View your employee profile.' : 'Manage employee records, designations, and department assignments.'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {canWrite && (
                <button
                  onClick={() => openModal()}
                  className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm"
                >
                  <Plus className="h-4 w-4" />
                  Add Employee
                </button>
              )}
            </div>
          </div>

          {/* Search */}
          {!isEmployee && (
            <div className="mt-4 relative max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400"
              />
            </div>
          )}
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-[#1E293B]">
          {error && (
            <div className="m-6 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-4 text-sm font-medium flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">ID</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Name</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Email</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Designation</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Joining Date</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Status</th>
                  {canWrite && <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50 bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white">
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <tr key={idx}>
                      {Array.from({ length: canWrite ? 7 : 6 }).map((__, c) => (
                        <td key={c} className="px-6 py-4"><div className="h-4 bg-slate-200 dark:bg-slate-700/50 rounded w-full animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : visibleData.length === 0 ? (
                  <tr>
                    <td colSpan={canWrite ? 7 : 6} className="px-6 py-16 text-center">
                      <div className="mx-auto max-w-sm flex flex-col items-center">
                        <div className="rounded-full bg-slate-100 dark:bg-slate-800 p-3 mb-3">
                          <Users className="h-6 w-6 text-slate-400" />
                        </div>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                          {search ? 'No employees match your search.' : (canWrite ? "No employees yet. Click 'Add Employee' to get started." : 'No employee records found.')}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleData.map((emp) => (
                    <tr key={emp.employee_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs text-slate-500 dark:text-slate-400">#{emp.employee_id}</td>
                      <td className="px-6 py-4 font-semibold">
                        {emp.first_name} {emp.last_name}
                        {emp.role_name && <div className="text-xs font-normal text-slate-500 dark:text-slate-400">{emp.role_name}</div>}
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{emp.email || '—'}</td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{emp.designation || '—'}</td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                        {emp.joining_date ? new Date(emp.joining_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={statusBadgeClasses[emp.status] || statusBadgeClasses.inactive}>
                          {formatStatusLabel(emp.status)}
                        </span>
                      </td>
                      {canWrite && (
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openModal(emp)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors"
                              title="Edit"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(emp.employee_id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && canWrite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-5 sticky top-0 bg-white dark:bg-[#1E293B] z-10">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{editingEmployee ? 'Edit Employee' : 'Add New Employee'}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Fill in the employee profile details below.</p>
              </div>
              <button onClick={closeModal} className="rounded-full p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mx-6 mt-4 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-3 text-sm font-medium flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              {/* First Name */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">First Name *</label>
                <input required name="first_name" value={formData.first_name} onChange={handleInputChange} placeholder="Rajesh"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              {/* Last Name */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Last Name *</label>
                <input required name="last_name" value={formData.last_name} onChange={handleInputChange} placeholder="Sharma"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              {/* Email */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Email *</label>
                <input required type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="rajesh.sharma@company.com"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              {/* Phone */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Phone</label>
                <input name="phone" value={formData.phone} onChange={handleInputChange} placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              {/* Designation */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Designation *</label>
                <input required name="designation" value={formData.designation} onChange={handleInputChange} placeholder="Senior Engineer"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              {/* Salary */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Salary (₹)</label>
                <input type="number" name="salary" value={formData.salary} onChange={handleInputChange} placeholder="75000"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              {/* Joining Date */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Joining Date</label>
                <input type="date" name="joining_date" value={formData.joining_date} onChange={handleInputChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              {/* Department ID */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Department ID</label>
                <input type="number" name="department_id" value={formData.department_id} onChange={handleInputChange} placeholder="e.g. 3"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              {/* Role ID */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Role ID</label>
                <input type="number" name="role_id" value={formData.role_id} onChange={handleInputChange} placeholder="e.g. 4 (Employee)"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              {/* Status */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</label>
                <select name="status" value={formData.status} onChange={handleInputChange}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="on_leave">On Leave</option>
                  <option value="terminated">Terminated</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-700 mt-2">
                <button type="button" onClick={closeModal}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={isLoading}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
                  {isLoading ? 'Saving...' : (editingEmployee ? 'Save Changes' : 'Create Employee')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}