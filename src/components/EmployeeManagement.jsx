import React, { useEffect, useState } from 'react';
import { AlertTriangle, Edit2, Plus, Trash2, X } from 'lucide-react';

export const initialEmployees = [];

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
  active: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
  on_leave: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
  inactive: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300',
  terminated: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
};

const formatStatusLabel = (status) => status.replace('_', ' ');

export default function EmployeeManagement({ onBack, isDark }) {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    let isActive = true;

    const loadEmployees = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch('http://localhost:5000/api/employees');

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const payload = await response.json();
        const nextEmployees = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.employees)
            ? payload.employees
            : [];

        if (isActive) {
          setEmployees(nextEmployees);
        }
      } catch (fetchError) {
        if (isActive) {
          setError('Failed to connect to the backend server. Please ensure the API is running.');
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    loadEmployees();

    return () => {
      isActive = false;
    };
  }, []);

  const openModal = (employee = null) => {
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
    setIsModalOpen(false);
    setEditingEmployee(null);
    setFormData(emptyForm);
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const normalizedEmployeeId = editingEmployee
      ? Number(editingEmployee.employee_id)
      : formData.employee_id.trim()
        ? Number(formData.employee_id)
        : null;

    const nextEmployeeId =
      normalizedEmployeeId ??
      ((employees?.reduce((highestId, employee) => Math.max(highestId, Number(employee.employee_id) || 0), 0) || 0) + 1);

    const normalizedRecord = {
      employee_id: nextEmployeeId,
      first_name: formData.first_name.trim(),
      last_name: formData.last_name.trim(),
      email: formData.email.trim(),
      designation: formData.designation.trim(),
      department_id: Number(formData.department_id),
      status: formData.status
    };

    if (editingEmployee) {
      setEmployees((current) =>
        current.map((employee) =>
          employee.employee_id === editingEmployee.employee_id ? { ...employee, ...normalizedRecord } : employee
        )
      );
    } else {
      setEmployees((current) => [...current, normalizedRecord]);
    }

    closeModal();
  };

  const handleDelete = (employeeId) => {
    const shouldDelete = window.confirm('Delete this employee record?');
    if (!shouldDelete) return;

    setEmployees((current) => current.filter((employee) => employee.employee_id !== employeeId));
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_20px_60px_-30px_rgba(15,23,42,0.35)]">
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800 px-6 py-6 text-white sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {onBack && (
                <button
                  onClick={onBack}
                  className="mb-3 text-sm font-medium text-slate-300 transition-colors hover:text-white"
                >
                  Back to Modules
                </button>
              )}
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300/90">
                Workforce Management
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Employee Management
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
                Manage employee records, roles, and department assignments from one clean workspace.
              </p>
            </div>

            <button
              onClick={() => openModal()}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition-transform hover:-translate-y-0.5 hover:bg-cyan-300"
            >
              <Plus className="h-4 w-4" />
              Add New Employee
            </button>
          </div>
        </div>

        <div className={`border-t ${isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'}`}>
          {isLoading ? (
            <div className="flex min-h-[22rem] items-center justify-center px-6 py-16">
              <div className="inline-flex items-center gap-4 rounded-3xl border border-slate-200 bg-white px-6 py-4 text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-cyan-500 dark:border-slate-700 dark:border-t-cyan-400" />
                <span className="text-sm font-medium">Loading employee records...</span>
              </div>
            </div>
          ) : error ? (
            <div className="px-6 py-8 sm:px-8 sm:py-10">
              <div className="flex items-start gap-4 rounded-3xl border border-rose-200 bg-rose-50 px-5 py-5 text-rose-800 shadow-sm dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
                <div className="rounded-full bg-rose-100 p-2 dark:bg-rose-900/40">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold">Backend connection failed</h2>
                  <p className="mt-1 text-sm leading-6 text-rose-700 dark:text-rose-200">{error}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className={isDark ? 'bg-slate-900 text-slate-300' : 'bg-white text-slate-600'}>
                  <tr>
                    <th className="px-6 py-4 font-semibold uppercase tracking-wide">EMP ID</th>
                    <th className="px-6 py-4 font-semibold uppercase tracking-wide">Name</th>
                    <th className="px-6 py-4 font-semibold uppercase tracking-wide">Email</th>
                    <th className="px-6 py-4 font-semibold uppercase tracking-wide">Designation</th>
                    <th className="px-6 py-4 font-semibold uppercase tracking-wide">Status</th>
                    <th className="px-6 py-4 font-semibold uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>

                <tbody className={`divide-y ${isDark ? 'divide-slate-800 bg-slate-950 text-slate-200' : 'divide-slate-100 bg-white text-slate-700'}`}>
                  {employees.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-16 text-center text-slate-500">
                        No employees yet. Use the Add New Employee button to create the first record.
                      </td>
                    </tr>
                  ) : (
                    employees.map((employee) => (
                      <tr
                        key={employee.employee_id}
                        className={`transition-colors ${isDark ? 'hover:bg-slate-900/70' : 'hover:bg-slate-50'}`}
                      >
                        <td className="px-6 py-4 font-medium text-slate-500">#{employee.employee_id}</td>
                        <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                          {employee.first_name} {employee.last_name}
                        </td>
                        <td className="px-6 py-4">{employee.email}</td>
                        <td className="px-6 py-4">{employee.designation}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${statusBadgeClasses[employee.status] || statusBadgeClasses.inactive}`}
                          >
                            {formatStatusLabel(employee.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => openModal(employee)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-300"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(employee.employee_id)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-rose-300"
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
          )}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-white shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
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
                className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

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
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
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
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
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
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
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
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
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
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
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
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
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
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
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
                  className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 hover:bg-slate-800 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                >
                  {editingEmployee ? 'Save Changes' : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}