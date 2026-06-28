import React, { useState, useEffect } from 'react';
import { Edit2, Plus, ShieldCheck, Trash2, X, Lock, Users, User, Briefcase, Banknote, AlertTriangle, ShieldOff } from 'lucide-react';
import apiClient from '../services/apiClient';

// Only SA and PA can manage roles
const CAN_WRITE_RBAC = ['SA', 'PA'];
const hasWrite = (roleCode) => CAN_WRITE_RBAC.includes(roleCode);

// All 12 live role codes mapped to distinct colours
const roleBadgeClasses = {
  SA:  'border-violet-300  bg-violet-50  text-violet-700  dark:border-violet-700/60 dark:bg-violet-950/40 dark:text-violet-300',
  PA:  'border-indigo-300  bg-indigo-50  text-indigo-700  dark:border-indigo-700/60 dark:bg-indigo-950/40 dark:text-indigo-300',
  CEO: 'border-amber-300   bg-amber-50   text-amber-700   dark:border-amber-700/60  dark:bg-amber-950/40  dark:text-amber-300',
  HR:  'border-cyan-300    bg-cyan-50    text-cyan-700    dark:border-cyan-700/60   dark:bg-cyan-950/40   dark:text-cyan-300',
  BM:  'border-blue-300    bg-blue-50    text-blue-700    dark:border-blue-700/60   dark:bg-blue-950/40   dark:text-blue-300',
  DM:  'border-sky-300     bg-sky-50     text-sky-700     dark:border-sky-700/60    dark:bg-sky-950/40    dark:text-sky-300',
  IT:  'border-teal-300    bg-teal-50    text-teal-700    dark:border-teal-700/60   dark:bg-teal-950/40   dark:text-teal-300',
  MM:  'border-orange-300  bg-orange-50  text-orange-700  dark:border-orange-700/60 dark:bg-orange-950/40 dark:text-orange-300',
  MS:  'border-rose-300    bg-rose-50    text-rose-700    dark:border-rose-700/60   dark:bg-rose-950/40   dark:text-rose-300',
  SM:  'border-red-300     bg-red-50     text-red-700     dark:border-red-700/60    dark:bg-red-950/40    dark:text-red-300',
  SS:  'border-pink-300    bg-pink-50    text-pink-700    dark:border-pink-700/60   dark:bg-pink-950/40   dark:text-pink-300',
  EMP: 'border-slate-300   bg-slate-50   text-slate-700   dark:border-slate-600     dark:bg-slate-800     dark:text-slate-300',
};

const getRoleIcon = (roleName = '') => {
  const lower = String(roleName || '').toLowerCase();
  if (lower.includes('admin') || lower.includes('super') || lower.includes('platform')) return ShieldCheck;
  if (lower.includes('security')) return Lock;
  if (lower.includes('hr')) return User;
  if (lower.includes('finance') || lower.includes('pay')) return Banknote;
  if (lower.includes('manager') || lower.includes('director') || lower.includes('ceo') || lower.includes('head')) return Users;
  return Briefcase;
};

export default function RoleBasedAccessControl({ onBack, isDark, user }) {
  const roleCode = user?.roleCode || '';
  const canWrite = hasWrite(roleCode);

  const [rules, setRules] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => { fetchRules(); }, []);

  const fetchRules = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/api/roles');
      const data = response.data;
      setRules(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch roles');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!canWrite) return;
    if (!window.confirm('Delete this role? This may affect users assigned to it.')) return;
    setIsLoading(true);
    setError(null);
    try {
      await apiClient.delete(`/api/roles/${id}`);
      setRules((prev) => prev.filter((item) => item.role_id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete role');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item) => {
    if (!canWrite) return;
    setError(null);
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleAdd = () => {
    if (!canWrite) return;
    setError(null);
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canWrite) return;
    setError(null);
    setIsLoading(true);
    try {
      const formData = new FormData(e.target);
      const payload = {
        role_name: formData.get('role_name'),
        role_code: formData.get('role_code'),
        description: formData.get('description'),
      };

      if (editingItem) {
        await apiClient.put(`/api/roles/${editingItem.role_id}`, payload);
      } else {
        await apiClient.post('/api/roles', payload);
      }

      await fetchRules();
      setIsModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to save role');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm dark:bg-[#1E293B] dark:border-slate-800 text-slate-900 dark:text-white overflow-hidden">
        {/* Header */}
        <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-6 py-6 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {onBack && (
                <button onClick={onBack} className="mb-3 text-sm font-medium text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-900 dark:hover:text-white">
                  ← Back to Modules
                </button>
              )}
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600 dark:text-blue-400">Workforce Management</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Role-Based Access Control</h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400 sm:text-base">
                {canWrite ? 'Define and manage system roles and their permissions.' : 'View system roles. Only Super Admin and Platform Admin can modify roles.'}
              </p>
            </div>
            {canWrite && (
              <button
                onClick={handleAdd}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 text-sm font-semibold shadow-sm transition-colors"
              >
                <Plus className="h-4 w-4" />
                Create Role
              </button>
            )}
          </div>

          {/* Read-only notice for non-admins */}
          {!canWrite && (
            <div className="mt-4 flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40 rounded-xl px-4 py-3">
              <ShieldOff className="h-4 w-4 shrink-0" />
              <span>You have read-only access to roles. Contact a Super Admin or Platform Admin to make changes.</span>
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
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">ID</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Role Name</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Code</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Description</th>
                  {canWrite && <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white">
                {isLoading ? (
                  <tr><td colSpan={canWrite ? 5 : 4} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">Loading roles...</td></tr>
                ) : rules.length === 0 ? (
                  <tr>
                    <td colSpan={canWrite ? 5 : 4} className="px-6 py-16 text-center">
                      <div className="mx-auto max-w-sm flex flex-col items-center">
                        <div className="rounded-full bg-slate-100 dark:bg-slate-800 p-3 mb-3"><Users className="h-6 w-6 text-slate-400" /></div>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{canWrite ? "No roles found. Create the first role." : 'No roles found.'}</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  rules.map((rule) => {
                    const rName = rule.role_name || '';
                    const rCode = rule.role_code || 'SYS';
                    const rId = rule.role_id;
                    const RoleIcon = getRoleIcon(rName);
                    return (
                      <tr key={rId} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-6 py-4 font-mono text-xs text-slate-500 dark:text-slate-400">{rId}</td>
                        <td className="px-6 py-4 font-semibold">
                          <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${roleBadgeClasses[rCode] || 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-slate-700 dark:text-slate-300'}`}>
                            <RoleIcon className="h-3.5 w-3.5" />
                            {rName}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-600 dark:text-slate-300">{rCode}</td>
                        <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{rule.description || '—'}</td>
                        {canWrite && (
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button onClick={() => handleEdit(rule)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors" title="Edit">
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button onClick={() => handleDelete(rId)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors" title="Delete">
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

      {/* Modal */}
      {isModalOpen && canWrite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{editingItem ? 'Edit Role' : 'Create Role'}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Define role name, code, and access description.</p>
              </div>
              <button onClick={() => { setError(null); setIsModalOpen(false); }}
                className="rounded-full p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mx-6 mt-4 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl p-3 text-sm font-medium flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Role Name *</label>
                <input required name="role_name" defaultValue={editingItem?.role_name || ''} placeholder="e.g. Auditor"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Role Code *</label>
                <input required name="role_code" defaultValue={editingItem?.role_code || ''} placeholder="e.g. AUD"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Description *</label>
                <input required name="description" defaultValue={editingItem?.description || ''} placeholder="e.g. Read-only access to compliance logs"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 dark:focus:border-blue-400" />
              </div>
              <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setError(null); setIsModalOpen(false); }}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={isLoading}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2.5 text-sm font-semibold shadow-sm transition-colors">
                  {isLoading ? 'Saving...' : (editingItem ? 'Save Changes' : 'Create Role')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
