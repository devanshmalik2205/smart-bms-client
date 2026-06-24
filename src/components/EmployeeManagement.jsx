import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';

export const initialEmployees = [
  {
    empId: 'EMP-1024',
    name: 'Aarav Sharma',
    role: 'Facilities Manager',
    department: 'Operations'
  },
  {
    empId: 'EMP-1031',
    name: 'Naina Kapoor',
    role: 'HR Executive',
    department: 'Human Resources'
  },
  {
    empId: 'EMP-1047',
    name: 'Rohan Mehta',
    role: 'Security Supervisor',
    department: 'Security'
  },
  {
    empId: 'EMP-1058',
    name: 'Isha Verma',
    role: 'IT Support Specialist',
    department: 'Technology'
  }
];

const emptyForm = {
  empId: '',
  name: '',
  role: '',
  department: ''
};

export default function EmployeeManagement({ onBack, isDark, employees, setEmployees }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsLoading(false);
    }, 500);

    return () => window.clearTimeout(timer);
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

    if (editingEmployee) {
      setEmployees((current) =>
        current.map((employee) =>
          employee.empId === editingEmployee.empId ? { ...employee, ...formData } : employee
        )
      );
    } else {
      setEmployees((current) => [
        ...current,
        {
          ...formData,
          empId: formData.empId.trim() || `EMP-${Math.floor(1000 + Math.random() * 9000)}`
        }
      ]);
    }

    closeModal();
  };

  const handleDelete = (empId) => {
    const shouldDelete = window.confirm('Delete this employee record?');
    if (!shouldDelete) return;

    setEmployees((current) => current.filter((employee) => employee.empId !== empId));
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
              Add Employee
            </button>
          </div>
        </div>

        <div className={`border-t ${isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'}`}>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className={isDark ? 'bg-slate-900 text-slate-300' : 'bg-white text-slate-600'}>
                <tr>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">EMP ID</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Name</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Role</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Department</th>
                  <th className="px-6 py-4 font-semibold uppercase tracking-wide">Actions</th>
                </tr>
              </thead>

              <tbody className={`divide-y ${isDark ? 'divide-slate-800 bg-slate-950 text-slate-200' : 'divide-slate-100 bg-white text-slate-700'}`}>
                {isLoading ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-16 text-center">
                      <div className="inline-flex items-center gap-3 rounded-full border border-slate-200 px-4 py-2 text-slate-500 shadow-sm">
                        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-cyan-500" />
                        Loading workforce records...
                      </div>
                    </td>
                  </tr>
                ) : employees.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-16 text-center text-slate-500">
                      No employees yet. Use the Add Employee button to create the first record.
                    </td>
                  </tr>
                ) : (
                  employees.map((employee) => (
                    <tr
                      key={employee.empId}
                      className={`transition-colors ${isDark ? 'hover:bg-slate-900/70' : 'hover:bg-slate-50'}`}
                    >
                      <td className="px-6 py-4 font-medium text-slate-500">{employee.empId}</td>
                      <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{employee.name}</td>
                      <td className="px-6 py-4">{employee.role}</td>
                      <td className="px-6 py-4">{employee.department}</td>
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
                            onClick={() => handleDelete(employee.empId)}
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
                  Mock form state is ready for the backend integration later.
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
                  EMP ID
                </label>
                <input
                  name="empId"
                  value={formData.empId}
                  onChange={handleInputChange}
                  placeholder="EMP-1062"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Name
                </label>
                <input
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Full name"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Role
                </label>
                <input
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  placeholder="Job title"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  Department
                </label>
                <input
                  name="department"
                  value={formData.department}
                  onChange={handleInputChange}
                  placeholder="Department name"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-cyan-950/40"
                />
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