import React, { useEffect, useState } from 'react';
import { AlertTriangle, Edit2, Plus, Trash2, X, Users } from 'lucide-react';


const emptyForm = {
  employee_id: '',
  first_name: '',
  last_name: '',
  email: '',
  designation: '',
  department_id: '',
  status: 'active'
};

const statusBadgeClasses = {
  active: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-2.5 py-0.5 rounded-full text-xs font-medium',
  approved: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-2.5 py-0.5 rounded-full text-xs font-medium',
  pending: 'bg-amber-500/20 text-amber-400 border border-amber-500/40 px-2.5 py-0.5 rounded-full text-xs font-medium',
  on_leave: 'bg-amber-500/20 text-amber-400 border border-amber-500/40 px-2.5 py-0.5 rounded-full text-xs font-medium',
  inactive: 'bg-rose-500/20 text-rose-400 border border-rose-500/40 px-2.5 py-0.5 rounded-full text-xs font-medium',
  terminated: 'bg-rose-500/20 text-rose-400 border border-rose-500/40 px-2.5 py-0.5 rounded-full text-xs font-medium'
};

const formatStatusLabel = (status) => status.replace('_', ' ');

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function EmployeeManagement({ onBack, isDark }) {
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/employees`);
      if (!response.ok) throw new Error('Failed to fetch employees');
      const resData = await response.json();
      setData(resData);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const openModal = (employee = null) => {
    setError(null);
    if (employee) {
      setEditingEmployee(employee);
      setFormData({ ...employee });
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

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const url = editingEmployee
        ? `${API_BASE_URL}/api/employees/${editingEmployee.id || editingEmployee.employee_id}`
        : `${API_BASE_URL}/api/employees`;
      const method = editingEmployee ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error('Failed to save employee record');
      await fetchEmployees();
      closeModal();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (employeeId) => {
    const shouldDelete = window.confirm('Delete this employee record?');
    if (!shouldDelete) return;

    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/employees/${employeeId}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete employee record');
      setData((current) => current.filter((employee) => (employee.id || employee.employee_id) !== employeeId));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm dark:bg-[#1E293B] dark:border-slate-800 overflow-hidden">
        <div className="bg-white dark:bg-[#1E293B] border-b border-gray-200 dark:border-slate-700 px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {onBack && (
                <button
                  onClick={onBack}
                  className="mb-3 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  Back to Modules
                </button>
              )}
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600 dark:text-blue-400">
                Workforce Management
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                Employee Management
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400 sm:text-base">
                Manage employee records, roles, and department assignments from one clean workspace.
              </p>
            </div>

            <button
              onClick={() => openModal()}
              className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Add New Employee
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
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-900/40">
                <tr>
                  <th className="px-6 pt-4 pb-3 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-600">EMP ID</th>
                  <th className="px-6 pt-4 pb-3 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-600">Name</th>
                  <th className="px-6 pt-4 pb-3 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-600">Email</th>
                  <th className="px-6 pt-4 pb-3 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-600">Designation</th>
                  <th className="px-6 pt-4 pb-3 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-600">Status</th>
                  <th className="px-6 pt-4 pb-3 text-xs font-medium text-slate-400 uppercase tracking-wider border-b border-slate-600">Actions</th>
                </tr>
              </thead>

              <tbody className="bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx} className="border-b border-slate-700">
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-700/50 rounded w-16 animate-pulse"></div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-700/50 rounded w-32 animate-pulse"></div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-700/50 rounded w-48 animate-pulse"></div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-700/50 rounded w-24 animate-pulse"></div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-5 bg-slate-700/50 rounded-full w-16 animate-pulse"></div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 bg-slate-700/50 rounded-md animate-pulse"></div>
                          <div className="h-7 w-7 bg-slate-700/50 rounded-md animate-pulse"></div>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : data.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center border-b border-slate-700">
                      <div className="mx-auto max-w-lg flex flex-col items-center justify-center py-10 px-4 border border-dashed border-slate-700 rounded-2xl bg-slate-800/20">
                        <div className="rounded-full bg-slate-800 p-3 mb-3 border border-slate-700">
                          <Users className="h-6 w-6 text-slate-500" />
                        </div>
                        <p className="text-sm font-medium text-slate-400">No records found. Click 'Add New' to get started.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  data.map((employee) => {
                    const empId = employee.id || employee.employee_id;
                    return (
                      <tr
                        key={empId}
                        className="group border-b border-slate-700 hover:bg-slate-700/50 transition-colors"
                      >
                        <td className="px-6 py-4 font-mono text-xs text-slate-500 dark:text-slate-400">#{empId}</td>
                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-200">
                          {employee.first_name} {employee.last_name}
                        </td>
                        <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{employee.email}</td>
                        <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{employee.designation}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center ${statusBadgeClasses[employee.status] || statusBadgeClasses.inactive}`}
                          >
                            {formatStatusLabel(employee.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openModal(employee)}
                              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                              title="Edit"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(empId)}
                              className="p-1 rounded text-slate-400 hover:text-red-400 hover:bg-slate-700 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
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

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {editingEmployee ? 'Edit Employee' : 'Add Employee'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Mock form state mirrors the backend employee table schema.
                </p>
              </div>
              <button
                onClick={closeModal}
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
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Employee ID
                </label>
                <input
                  type="number"
                  name="employee_id"
                  value={formData.employee_id}
                  onChange={handleInputChange}
                  placeholder="1062"
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  First Name
                </label>
                <input
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleInputChange}
                  placeholder="Aarav"
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Last Name
                </label>
                <input
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleInputChange}
                  placeholder="Sharma"
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="aarav.sharma@smartbms.com"
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Designation
                </label>
                <input
                  name="designation"
                  value={formData.designation}
                  onChange={handleInputChange}
                  placeholder="Facilities Manager"
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Department ID
                </label>
                <input
                  type="number"
                  name="department_id"
                  value={formData.department_id}
                  onChange={handleInputChange}
                  placeholder="12"
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-3 text-sm text-slate-900 dark:text-white outline-none transition focus:border-blue-500 dark:focus:border-blue-400 focus:bg-white dark:focus:bg-[#1E293B]"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="on_leave">On Leave</option>
                  <option value="terminated">Terminated</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                >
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